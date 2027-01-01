'use strict';
/* ===== Daily review ===== */
function learnedItems(){
  const ids = new Set();
  LEVELS.forEach(level=>level.lessons.forEach(l=>{ if(state.lessons[l.id]) l.items.forEach(id=>ids.add(id)); }));
  Object.keys(state.letters).forEach(id=>ids.add(id)); Object.keys(extra.stats).forEach(id=>ids.add(id));
  return [...ids].map(id=>BY_ID[id]);
}
/* Use up to 8 due flashcards and 10 questions; prioritize difficult items and randomize the rest from learned content. */
function dailyPlan(){
  const learned = learnedItems();
  const hard = shuffle(learned.filter(isWeak)).slice(0,6);
  const fresh = shuffle(learned.filter(x=>!hard.includes(x))).slice(0, 10-hard.length);
  return {cards:dueQueue(extra.cards,8,3).slice(0,8), items:[...hard,...fresh], hard:hard.length};
}
function startDaily(){
  const plan = dailyPlan();
  const queue = shuffle([...plan.items.map(l=>({l, type:pick(typesFor(l))})), ...plan.cards.map(card=>({card}))]);
  if(!queue.length) return;
  newSession({title:'Täglich', daily:true, practice:true, queue, cardCount:plan.cards.length, back:'lernen', letters:plan.items});
  question();
}
function dailyCard(){
  const done = extra.days[day()]?.daily, plan = dailyPlan(), size = plan.cards.length+plan.items.length, streak = streakNow();
  const parts = [plan.items.length&&`${plan.items.length} Fragen`, plan.hard&&`davon ${plan.hard} schwierige`, plan.cards.length&&`${plan.cards.length} Karten`].filter(Boolean);
  return h('div',{class:'card daily'},
    h('div',{}, h('h2',{},'Tägliche Wiederholung'),
      h('p',{class:'muted small'}, !size ? 'Schließe deine erste Lektion ab, dann stellt sich hier deine Wiederholung zusammen.' : done ? 'Heute erledigt.' : parts.join(' · ')),
      h('p',{class:'muted small'}, streak ? `${streak} ${streak===1?'Lerntag':'Lerntage'} in Folge` : '')),
    size ? h('button',{class:'btn'+(done?'':' primary'), id:'daily', onclick:startDaily}, done?'Noch eine Runde':'Starten') : '');
}

