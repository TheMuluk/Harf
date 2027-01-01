'use strict';
/* ===== Storage: browser-local only ===== */
const KEY = 'harf-progress';
const emptyState = () => ({app:'harf', version:1, lessons:{}, letters:{}, streak:{last:null,count:0}});
let storageOk = true, state = load(), extra;

/* Validate and sanitize imported or legacy data. Unknown fields are discarded. */
function sanitize(d){
  if(!d || typeof d!=='object' || d.app!=='harf' || ![1,2].includes(d.version)) return null;
  const s = emptyState(), num = v => Number.isFinite(v)&&v>=0 ? Math.floor(v) : 0;
  const obj = o => o && typeof o==='object' ? Object.entries(o) : [];
  for(const [id,v] of obj(d.lessons)) if(/^[a-z0-9-]{1,40}$/.test(id) && v) s.lessons[id] = {best:Math.min(100,num(v.best)), runs:num(v.runs)};
  for(const [id,v] of obj(d.letters)) if(Object.hasOwn(BY_ID,id) && v) s.letters[id] = {right:num(v.right), wrong:num(v.wrong)};
  if(d.streak && /^\d{4}-\d\d-\d\d$/.test(d.streak.last)) s.streak = {last:d.streak.last, count:num(d.streak.count)};
  return s;
}
function load(){
  try{ const raw = localStorage.getItem(KEY); return (raw && sanitize(JSON.parse(raw))) || emptyState(); }
  catch(e){ storageOk = false; return emptyState(); }
}
/* Keep auxiliary data (flashcards, statistics, study days) separate so existing progress remains readable. */
const XKEY = 'harf-extra';
const emptyExtra = () => ({cards:[], decks:[], stats:{}, days:{}});
function loadExtra(){
  let raw = null;
  try{ raw = localStorage.getItem(XKEY); return raw ? sanitizeExtra(JSON.parse(raw)) : emptyExtra(); }
  catch(e){ try{ raw && localStorage.setItem(XKEY+'-defekt', raw); }catch(_){} return emptyExtra(); }
}
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(XKEY, JSON.stringify(extra)); storageOk = true; }
  catch(e){ if(storageOk) toast('Speichern fehlgeschlagen. Bitte sichere deine Daten unter „Fortschritt“ als Datei.'); storageOk = false; }
}
const day = (offset=0) => { const d=new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const streakNow = () => [day(), day(-1)].includes(state.streak.last) ? state.streak.count : 0;
function touchStreak(){
  if(state.streak.last===day()) return;
  state.streak = {last:day(), count:streakNow()+1};
}

/* ===== Level unlocking ===== */
const isDone = lesson => !!state.lessons[lesson.id];
const levelDone = level => level.lessons.every(isDone);
const levelOpen = i => i===0 || levelDone(LEVELS[i-1]) || LEVELS[i].lessons.some(isDone);
const lessonOpen = (li, n) => isDone(LEVELS[li].lessons[n]) || (levelOpen(li) && LEVELS[li].lessons.slice(0,n).every(isDone));

/* ===== Helpers ===== */
const $ = s => document.querySelector(s);
function h(tag, props={}, ...kids){
  const el = document.createElement(tag);
  for(const [k,v] of Object.entries(props)){
    if(v==null || v===false) continue;
    if(k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v===true?'':v);
  }
  el.append(...kids.flat(Infinity).filter(k=>k!=null && k!==false));
  return el;
}
const ar = (text, cls='') => h('span',{class:'ar '+cls, lang:'ar'}, text);
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; };
const pick = a => a[Math.floor(Math.random()*a.length)];
const meter = (value,max,label) => h('div',{class:'meter', role:'progressbar','aria-label':label,'aria-valuemin':0,'aria-valuemax':max,'aria-valuenow':value}, h('i',{style:`width:${max?value/max*100:0}%`}));

