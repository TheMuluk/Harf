/* ===== Learning content ===== Add new alphabet content and levels in this file. */
// Fields: ID, character, name, pronunciation hint, examples [word, letter index, transliteration, German meaning].
const LETTERS = [
 ['alif','ا','Alif','Träger für langes ā',[['اسم',0,'ism','Name'],['باب',1,'bāb','Tür']]],
 ['ba','ب','Bāʾ','b wie in „Ball“',[['بيت',0,'bayt','Haus'],['كبير',1,'kabīr','groß'],['قلب',2,'qalb','Herz']]],
 ['ta','ت','Tāʾ','t wie in „Tisch“',[['تمر',0,'tamr','Datteln'],['كتاب',1,'kitāb','Buch'],['بيت',2,'bayt','Haus']]],
 ['tha','ث','Thāʾ','wie englisches th in „think“',[['ثوم',0,'thūm','Knoblauch'],['مثل',1,'mithl','wie'],['حديث',3,'ḥadīth','Gespräch']]],
 ['dschim','ج','Dschīm','dsch wie in „Dschungel“',[['جمل',0,'dschamal','Kamel'],['شجرة',1,'schadschara','Baum'],['ثلج',2,'thaldsch','Schnee']]],
 ['hha','ح','Ḥāʾ','kräftig gehauchtes h aus der Kehle',[['حليب',0,'ḥalīb','Milch'],['بحر',1,'baḥr','Meer'],['ملح',2,'milḥ','Salz']]],
 ['cha','خ','Chāʾ','ch wie in „Bach“',[['خبز',0,'chubz','Brot'],['نخلة',1,'nachla','Palme'],['مطبخ',3,'maṭbach','Küche']]],
 ['dal','د','Dāl','d wie in „Dach“',[['درس',0,'dars','Lektion'],['ولد',2,'walad','Junge']]],
 ['dhal','ذ','Dhāl','wie englisches th in „this“',[['ذهب',0,'dhahab','Gold'],['لذيذ',3,'ladhīdh','lecker']]],
 ['ra','ر','Rāʾ','gerolltes Zungenspitzen-r',[['رأس',0,'raʾs','Kopf'],['قمر',2,'qamar','Mond']]],
 ['zay','ز','Zāy','stimmhaftes s wie in „Sonne“',[['زيت',0,'zayt','Öl'],['خبز',2,'chubz','Brot']]],
 ['sin','س','Sīn','scharfes s wie in „Haus“',[['سمك',0,'samak','Fisch'],['مسجد',1,'masdschid','Moschee'],['شمس',2,'schams','Sonne']]],
 ['schin','ش','Schīn','sch wie in „Schule“',[['شمس',0,'schams','Sonne'],['مشمش',1,'mischmisch','Aprikosen'],['مشمش',3,'mischmisch','Aprikosen']]],
 ['sad','ص','Ṣād','dumpfes, emphatisches s',[['صف',0,'ṣaff','Klasse'],['عصير',1,'ʿaṣīr','Saft'],['مقص',2,'miqaṣṣ','Schere']]],
 ['dad','ض','Ḍād','dumpfes, emphatisches d',[['ضوء',0,'ḍauʾ','Licht'],['أخضر',2,'achḍar','grün'],['بيض',2,'bayḍ','Eier']]],
 ['tta','ط','Ṭāʾ','dumpfes, emphatisches t',[['طفل',0,'ṭifl','Kind'],['مطر',1,'maṭar','Regen'],['خيط',2,'chayṭ','Faden']]],
 ['zza','ظ','Ẓāʾ','dumpfes, emphatisches stimmhaftes th/z',[['ظهر',0,'ẓuhr','Mittag'],['نظيف',1,'naẓīf','sauber'],['حفظ',2,'ḥifẓ','Auswendiglernen']]],
 ['ain','ع','ʿAin','gepresster Kehllaut, im Deutschen unbekannt',[['عين',0,'ʿayn','Auge'],['لعبة',1,'luʿba','Spiel'],['سبع',2,'sabʿ','sieben']]],
 ['ghain','غ','Ghain','ähnlich dem deutschen Gaumen-r',[['غيم',0,'ghaym','Wolken'],['صغير',1,'ṣaghīr','klein'],['صمغ',2,'ṣamgh','Harz']]],
 ['fa','ف','Fāʾ','f wie in „Fisch“',[['فيل',0,'fīl','Elefant'],['سفر',1,'safar','Reise'],['سيف',2,'sayf','Schwert']]],
 ['qaf','ق','Qāf','k-Laut tief hinten am Zäpfchen',[['قلم',0,'qalam','Stift'],['بقرة',1,'baqara','Kuh'],['صديق',3,'ṣadīq','Freund']]],
 ['kaf','ك','Kāf','k wie in „Kind“',[['كلب',0,'kalb','Hund'],['سكر',1,'sukkar','Zucker'],['سمك',2,'samak','Fisch']]],
 ['lam','ل','Lām','l wie in „Licht“',[['ليمون',0,'laymūn','Zitronen'],['قلم',1,'qalam','Stift'],['جمل',2,'dschamal','Kamel']]],
 ['mim','م','Mīm','m wie in „Maus“',[['مفتاح',0,'miftāḥ','Schlüssel'],['شمس',1,'schams','Sonne'],['قلم',2,'qalam','Stift']]],
 ['nun','ن','Nūn','n wie in „Nase“',[['نجم',0,'nadschm','Stern'],['بنت',1,'bint','Mädchen'],['عين',2,'ʿayn','Auge']]],
 ['ha','ه','Hāʾ','h wie in „Haus“',[['هرم',0,'haram','Pyramide'],['نهر',1,'nahr','Fluss'],['وجه',2,'wadschh','Gesicht']]],
 ['waw','و','Wāw','w wie englisch „water“, auch langes ū',[['ورد',0,'ward','Rosen'],['حلو',2,'ḥulw','süß']]],
 ['ya','ي','Yāʾ','j wie in „Jahr“, auch langes ī',[['يد',0,'yad','Hand'],['بيت',1,'bayt','Haus'],['كرسي',3,'kursī','Stuhl']]],
].map(([id,ch,name,sound,words])=>({id,ch,name,sound,words}));
const BY_ID = Object.fromEntries(LETTERS.map(l=>[l.id,l]));

