'use strict';
/* ===== Flashcard data ===== */
const FIELDS = {ar:'Arabisch', de:'Deutsch', tr:'Aussprache', note:'Notiz', deck:'Sammlung'};
const DEFAULT_DECK = 'Allgemein', DECK_IDEAS = ['Alltag','Familie','Essen','Verben'];
const str = (v,max) => typeof v==='string' ? v.normalize('NFC').trim().slice(0,max) : '';
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const isDate = v => /^\d{4}-\d\d-\d\d$/.test(v);
const count = v => Number.isFinite(v)&&v>=0 ? Math.floor(v) : 0;
function cleanSrs(s){
  if(!s || !isDate(s.due)) return null;
  return {ivl:Math.min(365,count(s.ivl)), ease:Number.isFinite(s.ease)?Math.min(3,Math.max(1.3,s.ease)):2.5, due:s.due, reps:count(s.reps), lapses:count(s.lapses), last:count(s.last)};
}
function makeCard(c){
  return {id:typeof c.id==='string'&&/^[a-z0-9]{6,30}$/.test(c.id)?c.id:uid(), ar:str(c.ar,200), de:str(c.de,300), tr:str(c.tr,200), note:str(c.note,1000),
    deck:str(c.deck,60)||DEFAULT_DECK, src:str(c.src,60), srs:cleanSrs(c.srs)};
}
function sanitizeExtra(d){
  const x = emptyExtra(); if(!d || typeof d!=='object') return x;
  const ids = new Set();
  for(const c of Array.isArray(d.cards)?d.cards:[]){
    if(!c) continue; const k = makeCard(c); if(!k.ar || !k.de) continue;
    if(ids.has(k.id)) k.id = uid(); ids.add(k.id); x.cards.push(k);
  }
  x.decks = (Array.isArray(d.decks)?d.decks:[]).map(n=>str(n,60)).filter(Boolean);
  for(const [id,v] of Object.entries(d.stats||{})) if(Object.hasOwn(BY_ID,id) && v) x.stats[id] = {right:count(v.right), wrong:count(v.wrong)};
  for(const [k,v] of Object.entries(d.days||{})) if(isDate(k) && v) x.days[k] = Object.fromEntries(['q','r','c','cr','s','daily'].map(f=>[f,count(v[f])]));
  return x;
}
function logDay(add){
  const d = extra.days[day()] ||= {q:0,r:0,c:0,cr:0,s:0,daily:0};
  for(const [k,v] of Object.entries(add)) d[k] = (d[k]||0)+v;
}

/* ===== Spaced repetition (simplified SM-2) ===== */
const RATINGS = ['Nicht gewusst','Schwer','Gut','Leicht'];
function schedule(srs, rating){
  const s = {ivl:0, ease:2.5, reps:0, lapses:0, ...srs};
  if(rating===0){ if(s.reps) s.lapses++; s.ivl = 0; s.ease = Math.max(1.3, s.ease-.2); }
  else if(rating===1){ s.ivl = Math.max(1, Math.round(s.ivl*1.2)); s.ease = Math.max(1.3, s.ease-.15); }
  else if(rating===2){ s.ivl = !s.ivl ? 1 : s.ivl<3 ? 3 : Math.round(s.ivl*s.ease); }
  else { s.ivl = !s.ivl ? 4 : Math.round(s.ivl*s.ease*1.3); s.ease = Math.min(3, s.ease+.15); }
  s.ivl = Math.min(365, s.ivl); s.reps++; s.last = rating; s.due = day(s.ivl);
  return s;
}
const isDue = c => !c.srs || c.srs.due<=day();
const isMastered = c => !!c.srs && c.srs.ivl>=21;
const isHard = c => !!c.srs && c.srs.ivl<7 && (c.srs.lapses>0 || c.srs.last<=1);
const dueQueue = (cards, maxOld=30, maxNew=15) => [
  ...cards.filter(c=>c.srs && isDue(c)).sort((a,b)=>a.srs.due.localeCompare(b.srs.due)).slice(0,maxOld),
  ...cards.filter(c=>!c.srs).slice(0,maxNew)];