/* Prefer visually similar letters as distractors. */
const LOOKALIKE = ['ba ta tha nun ya','dschim hha cha','dal dhal','ra zay waw','sin schin','sad dad','tta zza','ain ghain','fa qaf','kaf lam alif','mim ha'].map(g=>g.split(' '));
function options(l){
  const similar = shuffle((LOOKALIKE.find(g=>g.includes(l.id))||[]).filter(id=>id!==l.id)).slice(0,2).map(id=>BY_ID[id]);
  const rest = shuffle(LETTERS.filter(x=>x!==l && !similar.includes(x)));
  return shuffle([l, ...similar, ...rest].slice(0,4));
}
const opts = (list,label) => list.map(o=>({id:o.id, label:label(o)}));
const four = (item,pool) => shuffle([item, ...shuffle(pool.filter(x=>x!==item)).slice(0,3)]);
const positions = validFormPositions;

function markedWord(word, i, cls='word'){
  // ZWJ characters at the boundaries preserve joining across highlighted spans.
  const form = formInWord(word,i), before = form==='med'||form==='fin', after = form==='med'||form==='ini';
  return h('span',{class:'ar '+cls, lang:'ar'},
    word.slice(0,i)+(before?ZWJ:''),
    h('span',{class:'mark'}, (before?ZWJ:'')+word[i]+(after?ZWJ:'')),
    (after?ZWJ:'')+word.slice(i+1));
}

/* ===== Exercise types: each returns a prompt, display content, and four options. ===== */
const EXERCISES = {
  glyphToName: l => ({ask:'Wie heißt dieser Buchstabe?', stage:ar(l.ch,'glyph'), opts:opts(options(l),o=>o.name)}),
  nameToGlyph: l => ({ask:`Welches Zeichen ist „${l.name}“?`, stage:h('span',{class:'bigname'},l.name), opts:opts(options(l),o=>ar(o.ch))}),
  formToName: (l,pos=pick(positions(l))) => ({ask:'Zu welchem Buchstaben gehört diese Form?', stage:ar(formGlyph(l,pos),'glyph'), opts:formNameOptions(l,LETTERS,shuffle), note:`Form ${FORM_NAMES[pos]}.`}),
  nameToForm: (l,pos=pick(positions(l))) => ({ask:`Wie sieht ${l.name} ${FORM_NAMES[pos]} eines Wortes aus?`, stage:ar(l.ch,'glyph'), opts:opts(options(l),o=>ar(formGlyph(o,pos)))}),
  wordToName: l => { const [w,i,tr,de] = pick(l.words); return {ask:'Welcher Buchstabe ist markiert?', stage:markedWord(w,i), opts:opts(options(l),o=>o.name), note:`Form ${FORM_NAMES[formInWord(w,i)]} – ${tr} „${de}“.`}; },
  signToName: x => { const c = pick(CONSONANTS)[0]; return {ask:'Welches Zeichen siehst du?', stage:ar(Math.random()<.5?onCarrier(x.ch):c+x.ch,'glyph'), opts:opts(four(x,HARAKAT),o=>o.name)}; },
  nameToSign: x => ({ask:`Welches Zeichen ist „${x.name}“?`, stage:h('span',{class:'bigname'},x.name), opts:opts(four(x,HARAKAT),o=>ar(onCarrier(o.ch)))}),
  syllableToSound: x => { const c = pick(CONSONANTS), s = syllable(x,c); return {ask:'Wie wird das gelesen?', stage:ar(s[0],'glyph'), opts:opts(four(x,HARAKAT),o=>syllable(o,c)[1]), note:`${x.name}: ${s[1]}.`}; },
  soundToSyllable: x => { const c = pick(CONSONANTS), s = syllable(x,c); return {ask:`Was liest man als „${s[1]}“?`, stage:h('span',{class:'bigname'},s[1]), opts:opts(four(x,HARAKAT),o=>ar(syllable(o,c)[0])), note:`Das Zeichen ist ${x.name}.`}; },
  wordToSound: w => ({ask:'Wie liest man dieses Wort?', stage:ar(w.w,'word'), opts:opts(four(w,WORDS),o=>o.tr), note:`„${w.de}“`}),
  wordToMeaning: w => ({ask:'Was bedeutet dieses Wort?', stage:ar(w.w,'word'), opts:opts(four(w,WORDS),o=>o.de), note:w.tr}),
  soundToWord: w => ({ask:`Welches Wort liest man „${w.tr}“?`, stage:h('span',{class:'bigname'},w.tr), opts:opts(four(w,WORDS),o=>ar(o.w)), note:`„${w.de}“`}),
  meaningToWord: w => ({ask:`Wie heißt „${w.de}“ auf Arabisch?`, stage:h('span',{class:'bigname'},w.de), opts:opts(four(w,WORDS),o=>ar(o.w)), note:w.tr}),
};
/* Render a learning item (letter, diacritic, or word). */
const glyphOf = x => x.kind==='haraka' ? onCarrier(x.ch) : x.kind==='word' ? x.w : x.ch;
const typesFor = x => x.kind==='haraka' ? LEVELS[2].exercises : x.kind==='word' ? LEVELS[3].exercises : ['glyphToName','formToName','wordToName','nameToGlyph'];
const statOf = id => { const box = BY_ID[id].kind ? extra.stats : state.letters; return box[id] ||= {right:0,wrong:0}; };
const statRead = id => (BY_ID[id].kind ? extra.stats : state.letters)[id];
function buildQueue(level, lesson){
  const letters = lesson.items.map(id=>BY_ID[id]);
  if(lesson.exam){ const pool = level.intro==='haraka' ? [...letters,...letters] : letters; return shuffle(pool).slice(0,level.intro==='word'?20:99).map((l,n)=>({l, type:level.exercises[n%level.exercises.length]})); }
  // Include each letter once per exercise type, then shuffle the groups.
  const pool = letters.length<3 ? [...letters,...letters] : letters;
  return level.exercises.flatMap(type=>shuffle(pool).map(l=>({l,type})));
}