/* ===== Letter forms ===== */
const ZWJ = '\u200D';
const NON_CONNECTORS = 'اأإآدذرزوؤةء';            // These characters do not connect to the following character.
const connectsLeft = ch => !NON_CONNECTORS.includes(ch);
const FORM_NAMES = {iso:'isoliert', ini:'am Anfang', med:'in der Mitte', fin:'am Ende'};
const FORM_TITLES = {iso:'Isoliert', ini:'Anfang (initial)', med:'Mitte (medial)', fin:'Ende (final)'};
function formGlyph(l, pos){
  const c = connectsLeft(l.ch);
  if(pos==='ini') return c ? l.ch+ZWJ : l.ch;
  if(pos==='med') return c ? ZWJ+l.ch+ZWJ : ZWJ+l.ch;
  if(pos==='fin') return l.ch==='ء' ? l.ch : ZWJ+l.ch;
  return l.ch;
}
// Only quiz forms that actually exist. Right-joining letters do not have a distinct initial or medial form.
// These letters have no distinct initial or medial form; hamza does not join.
function validFormPositions(l){
  return ['iso', ...(connectsLeft(l.ch)?['ini','med']:[]), ...(l.ch==='ء'?[]:['fin'])];
}
/* Determine the contextual form of the character at index i in a word. */
function formInWord(word, i){
  const prev = i>0 && connectsLeft(word[i-1]);
  const next = i<word.length-1 && connectsLeft(word[i]) && word[i+1]!=='ء';
  return prev ? (next?'med':'fin') : (next?'ini':'iso');
}

/* ===== Level =====
   Add a new level as a new entry: lessons (items = IDs) and exercise types (see EXERCISES in app.js). */
const GROUPS = [['alif','ba','ta','tha'],['dschim','hha','cha','dal'],['dhal','ra','zay','sin'],['schin','sad','dad','tta'],
  ['zza','ain','ghain','fa'],['qaf','kaf','lam','mim'],['nun','ha','waw','ya']];
const lessonsFor = prefix => [
  ...GROUPS.map((items,i)=>({id:`${prefix}-${i+1}`, title:`Lektion ${i+1}`, items})),
  {id:`${prefix}-test`, title:'Abschlussprüfung', items:LETTERS.map(l=>l.id), exam:true},
];
const LEVELS = [
  {id:'l1', title:'Grundformen', desc:'Die 28 Buchstaben erkennen und benennen.', intro:'name', exercises:['glyphToName','nameToGlyph'], lessons:lessonsFor('l1')},
  {id:'l2', title:'Verbindungsformen', desc:'Isoliert, initial, medial und final – auch in echten Wörtern.', intro:'forms', exercises:['formToName','wordToName'], lessons:lessonsFor('l2')},
];