/* ===== Review ===== */
let cardDirection = 'ar';
function startReview(cards, options={}){
  const list = options.all ? shuffle(cards).slice(0,30) : dueQueue(cards);
  if(!list.length) return;
  newSession({title:'Karten', practice:true, cardSet:{cards,options}, cardCount:list.length, queue:list.map(card=>({card, free:!!options.all && !isDue(card)})), back:location.hash.slice(1)||'lernen'});
  question();
}
function cardQuestion(item){
  const c = item.card;
  const front = cardDirection==='ar' ? h('div',{class:'stage'}, ar(c.ar,'word')) : h('div',{class:'stage'}, h('span',{class:'bigname'}, c.de));
  const answer = h('div',{class:'answer'});
  const rate = r => {
    if(item.failed){ if(r>0 && !item.free){ c.srs = {...c.srs, ivl:1, due:day(1), last:r}; } }
    else {
      // Early free practice does not extend review intervals; only incorrect answers are counted.
      if(!item.free || r===0) c.srs = schedule(c.srs, r);
      logDay({c:1, cr:r?1:0});
    }
    touchStreak(); save();
    session.queue.shift();
    if(r===0){ item.failed = true; session.queue.splice(Math.min(3,session.queue.length),0,item); }
    else session.solved++;
    question();
  };
  const reveal = h('button',{class:'btn primary', id:'reveal', onclick:()=>{
    answer.replaceChildren(
      cardDirection==='de' ? h('div',{}, ar(c.ar,'word')) : h('p',{class:'bigname'}, c.de),
      c.tr ? h('p',{}, c.tr) : '', c.note ? h('p',{class:'muted small', style:'white-space:pre-line'}, c.note) : '',
      h('p',{class:'small muted', style:'margin-top:14px'},'Wie gut wusstest du es?'),
      h('div',{class:'ratings'}, RATINGS.map((t,r)=>{
        const days = item.free || item.failed ? null : schedule(c.srs,r).ivl;
        return h('button',{class:'btn rate', onclick:()=>rate(r)}, t, days==null?null:h('small',{}, days?`in ${days} ${days===1?'Tag':'Tagen'}`:'gleich wieder'));
      })));
    reveal.remove();
    answer.querySelectorAll('.rate')[2].focus({preventScroll:true});
  }},'Antwort zeigen');
  show(h('div',{class:'quiz', style:'text-align:center'}, quizTop(),
    h('p',{class:'muted small'}, c.deck), front, answer, reveal));
  reveal.focus({preventScroll:true});
}