/* ===== Views ===== */
const view = $('#view');
let session = null, trainMode = 'names';

function show(...nodes){ view.replaceChildren(...nodes.flat(Infinity).filter(Boolean)); window.scrollTo(0,0); }

function renderLearn(){
  const all = LEVELS.flatMap((level,li)=>level.lessons.map((lesson,n)=>({level,li,lesson,n})));
  const next = all.find(x=>!isDone(x.lesson) && lessonOpen(x.li,x.n));
  const done = all.filter(x=>isDone(x.lesson)).length;
  show(
    h('h1',{}, done? 'Weiter geht’s' : 'Lerne das arabische Alphabet'),
    h('p',{class:'muted'}, next ? `Als Nächstes: Level ${next.li+1}, ${next.lesson.title}` : 'Alle Level abgeschlossen. Halte dein Wissen im Training frisch.'),
    h('div',{class:'row', style:'margin:14px 0 8px'},
      next && h('button',{class:'btn primary', onclick:()=>startLesson(next.li,next.n)}, done?'Weiterlernen':'Erste Lektion starten'),
      h('span',{class:'muted small'}, `${done} von ${all.length} Lektionen · Lernserie: ${streakNow()} ${streakNow()===1?'Tag':'Tage'}`)),
    meter(done, all.length, 'Gesamtfortschritt'),
    dailyCard(),
    !storageOk && h('p',{class:'note'},'Dein Browser erlaubt hier kein Speichern (z. B. privater Modus). Sichere deinen Fortschritt unter „Fortschritt“ als Datei.'),
    ...LEVELS.map((level,li)=>{
      const count = level.lessons.filter(isDone).length, open = levelOpen(li);
      const [cls,text] = levelDone(level) ? ['done','Abgeschlossen'] : open ? ['open','Verfügbar'] : ['','Gesperrt'];
      return h('section',{class:'level'},
        h('div',{class:'level-head'},
          h('div',{}, h('h2',{},`Level ${li+1} · ${level.title}`), h('p',{class:'muted small'}, open?level.desc:`${level.desc} Freischalten: Level ${li} abschließen.`)),
          h('span',{class:'tag '+cls}, text)),
        meter(count, level.lessons.length, `Fortschritt Level ${li+1}`),
        h('p',{class:'muted small'},`${count} von ${level.lessons.length} Lektionen`),
        h('ol',{class:'lessons'}, level.lessons.map((lesson,n)=>{
          const d = state.lessons[lesson.id], can = lessonOpen(li,n), isNext = next && next.lesson===lesson;
          return h('li',{}, h('button',{class:`lesson ${d?'done':''} ${isNext?'next':''}`, disabled:!can, 'data-lesson':lesson.id, onclick:()=>startLesson(li,n)},
            h('span',{class:'dot','aria-hidden':'true'}, d?'✓':lesson.exam?'★':String(n+1)),
            h('span',{}, h('strong',{},lesson.title), h('small',{}, d?`Bestwert ${d.best} %`:!can?'Noch gesperrt':lesson.exam?(lesson.desc||'Alle 28 Buchstaben · bestanden ab 80 %'):lesson.items.map(id=>BY_ID[id].name).join(', '))),
            lesson.exam ? h('span') : ar(lesson.items.slice(0,level.intro==='word'?2:4).map(id=>glyphOf(BY_ID[id])).join('  '))));
        })));
    }));
}

