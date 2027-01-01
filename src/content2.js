/* ===== Harakat and introductory vocabulary ===== */
// Fields: ID, character, name, Arabic name, function, pronunciation, examples [Arabic, transliteration, German].
const HARAKAT = [
 ['h-fatha','\u064E','Fatha','فَتْحَة','Kurzer Vokal a. Ein kleiner Strich über dem Buchstaben.','kurzes a wie in „Mann“',[['بَ','ba',''],['سَ','sa',''],['كَتَبَ','kataba','er schrieb']]],
 ['h-kasra','\u0650','Kasra','كَسْرَة','Kurzer Vokal i. Ein kleiner Strich unter dem Buchstaben.','kurzes i wie in „mit“',[['بِ','bi',''],['سِ','si',''],['بِنْت','bint','Mädchen']]],
 ['h-damma','\u064F','Damma','ضَمَّة','Kurzer Vokal u. Ein kleines Wāw über dem Buchstaben.','kurzes u wie in „und“',[['بُ','bu',''],['سُ','su',''],['كُتُب','kutub','Bücher']]],
 ['h-sukun','\u0652','Sukūn','سُكُون','Zeigt, dass auf den Konsonanten kein Vokal folgt. Ein kleiner Kreis darüber.','der Konsonant schließt die Silbe',[['أَبْ','ab',''],['مِنْ','min','von'],['قَلْب','qalb','Herz']]],
 ['h-shadda','\u0651','Schadda','شَدَّة','Verdoppelt den Konsonanten. Der Vokal steht bei der Schadda (Kasra meist direkt darunter).','Konsonant lang und deutlich, wie „Bett-tuch“',[['أَبَّ','abba',''],['أُمّ','umm','Mutter'],['سُكَّر','sukkar','Zucker']]],
 ['h-fathatan','\u064B','Fathatan','فَتْحَتَان','Unbestimmte Endung -an (Tanwīn). Meist mit einem stützenden Alif geschrieben, nicht aber nach Tāʾ marbūṭa (ة).','an am Wortende',[['بًا','ban',''],['شُكْرًا','schukran','danke'],['مَرَّةً','marratan','einmal']]],
 ['h-kasratan','\u064D','Kasratan','كَسْرَتَان','Unbestimmte Endung -in (Tanwīn). Zwei Striche unter dem Buchstaben.','in am Wortende',[['بٍ','bin',''],['بَابٍ','bābin','(einer) Tür'],['كِتَابٍ','kitābin','(eines) Buches']]],
 ['h-dammatan','\u064C','Dammatan','ضَمَّتَان','Unbestimmte Endung -un (Tanwīn). Zwei Damma über dem Buchstaben, oft als ein Zeichen geschrieben.','un am Wortende',[['بٌ','bun',''],['بَابٌ','bābun','eine Tür'],['قَلَمٌ','qalamun','ein Stift']]],
].map(([id,ch,name,arName,func,sound,examples])=>({kind:'haraka',id,ch,name,arName,func,sound,examples}));
HARAKAT.forEach(x=>BY_ID[x.id]=x);
const onCarrier = ch => '\u0640'+ch+'\u0640';   // Use tatweel as a neutral carrier.

/* Build a consonant syllable: [Arabic script, transliteration]. */
const CONSONANTS = [['ب','b'],['ت','t'],['د','d'],['ر','r'],['س','s'],['م','m'],['ن','n'],['ف','f'],['ك','k']];
function syllable(h,[c,t]){
  switch(h.id){
    case 'h-fatha': return [c+'\u064E', t+'a'];
    case 'h-kasra': return [c+'\u0650', t+'i'];
    case 'h-damma': return [c+'\u064F', t+'u'];
    case 'h-sukun': return ['أَ'+c+'\u0652', 'a'+t];
    case 'h-shadda': return ['أَ'+c+'\u0651\u064E', 'a'+t+t+'a'];
    case 'h-fathatan': return [c+'\u064B\u0627', t+'an'];
    case 'h-kasratan': return [c+'\u064D', t+'in'];
    default: return [c+'\u064C', t+'un'];
  }
}