/* ===== Flashcards view ===== */
const deckNames = () => [...new Set([...extra.decks, ...extra.cards.map(c=>c.deck)])].sort((a,b)=>a.localeCompare(b,'de'));
let openDeck = null, cardSearch = '';
function renderCards(message){
  if(openDeck!==null && !deckNames().includes(openDeck)) openDeck = null;
  const cards = openDeck===null ? extra.cards : extra.cards.filter(c=>c.deck===openDeck);
  const due = dueQueue(cards).length;
  const btn = (text,fn,cls='',props={}) => h('button',{class:'btn '+cls, onclick:fn, ...props}, text);
  const listBox = h('div',{class:'cardlist'});
  const fill = () => {
    const q = cardSearch.toLowerCase(), found = cards.filter(c=>[c.ar,c.de,c.tr,c.note,c.deck].some(v=>v.toLowerCase().includes(q)));
    listBox.replaceChildren(...found.slice(0,100).map(c=>h('button',{class:'cardrow', onclick:()=>editCard(c)},
      h('span',{}, h('strong',{},c.de), h('small',{}, [c.tr, openDeck===null?c.deck:''].filter(Boolean).join(' · ')),
        h('small',{}, !c.srs?'Neu':isHard(c)?(isDue(c)?'Schwierig · fällig':'Schwierig'):isDue(c)?'Fällig':isMastered(c)?'Sicher':`Wieder am ${c.srs.due.split('-').reverse().join('.')}`)),
      ar(c.ar))), found.length>100 ? h('p',{class:'muted small'},`${found.length-100} weitere. Nutze die Suche.`) : '');
  };
  fill();
  show(
    openDeck===null ? h('h1',{},'Karteikarten') : h('div',{}, btn('← Alle Sammlungen',()=>{openDeck=null; renderCards();},'link'), h('h1',{},openDeck)),
    h('p',{class:'muted'}, extra.cards.length ? `${cards.length} ${cards.length===1?'Karte':'Karten'} · ${cards.filter(isDue).length} offen · ${cards.filter(isMastered).length} sicher` : 'Lege eigene Vokabeln an, übernimm Inhalte aus den Lektionen oder importiere eine Liste.'),
    message ? h('p',{class:'note', role:'status', id:'cardmsg'}, message) : '',
    h('div',{class:'row', style:'margin-top:14px'},
      btn(due?`Wiederholen (${due})`:'Nichts fällig',()=>startReview(cards),'primary',{disabled:!due, id:'review'}),
      cards.length ? btn('Alle frei üben',()=>startReview(cards,{all:true})) : '',
      h('div',{class:'seg'}, [['ar','Arabisch → Deutsch'],['de','Deutsch → Arabisch']].map(([v,t])=>h('button',{'aria-pressed':String(cardDirection===v), onclick:()=>{cardDirection=v; renderCards();}},t)))),
    h('div',{class:'row', style:'margin-top:10px'},
      btn('Neue Karte',()=>editCard(null),'',{id:'newcard'}), btn('Aus Lektionen',pickContent,'',{id:'fromcontent'}),
      btn('Importieren',chooseImport,'',{id:'cardimport'}), extra.cards.length ? btn('Exportieren',()=>exportDialog(cards, openDeck),'',{id:'cardexport'}) : ''),
    openDeck===null ? [h('h3',{},'Sammlungen'),
      h('div',{class:'decks'}, deckNames().map(n=>{const list=extra.cards.filter(c=>c.deck===n), d=list.filter(isDue).length;
        return h('button',{class:'card deck', onclick:()=>{openDeck=n; cardSearch=''; renderCards();}}, h('strong',{},n), h('span',{class:'muted small'},`${list.length} ${list.length===1?"Karte":"Karten"}${d?` · ${d} offen`:''}`));}),
        h('button',{class:'card deck add', onclick:newDeck}, '+ Neue Sammlung'))]
    : h('div',{class:'row', style:'margin-top:16px'}, btn('Umbenennen',renameDeck), btn('Sammlung löschen',()=>ask(`„${openDeck}“ löschen?`,`Die Sammlung und ihre ${cards.length} Karten werden gelöscht.`,'Löschen',()=>{
        extra.cards = extra.cards.filter(c=>c.deck!==openDeck); extra.decks = extra.decks.filter(n=>n!==openDeck); openDeck=null; save(); renderCards();}),'danger')),
    cards.length ? [h('h3',{},'Karten'), h('input',{type:'search', placeholder:'Suchen', 'aria-label':'Karten suchen', value:cardSearch, oninput:e=>{cardSearch=e.target.value; fill();}}), listBox] : '');
}
const field = (label,control) => h('label',{class:'field'}, h('span',{},label), control);
function deckList(){ return h('datalist',{id:'decklist'}, [...new Set([...deckNames(),...DECK_IDEAS])].map(n=>h('option',{value:n}))); }
function nameDialog(title, value, done){
  const input = h('input',{value, maxlength:60, list:'decklist', id:'deckname'});
  const d = sheet(title, h('form',{onsubmit:e=>{e.preventDefault(); const n=str(input.value,60); if(!n) return; d.close(); done(n);}},
    field('Name',input), deckList(), h('button',{class:'btn primary'},'Speichern')));
}
function newDeck(){ nameDialog('Neue Sammlung','',n=>{ if(!extra.decks.includes(n)) extra.decks.push(n); save(); openDeck=n; renderCards(); }); }
function renameDeck(){ nameDialog('Sammlung umbenennen',openDeck,n=>{
  extra.cards.forEach(c=>{ if(c.deck===openDeck) c.deck=n; }); extra.decks = [...new Set(extra.decks.map(x=>x===openDeck?n:x).concat(n))]; openDeck=n; save(); renderCards(); }); }