/* ----- Lesson ----- */
function startLesson(li, n){
  const level = LEVELS[li], lesson = level.lessons[n];
  session = {title:lesson.title, level, li, n, lesson, queue:buildQueue(level,lesson), solved:0, firstWrong:new Set(), seen:new Set()};
  session.total = session.queue.length;
  lesson.exam ? question() : intro(0);
}
function newSession(props){ session = {solved:0, firstWrong:new Set(), seen:new Set(), ...props}; session.total = session.queue.length; }
function startPractice(title, types, letters=LETTERS){
  if(!letters.length) return;
  const queue = shuffle(letters).slice(0,10).map((l,n)=>({l, type:types ? types[n%types.length] : pick(typesFor(l))}));
  newSession({title, practice:true, types, letters, queue, back:location.hash.slice(1)||'lernen'});
  question();
}
function quit(){ const back = (session && session.back) || lastBack; session = null; if(location.hash==='#'+back) route(); else location.hash = back; }
let lastBack = 'lernen';
const quizTop = () => h('div',{class:'quiz-top'},
  h('button',{class:'x','aria-label':'Übung beenden', onclick:quit},'×'),
  meter(session.solved, session.total, 'Fortschritt in der Lektion'),
  h('span',{class:'small muted'},`${session.solved}/${session.total}`));

function formsBox(l){
  return h('div',{class:'forms'}, validFormPositions(l).map(p=>h('div',{}, ar(formGlyph(l,p)), h('small',{},FORM_TITLES[p].split(' ')[0]))));
}
function connectorNote(l){
  return connectsLeft(l.ch) ? null : h('p',{class:'small muted'},`${l.name} verbindet sich nicht mit dem folgenden Buchstaben und hat daher keine eigene Initial- oder Medialform.`);
}
function intro(i){
  const l = BY_ID[session.lesson.items[i]], last = i===session.lesson.items.length-1, kind = session.level.intro;
  const btn = h('button',{class:'btn primary', id:'next', onclick:()=>last?question():intro(i+1)}, last?'Übung beginnen':'Weiter');
  const body = kind==='haraka' ? harakaBody(l) : kind==='word' ? wordBody(l)
    : [h('h1',{class:'prompt'}, l.name), h('p',{class:'prompt muted'}, l.sound),
       kind==='forms' ? h('div',{class:'card'}, formsBox(l), connectorNote(l), h('div',{class:'words', style:'margin-top:12px'}, wordCards(l))) : h('div',{class:'stage'}, ar(l.ch,'glyph'))];
  show(h('div',{class:'quiz'}, quizTop(),
    h('p',{class:'prompt muted'},`Kennenlernen ${i+1} von ${session.lesson.items.length}`),
    body, h('div',{class:'row', style:'justify-content:center;margin-top:18px'}, btn)));
  btn.focus({preventScroll:true});
}
function harakaBody(x){
  return [h('h1',{class:'prompt'}, x.name, ' ', ar(x.arName)), h('p',{class:'prompt muted'}, x.sound),
    h('div',{class:'stage'}, ar(onCarrier(x.ch),'glyph')), h('p',{class:'prompt'}, x.func),
    h('div',{class:'words card'}, x.examples.map(([a,tr,de])=>h('div',{}, ar(a), h('p',{class:'small'}, de?`${tr} – ${de}`:tr))))];
}
function wordBody(w){
  return [h('p',{class:'prompt muted'}, WORD_NOTES[w.group-1]),
    h('div',{class:'card', style:'text-align:center'},
      h('p',{class:'small muted'},'Silben, von rechts nach links'),
      h('div',{class:'syllables'}, w.syl.map((s,i)=>h('div',{}, ar(s), h('small',{}, w.sylTr[i])))),
      h('div',{class:'stage'}, ar(w.w,'word')),
      h('h1',{}, w.tr), h('p',{}, w.de))];
}
function wordCards(l){
  return l.words.map(([w,i,tr,de])=>h('div',{}, markedWord(w,i,''), h('p',{class:'small'},`${tr} – ${de}`), h('p',{class:'small muted'},FORM_TITLES[formInWord(w,i)])));
}