// Fields: ID, lesson, word, transliteration, German meaning, syllables (Arabic), syllables (transliteration).
const WORDS = [
 [1,'kataba','كَتَبَ','kataba','er schrieb','كَ تَ بَ'],[1,'darasa','دَرَسَ','darasa','er lernte','دَ رَ سَ'],
 [1,'dschalasa','جَلَسَ','dschalasa','er setzte sich','جَ لَ سَ'],[1,'dhahaba','ذَهَبَ','dhahaba','er ging','ذَ هَ بَ'],
 [2,'min','مِنْ','min','von, aus','مِنْ'],[2,'qalb','قَلْبٌ','qalbun','ein Herz','قَلْ بٌ','qal bun'],
 [2,'bint','بِنْتٌ','bintun','ein Mädchen','بِنْ تٌ','bin tun'],[2,'bayt','بَيْتٌ','baytun','ein Haus','بَيْ تٌ','bay tun'],
 [3,'bab','بَابٌ','bābun','eine Tür','بَا بٌ','bā bun'],[3,'nur','نُورٌ','nūrun','ein Licht','نُو رٌ','nū run'],
 [3,'fil','فِيلٌ','fīlun','ein Elefant','فِي لٌ','fī lun'],[3,'kitab','كِتَابٌ','kitābun','ein Buch','كِ تَا بٌ','ki tā bun'],
 [4,'umm','أُمٌّ','ummun','eine Mutter','أُمْ مٌ','um mun'],[4,'dschadd','جَدٌّ','dschaddun','ein Großvater','جَدْ دٌ','dschad dun'],
 [4,'sukkar','سُكَّرٌ','sukkarun','Zucker','سُكْ كَ رٌ','suk ka run'],[4,'muallim','مُعَلِّمٌ','muʿallimun','ein Lehrer','مُ عَلْ لِ مٌ','mu ʿal li mun'],
 [5,'madrasa','مَدْرَسَةٌ','madrasatun','eine Schule','مَدْ رَ سَ ةٌ','mad ra sa tun'],[5,'schadschara','شَجَرَةٌ','schadscharatun','ein Baum','شَ جَ رَ ةٌ','scha dscha ra tun'],
 [5,'madina','مَدِينَةٌ','madīnatun','eine Stadt','مَ دِي نَ ةٌ','ma dī na tun'],[5,'sayyara','سَيَّارَةٌ','sayyāratun','ein Auto','سَيْ يَا رَ ةٌ','say yā ra tun'],
 [6,'alqamar','الْقَمَرُ','al-qamaru','der Mond','الْ قَ مَ رُ','al qa ma ru'],[6,'albayt','الْبَيْتُ','al-baytu','das Haus','الْ بَيْ تُ','al bay tu'],
 [6,'aschschams','الشَّمْسُ','asch-schamsu','die Sonne','اَشْ شَمْ سُ','asch scham su'],[6,'annur','النُّورُ','an-nūru','das Licht','اَنْ نُو رُ','an nū ru'],
].map(([group,id,w,tr,de,sa,st])=>({kind:'word',id:'w-'+id,group,w,tr,de,name:tr,syl:sa.split(' '),sylTr:(st||tr.replace(/(dh|sch|dsch|.)a/g,'$1a ').trim()).split(' ')}));
WORDS.forEach(x=>BY_ID[x.id]=x);
const WORD_NOTES = [
  'Lies von rechts nach links: Jeder Buchstabe mit Fatha ergibt eine Silbe. Verbinde die Silben zum Wort.',
  'Sukūn schließt eine Silbe. Die Endung -un (Dammatan) heißt „ein, eine“. Am Satzende (Pause) spricht man sie meist nicht: bayt statt baytun.',
  'Fatha + Alif = langes ā, Damma + Wāw = langes ū, Kasra + Yāʾ = langes ī.',
  'Schadda verdoppelt den Konsonanten: Er schließt eine Silbe und beginnt die nächste. Das Alif mit Hamza (أ) ist ein Knacklaut.',
  'Das Tāʾ marbūṭa (ة) steht oft am Ende weiblicher Wörter. Vor der Endung klingt es wie t, in der Pause nur wie a.',
  'Der Artikel „al-“ bleibt vor Mondbuchstaben hörbar (al-qamar). Vor Sonnenbuchstaben gleicht sich das l an (asch-schams). Die Silben zeigen hier die Aussprache, nicht die Schreibung.',
];

{
  const mk = (p,groups,all,examDesc) => [...groups.map((items,i)=>({id:`${p}-${i+1}`, title:`Lektion ${i+1}`, items})), {id:`${p}-test`, title:'Abschlussprüfung', items:all, exam:true, desc:examDesc}];
  LEVELS.push(
    {id:'l3', title:'Harakat', desc:'Vokal- und Aussprachezeichen erkennen und lesen.', intro:'haraka', exercises:['signToName','nameToSign','syllableToSound','soundToSyllable'],
     lessons:mk('l3',[['h-fatha','h-kasra','h-damma'],['h-sukun'],['h-shadda'],['h-fathatan','h-kasratan','h-dammatan']], HARAKAT.map(x=>x.id), 'Alle 8 Zeichen · bestanden ab 80 %')},
    {id:'l4', title:'Erste Wörter lesen', desc:'Silben verbinden, Wörter lesen und verstehen.', intro:'word', exercises:['wordToSound','wordToMeaning','soundToWord','meaningToWord'],
     lessons:mk('l4',[1,2,3,4,5,6].map(g=>WORDS.filter(w=>w.group===g).map(w=>w.id)), WORDS.map(w=>w.id), '20 Wörter gemischt · bestanden ab 80 %')},
  );
}