function editCard(card){
  const c = card || {deck:openDeck||DEFAULT_DECK};
  const input = (k,props={}) => h(k==='note'?'textarea':'input',{id:'f-'+k, ...props});
  const inputs = {ar:input('ar',{dir:'rtl', lang:'ar', class:'ar', required:true, maxlength:200}), de:input('de',{required:true, maxlength:300}),
    tr:input('tr',{maxlength:200}), note:input('note',{rows:3, maxlength:1000}), deck:input('deck',{list:'decklist', maxlength:60})};
  for(const k in inputs) inputs[k].value = c[k]||'';
  const d = sheet(card?'Karte bearbeiten':'Neue Karte', h('form',{onsubmit:e=>{
      e.preventDefault();
      const next = makeCard({...c, ...Object.fromEntries(Object.entries(inputs).map(([k,el])=>[k,el.value]))});
      if(!next.ar || !next.de) return;
      if(card) Object.assign(card,next); else extra.cards.push(next);
      save(); d.close(); renderCards(card?'Karte gespeichert.':'Karte angelegt.');
    }},
    field('Arabisch *',inputs.ar), field('Deutsch *',inputs.de), field('Aussprache / Umschrift',inputs.tr), field('Notiz',inputs.note), field('Sammlung / Kategorie',inputs.deck), deckList(),
    h('div',{class:'row'}, h('button',{class:'btn primary', id:'savecard'},'Speichern'),
      card ? h('button',{type:'button', class:'btn danger', onclick:()=>{d.close(); ask('Karte löschen?',`„${card.de}“ wird gelöscht.`,'Löschen',()=>{extra.cards=extra.cards.filter(x=>x!==card); save(); renderCards();});}},'Löschen') : '')));
}

/* Add platform content as flashcards. */
function officialContent(){
  const seen = new Set(), examples = [];
  for(const l of LETTERS) for(const [w,,tr,de] of l.words) if(!seen.has(w)){ seen.add(w); examples.push({src:'ex-'+w, ar:w, de, tr}); }
  return {
    'Wörter aus Level 4': WORDS.map(w=>({src:w.id, ar:w.w, de:w.de, tr:w.tr})),
    'Beispielwörter der Buchstaben': examples,
    'Buchstaben': LETTERS.map(l=>({src:l.id, ar:l.ch, de:l.name, note:l.sound})),
    'Harakat': HARAKAT.map(x=>({src:x.id, ar:onCarrier(x.ch), de:x.name, note:x.func})),
  };
}
function pickContent(){
  const groups = officialContent(), have = new Set(extra.cards.map(c=>c.src).filter(Boolean));
  const select = h('select',{id:'group'}, Object.keys(groups).map(k=>h('option',{value:k},k)));
  const deck = h('input',{list:'decklist', value:openDeck||'', placeholder:'wie die Auswahl', maxlength:60});
  const list = h('div',{class:'checks'});
  const fill = () => list.replaceChildren(...groups[select.value].map(c=>h('label',{},
    h('input',{type:'checkbox', value:c.src, disabled:have.has(c.src), checked:have.has(c.src)}), h('span',{}, c.de, have.has(c.src)?' (vorhanden)':''), ar(c.ar))));
  select.addEventListener('change',fill); fill();
  const d = sheet('Aus Lektionen übernehmen', field('Inhalt',select), field('In Sammlung',deck), deckList(),
    h('button',{class:'btn', onclick:()=>{ const all=[...list.querySelectorAll('input:not(:disabled)')], on=all.some(i=>!i.checked); all.forEach(i=>i.checked=on); }},'Alle an / ab'),
    list, h('button',{class:'btn primary', id:'addcontent', onclick:()=>{
      const ids = new Set([...list.querySelectorAll('input:checked:not(:disabled)')].map(i=>i.value));
      const add = groups[select.value].filter(c=>ids.has(c.src)).map(c=>makeCard({...c, deck:deck.value||select.value}));
      extra.cards.push(...add); save(); d.close(); renderCards(`${add.length} Karten übernommen.`);
    }},'Ausgewählte übernehmen'));
}