function question(){
  const item = session.queue[0];
  if(!item) return finish();
  if(item.card) return cardQuestion(item);
  const q = EXERCISES[item.type](item.l), correct = item.l.id;
  let answered = false;
  const feedback = h('div',{'aria-live':'polite'});
  const buttons = q.opts.map((o,i)=>h('button',{class:'opt','data-id':o.id, 'aria-keyshortcuts':String(i+1), onclick:()=>answer(o)}, o.label));
  function answer(o){
    if(answered) return; answered = true;
    const ok = o.id===correct, x = item.l;
    buttons.forEach((b,i)=>{ b.disabled = true; if(q.opts[i].id===correct) b.classList.add('right'); else if(q.opts[i]===o) b.classList.add('wrong'); });
    const first = !session.seen.has(item); session.seen.add(item);
    statOf(x.id)[ok?'right':'wrong']++;
    logDay({q:1, r:ok?1:0}); touchStreak(); save();
    session.queue.shift();
    if(ok) session.solved++;
    else {
      if(first) session.firstWrong.add(item);
      // Tests and free practice show each question once. Lessons repeat incorrectly answered questions.
      if(session.practice || session.lesson.exam) session.solved++;
      else session.queue.splice(Math.min(2,session.queue.length),0,item);
    }
    const next = h('button',{class:'btn primary', id:'next', onclick:question},'Weiter');
    feedback.className = 'feedback'+(ok?'':' bad');
    feedback.replaceChildren(h('div',{},
      h('strong',{}, ok?'Richtig!':'Leider falsch.'),
      h('p',{}, ok?'':'Richtig ist: ', `${x.name} (`, ar(glyphOf(x)), ')', q.note?` · ${q.note}`:'')), next);
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'nearest'});
  }
  show(h('div',{class:'quiz'}, quizTop(),
    h('h2',{class:'prompt'}, q.ask),
    h('div',{class:'stage'}, q.stage),
    h('div',{class:'options'}, buttons), feedback));
}

function finish(){
  const s = session, graded = s.total - (s.cardCount||0);
  const score = Math.round((graded - s.firstWrong.size)/(graded||1)*100);
  const passed = !s.lesson?.exam || score>=80;
  lastBack = s.back || 'lernen';
  logDay({s:1, daily:s.daily?1:0});
  if(!s.practice && passed){
    const old = state.lessons[s.lesson.id] || {best:0,runs:0};
    state.lessons[s.lesson.id] = {best:Math.max(old.best,score), runs:old.runs+1};
  }
  save();
  const again = () => s.cardSet ? startReview(s.cardSet.cards, s.cardSet.options) : startPractice(s.title,s.types,s.letters);
  let nextStep = null;
  if(!s.practice && passed){
    let li=s.li, n=s.n+1;
    if(n>=s.level.lessons.length){ li++; n=0; }
    if(LEVELS[li]) nextStep = h('button',{class:'btn primary', onclick:()=>startLesson(li,n)}, li!==s.li?`Level ${li+1} starten`:'Nächste Lektion');
  }
  const headline = s.daily ? 'Tägliche Wiederholung geschafft' : s.cardSet ? 'Wiederholung beendet' : s.practice ? 'Übung beendet' : !passed ? 'Fast geschafft' : s.lesson.exam ? `Level ${s.li+1} abgeschlossen!` : 'Lektion abgeschlossen!';
  const missed = [...new Set([...s.firstWrong].map(x=>x.l))];
  show(h('div',{class:'quiz card', style:'text-align:center'},
    h('h1',{}, headline),
    graded ? [h('p',{class:'bigname'}, score+' %'),
      h('p',{class:'muted'}, passed?'der Fragen beim ersten Versuch richtig':'Zum Bestehen brauchst du 80 %. Schau dir die Inhalte unten an und versuch es noch einmal.')] : null,
    s.cardCount ? h('p',{class:'muted'}, `${s.cardCount} ${s.cardCount===1?'Karte':'Karten'} wiederholt`) : null,
    missed.length ? [h('h3',{},'Zum Wiederholen'), h('div',{class:'grid'}, missed.map(tile))] : null,
    h('div',{class:'row', style:'justify-content:center;margin-top:20px'},
      nextStep, !s.daily && h('button',{class:'btn', onclick: s.practice ? again : ()=>startLesson(s.li,s.n)},'Noch einmal'), h('button',{class:'btn', onclick:quit},'Zur Übersicht'))));
  session = null;
}