/* ===== Statistics and backup ===== */
const sum = (list,f) => list.reduce((a,x)=>a+f(x),0);
const percent = (r,n) => n ? Math.round(r/n*100)+' %' : '–';
function weeks(n=12){
  const monday = -((new Date().getDay()+6)%7);
  return Array.from({length:n},(_,i)=>{
    const start = monday-(n-1-i)*7;
    const days = Array.from({length:7},(_,d)=>({date:day(start+d), future:start+d>0, ...extra.days[day(start+d)]}));
    const right = sum(days,d=>(d.r||0)+(d.cr||0)), total = sum(days,d=>(d.q||0)+(d.c||0));
    return {label:days[0].date.slice(8)+'.'+days[0].date.slice(5,7)+'.', days, right, total};
  });
}
function trendChart(data){
  const info = h('p',{class:'small muted', id:'trendinfo'},'Balken antippen für Details.');
  return [h('div',{class:'chart'},
    h('div',{class:'axis'}, h('span',{},'100 %'), h('span',{},'50 %'), h('span',{},'0 %')),
    h('div',{class:'bars'}, data.map(w=>{
      const text = `Woche ab ${w.label}: ${w.total ? `${percent(w.right,w.total)} richtig bei ${w.total} Antworten` : 'keine Aktivität'}`;
      const set = ()=>info.textContent=text;
      return h('button',{class:'bar', title:text, 'aria-label':text, onclick:set, onmouseenter:set, onfocus:set},
        h('i',{style:`height:${w.total?Math.max(2,w.right/w.total*100):0}%`}));
    }))),
    h('div',{class:'xaxis'}, h('span',{},data[0].label), h('span',{},'diese Woche')), info];
}
function activity(data){
  const level = n => !n?0 : n<10?1 : n<30?2 : 3;
  return h('div',{class:'heat'}, data.map(w=>h('div',{}, w.days.map(d=>{
    const n = (d.q||0)+(d.c||0), text = `${d.date.split('-').reverse().join('.')}: ${n} Antworten`;
    return h('span',{class:d.future?'future':'l'+level(n), title:d.future?null:text, role:'img', 'aria-label':text});
  }))));
}
function renderProgress(message){
  const lessons = LEVELS.flatMap(l=>l.lessons), doneCount = lessons.filter(isDone).length;
  const all = [...LETTERS,...HARAKAT,...WORDS];
  const stats = [...Object.values(state.letters), ...Object.values(extra.stats)];
  const right = sum(stats,s=>s.right), wrong = sum(stats,s=>s.wrong);
  const days = Object.values(extra.days);
  const dates = Object.keys(extra.days).filter(k=>(extra.days[k].q||0)+(extra.days[k].c||0)>0).sort();
  const hardItems = list => list.filter(isWeak).sort((a,b)=>statRead(b.id).wrong-statRead(a.id).wrong).slice(0,8);
  const hardCards = extra.cards.filter(isHard).sort((a,b)=>b.srs.lapses-a.srs.lapses).slice(0,8);
  const open = extra.cards.filter(isDue).length;
  const tileStat = (v,t) => h('div',{class:'card stat'}, h('b',{},String(v)), h('span',{class:'muted small'},t));
  const weakRow = (title,list) => list.length ? h('div',{class:'weakrow'},
    h('div',{}, h('strong',{},title), h('p',{class:'chips'}, list.map(x=>{const s=statRead(x.id); return h('span',{class:'chip'}, ar(glyphOf(x)), ` ${x.name} · ${s.wrong}× falsch`);}))),
    h('button',{class:'btn', onclick:()=>startPractice(title,null,list)},'Üben')) : null;
  const focus = [weakRow('Buchstaben',hardItems(LETTERS)), weakRow('Harakat',hardItems(HARAKAT)), weakRow('Wörter',hardItems(WORDS)),
    hardCards.length ? h('div',{class:'weakrow'}, h('div',{}, h('strong',{},'Schwierige Vokabeln'), h('p',{class:'chips'}, hardCards.map(c=>h('span',{class:'chip'}, ar(c.ar), ` ${c.de}`)))),
      h('button',{class:'btn', onclick:()=>startReview(hardCards,{all:true})},'Üben')) : null,
    open ? h('div',{class:'weakrow'}, h('div',{}, h('strong',{},'Offene Wiederholungen'), h('p',{class:'muted small'},`${open} Karten warten`)), h('button',{class:'btn', onclick:()=>startReview(extra.cards)},'Wiederholen')) : null].filter(Boolean);
  const chapters = LEVELS.map((level,li)=>{
    const c = level.lessons.filter(isDone).length;
    const items = level.lessons.at(-1).items.map(id=>BY_ID[id]);
    const status = levelDone(level) ? 'Abgeschlossen' : c ? 'Begonnen' : levelOpen(li) ? 'Verfügbar' : 'Gesperrt';
    return h('div',{class:'chapter'},
      h('div',{class:'row', style:'justify-content:space-between'}, h('strong',{class:'small'},`Level ${li+1} · ${level.title}`), h('span',{class:'tag'+(status==='Abgeschlossen'?' done':'')}, status)),
      meter(c, level.lessons.length, `Level ${li+1}`),
      h('p',{class:'small muted'}, `${c}/${level.lessons.length} Lektionen` + (li===1?'':` · ${items.filter(isSure).length}/${items.length} sicher`)));
  });
  const sure = all.filter(isSure), sureCards = extra.cards.filter(isMastered);
  const file = h('input',{type:'file', accept:'.json,application/json', id:'import-file', hidden:true, onchange:e=>importFile(e.target.files[0])});
  const trend = weeks();
  show(
    h('h1',{},'Fortschritt'),
    h('h3',{},'Das solltest du wiederholen'),
    h('div',{class:'card', id:'focus'}, focus.length ? focus : h('p',{class:'muted'}, right+wrong ? 'Im Moment nichts Auffälliges.' : 'Sobald du geübt hast, siehst du hier deine Schwachstellen.')),
    h('h3',{},'Überblick'),
    h('div',{class:'stats'},
      tileStat(percent(doneCount,lessons.length),`Gesamt: ${doneCount}/${lessons.length} Lektionen`),
      tileStat(right+wrong,'beantwortete Übungen'),
      tileStat(sum(days,d=>d.c||0),'Kartenwiederholungen'),
      tileStat(open,'offene Karten'),
      tileStat(streakNow(),'Tage in Folge'),
      tileStat(dates.length,'Lerntage erfasst')),
    h('div',{class:'card'},
      h('p',{class:'small'},`Richtig: ${right} · Falsch: ${wrong} · Trefferquote ${percent(right,right+wrong)}`),
      meter(right, right+wrong, 'Anteil richtiger Antworten')),
    h('h3',{},'Kapitel'), h('div',{class:'card'}, chapters),
    h('h3',{},'Trefferquote, letzte 12 Wochen'),
    h('div',{class:'card'}, trendChart(trend),
      h('details',{}, h('summary',{class:'small'},'Als Tabelle'), h('table',{}, h('tbody',{}, trend.filter(w=>w.total).map(w=>h('tr',{}, h('td',{},'ab '+w.label), h('td',{},percent(w.right,w.total)), h('td',{},`${w.total} Antworten`))))))),
    h('h3',{},'Lerntage'),
    h('div',{class:'card'}, activity(trend),
      h('p',{class:'small muted'}, dates.length ? `Erfasst seit ${dates[0].split('-').reverse().join('.')}. Dunkler bedeutet mehr Übung.` : 'Noch keine Lerntage erfasst.')),
    h('h3',{},'Sicher beherrscht'),
    h('div',{class:'card'}, sure.length||sureCards.length
      ? h('p',{class:'chips'}, sure.map(x=>h('span',{class:'chip'}, ar(glyphOf(x)))), sureCards.slice(0,40).map(c=>h('span',{class:'chip'}, ar(c.ar))))
      : h('p',{class:'muted small'},'Ein Inhalt gilt als sicher nach mindestens drei richtigen Antworten bei hoher Trefferquote, eine Karte ab 21 Tagen Abstand.')),
    h('h3',{},'Sichern und mitnehmen'),
    h('div',{class:'card'},
      h('p',{},'Alle Daten liegen nur in diesem Browser auf diesem Gerät. Es gibt kein Konto und keinen Server. Die Sicherungsdatei enthält Fortschritt, Karteikarten, Statistik und Lerntage.'),
      h('div',{class:'row', style:'margin-top:14px'},
        h('button',{class:'btn primary', id:'export', onclick:exportFile},'Alles exportieren'),
        h('button',{class:'btn', onclick:()=>file.click()},'Datei importieren'), file),
      h('p',{class:'small', id:'msg', role:'status', style:'margin-top:10px'}, message||'')),
    h('h3',{},'Zurücksetzen'),
    h('div',{class:'row'},
      h('button',{class:'btn danger', onclick:()=>ask('Lernfortschritt löschen?','Lektionen, Statistik, Lerntage und der Lernstand der Karten werden gelöscht. Deine Karteikarten bleiben erhalten.','Endgültig löschen',()=>{
        state=emptyState(); extra={...emptyExtra(), cards:extra.cards.map(c=>({...c,srs:null})), decks:extra.decks}; save(); renderProgress('Fortschritt gelöscht.');})},'Fortschritt löschen'),
      h('button',{class:'btn danger', onclick:()=>ask('Wirklich alles löschen?','Auch alle eigenen Karteikarten werden gelöscht.','Alles löschen',()=>{state=emptyState(); extra=emptyExtra(); save(); renderProgress('Alle Daten gelöscht.');})},'Alles löschen')),
    h('p',{class:'small muted', style:'margin-top:32px'},'Arabische Schrift: Noto Naskh Arabic (SIL Open Font License).'));
}
function toast(text){
  const t = h('div',{class:'toast', role:'alert'}, text);
  document.body.append(t); setTimeout(()=>t.remove(), 8000);
}