/* ===== Export ===== */
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
/* Prevent spreadsheet applications from evaluating cell text as formulas. */
const guard = s => /^[=+\-@]/.test(s) ? "'"+s : s;
const unguard = s => /^'[=+\-@]/.test(s) ? s.slice(1) : s;
const cell = (s,sep) => new RegExp(`["\\n\\r\\t${sep}]`).test(s) ? '"'+s.replace(/"/g,'""')+'"' : s;
function serialize(cards, format){
  const keys = Object.keys(FIELDS);
  const table = sep => [keys.map(k=>FIELDS[k]), ...cards.map(c=>keys.map(k=>guard(c[k])))].map(r=>r.map(v=>cell(v,sep)).join(sep)).join('\r\n')+'\r\n';
  if(format==='csv') return '\uFEFF'+table(';');
  if(format==='tsv') return '\uFEFF'+table('\t');
  if(format==='json') return JSON.stringify({app:'harf-karten', version:1, cards:cards.map(({id,src,...c})=>c)}, null, 2);
  const tag = (cls,s) => s ? `<br><span class="${cls}">${esc(s)}</span>` : '';
  return '#separator:tab\n#html:true\n#columns:Front\tBack\tDeck\n#deck column:3\n' +
    cards.map(c=>[esc(c.ar), esc(c.de)+tag('harf-tr',c.tr)+tag('harf-note',c.note), c.deck].map(v=>cell(v.replace(/\t/g,' '),'\t')).join('\t')).join('\n')+'\n';
}
function exportDialog(cards, deck){
  const status = h('p',{class:'small', role:'status', id:'exportmsg'});
  const base = `harf-karten-${(deck||'alle').toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-')}-${day()}`;
  const option = (format,ext,title,text,type) => h('button',{class:'cardrow', id:'ex-'+format, onclick:async()=>{ status.textContent = await download(`${base}${format==='anki'?'-anki':''}.${ext}`, serialize(cards,format), type); }},
    h('span',{}, h('strong',{},title), h('small',{},text)));
  sheet(`${cards.length} ${cards.length===1?"Karte":"Karten"} exportieren`,
    option('csv','csv','CSV','Für Excel, Numbers, LibreOffice','text/csv'),
    option('tsv','tsv','TSV','Tabulatorgetrennt','text/tab-separated-values'),
    option('json','json','JSON','Vollständig, inklusive Lernstand','application/json'),
    option('anki','txt','Anki (Textdatei)','In Anki über Datei → Importieren','text/plain'), status);
}

/* ===== Import ===== */
const ALIASES = {
  ar:['arabisch','arabic','arabischeswort','arabischerbegriff','wort','word','front','vorderseite','zeichen','ar','عربي','العربية','الكلمة'],
  de:['deutsch','german','ubersetzung','deutscheubersetzung','translation','meaning','bedeutung','back','ruckseite','de','english','englisch'],
  tr:['tr','aussprache','transkription','transliteration','umschrift','lautschrift','pronunciation','transcription','romanization'],
  note:['notiz','notizen','note','notes','bemerkung','kommentar','comment','hinweis','extra'],
  deck:['sammlung','kategorie','category','deck','collection','thema','topic','stapel','liste','tags','tag','schlagworte'],
};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z\u0600-\u06FF]/g,'');
const fieldFor = head => Object.keys(ALIASES).find(k=>ALIASES[k].includes(norm(head))) || '';
const hasArabic = s => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(s);
function parseDelimited(text, sep){
  const rows=[]; let row=[], v='', quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){ if(c==='"'){ if(text[i+1]==='"'){v+='"'; i++;} else quoted=false; } else v+=c; }
    else if(c==='"' && v==='') quoted=true;
    else if(c===sep){ row.push(v); v=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(v); rows.push(row); row=[]; v=''; }
    else v+=c;
  }
  if(v!==''||row.length){ row.push(v); rows.push(row); }
  return rows.filter(r=>r.some(x=>x.trim()));
}
function guessSeparator(text){
  const lines = text.split(/\r?\n/).filter(l=>l.trim()).slice(0,10);
  let best = ['\t',0];
  for(const sep of ['\t',';',',','|']){
    const n = lines.map(l=>parseDelimited(l,sep)[0]?.length-1||0), score = Math.min(...n)*100 + n.reduce((a,b)=>a+b,0)/n.length;
    if(score>best[1]) best=[sep,score];
  }
  return best[0];
}
const plain = s => new DOMParser().parseFromString(s.replace(/<br\s*\/?>|<\/(div|p)>/gi,'\n'),'text/html').body.textContent;
/* Returns {head, rows, map, hasHead, extras}; extras contains progress imported from JSON. */
function parseImport(text, name){
  text = text.replace(/^\uFEFF/,'');
  if(/\.json$/i.test(name) || /^\s*[[{]/.test(text)){
    const raw = JSON.parse(text);
    const list = Array.isArray(raw) ? raw : raw.cards || raw.extra?.cards || raw.vocabulary || raw.vokabeln || raw.items;
    if(!Array.isArray(list)) throw new Error('In der Datei wurde keine Vokabelliste gefunden.');
    const items = list.filter(x=>x && typeof x==='object');
    if(items.every(Array.isArray)) return fromRows(items.map(r=>r.map(v=>String(v??''))));
    const head = [...new Set(items.flatMap(Object.keys))].filter(k=>!['id','src','srs'].includes(k));
    const rows = items.map(x=>head.map(k=>Array.isArray(x[k])?x[k].join(', '):String(x[k]??'')));
    return {head, rows, map:uniqueMap(head.map(fieldFor), rows), extras:items.map(x=>x.srs)};
  }
  const meta = {};
  const lines = text.split(/\r?\n/);
  while(lines.length && lines[0].startsWith('#')){ const [k,...v] = lines.shift().slice(1).split(':'); meta[k.trim().toLowerCase()] = v.join(':'); }
  const body = lines.join('\n'), named = {tab:'\t', comma:',', semicolon:';', pipe:'|'};
  const declared = meta.separator;
  const sep = declared ? (named[declared.trim().toLowerCase()] || declared[0]) : guessSeparator(body);
  let rows = parseDelimited(body, sep);
  const anki = Object.keys(meta).length>0;
  if(anki){
    const col = k => parseInt(meta[k+' column'],10)-1;
    const head = meta.columns ? meta.columns.split(sep) : Array.from({length:Math.max(0,...rows.map(r=>r.length))},(_,i)=>`Spalte ${i+1}`);
    if(col('deck')>=0) head[col('deck')]='Deck';
    if(col('tags')>=0 && col('deck')<0) head[col('tags')]='Tags';
    const drop = new Set([col('notetype'),col('guid'), col('deck')>=0?col('tags'):-1]);
    const keep = head.map((_,i)=>i).filter(i=>!drop.has(i));
    rows = rows.map(r=>keep.map(i=>r[i]??''));
    return fromRows(rows, keep.map(i=>head[i]), meta.html!=='false');
  }
  return fromRows(rows);
}
function fromRows(rows, givenHead, html){
  if(!rows.length) throw new Error('Die Datei enthält keine Einträge.');
  let head = givenHead;
  if(!head){
    const first = rows[0];
    if(first.filter(v=>fieldFor(v)).length && !first.some(v=>hasArabic(v) && !fieldFor(v))){ head = first; rows = rows.slice(1); }
  }
  const width = Math.max(head?.length||0, ...rows.map(r=>r.length));
  // Custom Anki export: restore pronunciation and notes from the back of the card.
  if(rows.some(r=>r.some(v=>v.includes('class="harf-')))){
    const back = rows[0].length>1 ? 1 : 0, take = (s,cls) => { const m=s.match(new RegExp(`<span class="harf-${cls}">([\\s\\S]*?)</span>`)); return m?m[1]:''; };
    rows = rows.map(r=>[r[0], r[back].split('<br><span class="harf-')[0], take(r[back],'tr'), take(r[back],'note'), r[2]??'']);
    head = ['Front','Back','Aussprache','Notiz','Deck'];
  }
  rows = rows.map(r=>r.map(v=>{ v = v.replace(/\[sound:[^\]]*\]/g,''); return (html || /<br\s*\/?>|<\/(div|span|b|i|p)>|&nbsp;/i.test(v)) ? plain(v) : v; }));
  const names = head || Array.from({length:width},(_,i)=>`Spalte ${i+1}`);
  return {head:names, rows, map:uniqueMap(names.map(fieldFor), rows)};
}
/* Keep each mapping unique and infer missing core columns from the script. */
function uniqueMap(map, rows){
  map = map.map((f,i)=>f && map.indexOf(f)===i ? f : '');
  const sample = rows.slice(0,50), share = i => sample.filter(r=>hasArabic(r[i]||'')).length/(sample.length||1);
  const best = map.map((_,i)=>i).sort((a,b)=>share(b)-share(a))[0];
  if(share(best)>.5){
    const cur = map.indexOf('ar');
    if(cur<0 || share(cur)<.5){
      const was = map[best]; if(cur>=0) map[cur] = was==='de' ? 'de' : '';
      map[best]='ar';
    }
  }
  if(!map.includes('de')){
    const i = map.findIndex((f,j)=>!f && share(j)<.5 && sample.some(r=>r[j]?.trim()));
    if(i>=0) map[i]='de';
  }
  return map;
}
const cardKey = c => c.ar.replace(/\u0640(?=[^\u064B-\u0652])/g,'').normalize('NFC') + '|' + c.de.toLowerCase();
function judge(data, fallbackDeck){
  const known = new Set(extra.cards.map(cardKey)), inFile = new Set();
  return data.rows.map((r,n)=>{
    const c = {};
    data.map.forEach((f,i)=>{ if(f) c[f] = unguard((r[i]||'').trim()); });
    const card = makeCard({...c, deck:c.deck||fallbackDeck, srs:data.extras?.[n]});
    const missing = [!card.ar&&'Arabisch', !card.de&&'Deutsch'].filter(Boolean);
    if(missing.length) return {card, status:'skip', text:`Fehlt: ${missing.join(', ')}`};
    const key = cardKey(card), dup = known.has(key) ? 'Schon vorhanden' : inFile.has(key) ? 'Doppelt in der Datei' : '';
    inFile.add(key);
    if(dup) return {card, status:'dup', text:dup};
    const hints = [!hasArabic(card.ar)&&'keine arabische Schrift', !card.tr&&'ohne Aussprache'].filter(Boolean);
    return {card, status:'ok', text:hints.length?`Neu, ${hints.join(', ')}`:'Neu'};
  });
}
function chooseImport(){
  const file = h('input',{type:'file', id:'cardfile', accept:'.csv,.tsv,.txt,.json,text/*,application/json', onchange:async e=>{
    const f = e.target.files[0]; if(!f) return;
    try{
      if(f.size>5e6) throw new Error('Die Datei ist zu groß (höchstens 5 MB).');
      const buf = new Uint8Array(await f.arrayBuffer());
      const enc = buf[0]===0xFF&&buf[1]===0xFE ? 'utf-16le' : buf[0]===0xFE&&buf[1]===0xFF ? 'utf-16be' : 'utf-8';
      let text; try{ text = new TextDecoder(enc,{fatal:true}).decode(buf); }catch(_){ throw new Error('Die Datei ist nicht als UTF-8 gespeichert. Wähle beim Speichern „CSV UTF-8“.'); }
      let data; try{ data = parseImport(text, f.name); }catch(x){ throw x instanceof SyntaxError ? new Error('Die JSON-Datei ist beschädigt.') : x; }
      d.close(); preview(data, f.name);
    }catch(x){ error.textContent = x.message; e.target.value=''; }
  }});
  const error = h('p',{class:'small', role:'alert', id:'importerror', style:'color:var(--bad)'});
  const d = sheet('Vokabeln importieren',
    h('p',{},'CSV, TSV, JSON oder Textdatei aus Anki (dort: Exportieren → „Notizen als Reintext“). Anki-Pakete (.apkg) werden nicht gelesen.'),
    h('p',{class:'muted small', style:'margin:8px 0 14px'},'Du siehst zuerst eine Vorschau. Gespeichert wird erst nach deiner Bestätigung.'), file, error);
}
function preview(data, filename){
  const deck = h('input',{list:'decklist', value:openDeck||filename.replace(/\.[^.]+$/,'').slice(0,60), maxlength:60, id:'importdeck'});
  const dups = h('input',{type:'checkbox', id:'withdups'});
  const summary = h('p',{id:'summary', role:'status'}), table = h('div',{class:'scroll'});
  const go = h('button',{class:'btn primary', id:'doimport', onclick:()=>{
    const add = judge(data, deck.value).filter(x=>x.status==='ok'||(x.status==='dup'&&dups.checked)).map(x=>x.card);
    extra.cards.push(...add); save(); d.close(); openDeck = null; renderCards(`${add.length} Karten importiert.`);
  }});
  function update(){
    const items = judge(data, deck.value), n = s => items.filter(x=>x.status===s).length;
    const total = n('ok') + (dups.checked?n('dup'):0);
    summary.textContent = `${items.length} Einträge: ${n('ok')} neu, ${n('dup')} doppelt, ${n('skip')} unvollständig (werden ausgelassen).`;
    go.textContent = `${total} ${total===1?"Karte":"Karten"} importieren`; go.disabled = !total;
    // Show problematic entries first.
    const order = {skip:0,dup:1,ok:2};
    const shown = [...items].sort((a,b)=>order[a.status]-order[b.status]).slice(0,60);
    table.replaceChildren(h('table',{},
      h('thead',{}, h('tr',{}, ['Status',...Object.values(FIELDS)].map(t=>h('th',{},t)))),
      h('tbody',{}, shown.map(x=>h('tr',{class:x.status}, h('td',{},x.text), Object.keys(FIELDS).map(k=>h('td',{}, k==='ar'?ar(x.card.ar):x.card[k])))))),
      items.length>60 ? h('p',{class:'small muted'},`Vorschau zeigt 60 von ${items.length}.`) : '');
  }
  const mapping = h('div',{class:'mapping'}, data.head.map((name,i)=>{
    const s = h('select',{'data-col':i, onchange:e=>{ const v=e.target.value; if(v) data.map.forEach((f,j)=>{ if(f===v){ data.map[j]=''; mapping.querySelector(`[data-col="${j}"]`).value=''; } }); data.map[i]=v; update(); }},
      h('option',{value:''},'nicht übernehmen'), Object.entries(FIELDS).map(([k,t])=>h('option',{value:k},t)));
    s.value = data.map[i];
    const example = data.rows.find(r=>r[i])?.[i] || '';
    return field(`${name}${example?` (z. B. ${example.slice(0,20)})`:''}`, s);
  }));
  deck.addEventListener('input',update); dups.addEventListener('change',update);
  const d = sheet('Vorschau', h('h3',{},'Spalten zuordnen'), mapping,
    field('Sammlung für Einträge ohne eigene',deck), deckList(), h('label',{class:'check'}, dups, 'Doppelte trotzdem importieren'), summary, table,
    h('div',{class:'row', style:'margin-top:14px'}, go, h('button',{class:'btn', onclick:()=>d.close()},'Abbrechen')));
  d.classList.add('wide'); update();
}