/* ----- Practice ----- */
const tile = x => h('button',{class:'tile', 'data-letter':x.id, onclick:()=>x.kind==='haraka'?harakaDetail(x):x.kind==='word'?wordDetail(x):detail(x)}, ar(glyphOf(x)), h('span',{},x.kind==='word'?x.de:x.name));
function renderTraining(){
  const seg = (id,text) => h('button',{'aria-pressed':String(trainMode===id), onclick:()=>{trainMode=id; renderTraining();}}, text);
  const btn = (text,fn) => h('button',{class:'btn', onclick:fn}, text);
  show(
    h('h1',{},'Training'),
    h('p',{class:'muted'},'Alle Inhalte, frei und ohne Levelsperre. Deine Level bleiben dabei unverändert.'),
    h('h3',{},'Freies Üben (10 Fragen)'),
    h('div',{class:'row'},
      btn('Namen',()=>startPractice('Namen',['glyphToName','nameToGlyph'])),
      btn('Formen erkennen',()=>startPractice('Formen erkennen',['formToName'])),
      btn('In Wörtern',()=>startPractice('In Wörtern',['wordToName'])),
      btn('Harakat',()=>startPractice('Harakat',LEVELS[2].exercises,[...HARAKAT,...HARAKAT])),
      btn('Lesen',()=>startPractice('Lesen',LEVELS[3].exercises,WORDS)),
      weak().length ? btn(`Meine schwierigen (${weak().length})`,()=>startPractice('Schwierige',null,weak())) : null),
    h('h3',{},'Nachschlagen'),
    h('div',{class:'seg'}, seg('names','Buchstaben'), seg('forms','Alle Formen'), seg('harakat','Harakat'), seg('words','Wörter')),
    h('p',{class:'small muted', style:'margin-top:8px'},'Arabisch wird von rechts nach links gelesen. Tippe für Details.'),
    trainMode==='names' ? h('div',{class:'grid'}, LETTERS.map(tile))
    : trainMode==='harakat' ? h('div',{class:'grid'}, HARAKAT.map(tile))
    : trainMode==='words' ? h('div',{class:'grid wide'}, WORDS.map(tile))
    : h('div',{class:'formlist'}, LETTERS.map(l=>h('button',{class:'card formrow', onclick:()=>detail(l)}, h('strong',{},l.name), formsBox(l)))));
}
const isWeak = x => { const s=statRead(x.id); return !!s && s.wrong>0 && s.right < s.wrong*3; };
const isSure = x => { const s=statRead(x.id); return !!s && s.right>=3 && s.right>=s.wrong*3; };
const weak = () => [...LETTERS,...HARAKAT,...WORDS].filter(isWeak);
function sheet(title, ...content){
  const d = modal(h('div',{class:'row', style:'justify-content:space-between'}, h('h2',{},title), h('button',{class:'x','aria-label':'Schließen', onclick:()=>d.close()},'×')), ...content);
  return d;
}
function harakaDetail(x){
  sheet(x.name, ...harakaBody(x).slice(1), h('h3',{},'Mit Buchstaben'),
    h('div',{class:'words'}, CONSONANTS.slice(0,6).map(c=>{const s=syllable(x,c); return h('div',{}, ar(s[0]), h('p',{class:'small'},s[1]));})));
}
function wordDetail(w){ sheet(w.de, ...wordBody(w)); }

function modal(...content){
  const d = h('dialog',{}, ...content);
  d.addEventListener('close',()=>d.remove());
  d.addEventListener('click',e=>{ if(e.target===d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
function detail(l){
  const i = LETTERS.indexOf(l);
  const go = step => { d.close(); detail(LETTERS[(i+step+28)%28]); };
  const d = modal(
    h('div',{class:'row', style:'justify-content:space-between'}, h('h2',{},`${l.name} · ${i+1}/28`), h('button',{class:'x','aria-label':'Schließen', onclick:()=>d.close()},'×')),
    h('p',{class:'muted'}, l.sound),
    h('div',{class:'stage'}, ar(l.ch,'glyph')),
    formsBox(l), connectorNote(l),
    h('h3',{},'In Wörtern'), h('div',{class:'words'}, wordCards(l)),
    h('div',{class:'row', style:'justify-content:space-between;margin-top:16px'},
      h('button',{class:'btn', onclick:()=>go(-1)},'Zurück'), h('button',{class:'btn', onclick:()=>go(1)},'Weiter')));
}

function ask(title, text, yes, action){
  const d = modal(h('h2',{},title), h('p',{style:'margin:8px 0 16px'},text),
    h('div',{class:'row'}, h('button',{class:'btn primary', id:'confirm', onclick:()=>{d.close(); action();}}, yes), h('button',{class:'btn', onclick:()=>d.close()},'Abbrechen')));
}
/* Export uses browser APIs only; no provider SDK is required. */
async function download(filename, data, type='application/json'){
  const url = URL.createObjectURL(new Blob([data],{type}));
  const a = h('a',{href:url, download:filename});
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 10000);
  return `Exportiert als ${filename} (meist im Ordner „Downloads“).`;
}
async function exportFile(){
  const data = JSON.stringify({...state, version:2, extra, exported:new Date().toISOString()}, null, 2);
  const text = await download(`harf-fortschritt-${day()}.json`, data);
  const m = $('#msg'); if(m) m.textContent = text;
}
async function importFile(f){
  if(!f) return;
  let data = null, more = null;
  try{
    if(f.size < 2e7){
      const raw = JSON.parse(await f.text());
      data = sanitize(raw);
      if(data && raw.version===2) more = sanitizeExtra(raw.extra);
    }
  }catch(e){}
  $('#import-file').value = '';
  if(!data) return renderProgress('Diese Datei ist keine gültige Harf-Sicherung. Dein Fortschritt wurde nicht verändert.');
  const n = Object.keys(data.lessons).length;
  const what = `${n} abgeschlossene ${n===1?'Lektion':'Lektionen'}`;
  ask('Fortschritt importieren?', more
    ? `Die Datei enthält ${what} und ${more.cards.length} Karteikarten. Sie ersetzt alle Daten auf diesem Gerät (${Object.keys(state.lessons).length} Lektionen, ${extra.cards.length} Karten).`
    : `Ältere Sicherung mit ${what}. Sie ersetzt Lektionen, Buchstabenstatistik und Serie. Deine Karteikarten und die übrige Statistik bleiben erhalten.`,
    'Ersetzen', ()=>{ state=data; if(more) extra=more; save(); renderProgress('Import erfolgreich.'); });
}

/* ===== Navigation ===== */
function route(){
  const page = ['training','karten','fortschritt'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'lernen';
  session = null;
  document.querySelectorAll('nav a').forEach(a=> a.getAttribute('href')==='#'+page ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('dialog').forEach(d=>d.close());
  ({lernen:renderLearn, training:renderTraining, karten:()=>renderCards(), fortschritt:()=>renderProgress()})[page]();
}
addEventListener('hashchange', route);
document.querySelectorAll('header a').forEach(a=>a.addEventListener('click',()=>{ if(a.getAttribute('href')===(location.hash||'#lernen')) route(); }));
addEventListener('keydown', e=>{
  if(!session || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog')) return;
  if(e.key===' ' && $('#reveal') && e.target.tagName!=='BUTTON'){ e.preventDefault(); $('#reveal').click(); }
  if(/^[1-4]$/.test(e.key)) document.querySelectorAll('.rate')[e.key-1]?.click();
  if(/^[1-4]$/.test(e.key)) document.querySelectorAll('.opt')[e.key-1]?.click();
});
extra = loadExtra();
addEventListener('storage', ()=>{ state=load(); extra=loadExtra(); if(!session) route(); });
route();
if('serviceWorker' in navigator && document.documentElement.dataset.pwa) navigator.serviceWorker.register('sw.js').catch(()=>{});
