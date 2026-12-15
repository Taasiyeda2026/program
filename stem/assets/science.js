(()=>{
'use strict';

const SITE='https://taasiyeda.work/stem/';
const {isExcluded,isPublishedActivity}=SCIENCE_SELECTION;
const AGE_A_C='א׳–ג׳';
const AGE_D_F='ד׳–ו׳';
const AGE_BOTH='א׳–ו׳';

const TRACK_META={
  courses:{
    number:1,
    short:'תוכניות חינוכיות',
    blurb:'למידה מתמשכת בתחומי המדע והטכנולוגיה.',
    image:'/stem/assets/images/track-courses.webp'
  },
  workshops:{
    number:2,
    short:'סדנאות STEM',
    blurb:'התנסות מעשית ויצירת תוצרים אישיים.',
    image:'/stem/assets/images/track-makers.webp'
  },
  peak_days:{
    number:3,
    short:'ימי שיא',
    blurb:'חוויות מדעיות המשלבות חקר, גילוי והתנסות.',
    image:'/stem/assets/images/track-peak-days.webp'
  },
  camps:{
    number:4,
    short:'קייטנות',
    blurb:'חוויות חקר ויצירה בחופשות הלימודים ובקיץ.',
    image:'/stem/assets/images/track-camps.webp'
  }
};


function isDedicatedTrackImage(path){
  return typeof path==='string'&&/\/stem\/assets\/images\/track-[a-z0-9_-]+\.(webp|jpg|jpeg|png)(?:\?|$)/i.test(path);
}

const PUBLIC_TRACK_IDS=new Set(Object.keys(SCIENCE_SELECTION.tracks));

const FALLBACK_TRACKS=[
  {id:'courses',sort_order:1,title:TRACK_META.courses.short,subtitle:'קורסים וחוגי העשרה',description:TRACK_META.courses.blurb,image_path:TRACK_META.courses.image,status:'published'},
  {id:'workshops',sort_order:2,title:TRACK_META.workshops.short,subtitle:'סדנאות STEM ליסודי',description:TRACK_META.workshops.blurb,image_path:TRACK_META.workshops.image,status:'published'},
  {id:'peak_days',sort_order:3,title:TRACK_META.peak_days.short,subtitle:'ימי שיא וחדר בריחה',description:TRACK_META.peak_days.blurb,image_path:TRACK_META.peak_days.image,status:'published'},
  {id:'camps',sort_order:4,title:TRACK_META.camps.short,subtitle:'טכנו-כיף ועל חלל',description:TRACK_META.camps.blurb,image_path:TRACK_META.camps.image,status:'published'}
];

const FALLBACK_CAMPS=[
  {id:'camp-techno-kef',track_id:'camps',item_type:'camp',parent_id:null,source_kind:'manual',source_id:null,display_title:'טכנו-כיף',display_subtitle:'קייטנת מייקרים STEM',description:'קייטנת מדע וטכנולוגיה המזמינה את המשתתפים ללמוד דרך עשייה, חקר והתנסות.',age_label:null,sort_order:1,status:'published',meta:{image:'/stem/assets/images/camp-techno-kef.png'}},
  {id:'camp-space',track_id:'camps',item_type:'camp',parent_id:null,source_kind:'manual',source_id:null,display_title:'על חלל',display_subtitle:'קייטנת חלל ואסטרונומיה',description:'קייטנה חווייתית המזמינה את המשתתפים לצאת למסע מרתק בעולמות החלל, האסטרונומיה והטכנולוגיה.',age_label:null,sort_order:2,status:'published',meta:{image:'/stem/assets/images/camp-space.png'}}
];

const FALLBACK_COURSES=[
  {id:'course-6089',track_id:'courses',item_type:'course',parent_id:'age-courses-primary',source_kind:'program',source_id:'6089',display_title:'ביומימיקרי',display_subtitle:'המצאות בהשראת הטבע',description:'חקר הטבע ופיתוח פתרונות טכנולוגיים בהשראה ביומימטית.',age_label:'ד׳–ו׳',meetings:12,hours:24,sort_order:1,status:'published'},
  {id:'course-57651',track_id:'courses',item_type:'course',parent_id:'age-courses-primary',source_kind:'program',source_id:'57651',display_title:'טכנולוגיות החלל',display_subtitle:'חדשנות טכנולוגית בהשראת החלל',description:'חשיבה טכנולוגית-יזמית דרך חקר החלל והעברה טכנולוגית.',age_label:'ד׳–ו׳',meetings:12,hours:24,sort_order:2,status:'published'},
  {id:'course-27342',track_id:'courses',item_type:'course',parent_id:'age-courses-primary',source_kind:'program',source_id:'27342',display_title:'משחקי קופסה',display_subtitle:'פיתוח ופיצוח משחקי לוח',description:'עיצוב, בנייה והצגה של משחק קופסה מקורי.',age_label:'ד׳–ו׳',meetings:12,hours:24,sort_order:3,status:'published'},
  {id:'course-67867',track_id:'courses',item_type:'course',parent_id:'age-courses-primary',source_kind:'program',source_id:'67867',display_title:'מנהיגות ירוקה',display_subtitle:'אחריות סביבתית ויזמות ירוקה',description:'מנהיגות סביבתית וחשיבה יזמית דרך מיזמים ירוקים.',age_label:'ד׳–ו׳',meetings:12,hours:24,sort_order:4,status:'published'},
  {id:'course-53828',track_id:'courses',item_type:'course',parent_id:'age-courses-middle',source_kind:'program',source_id:'53828',display_title:'ביומימיקרי',display_subtitle:'חדשנות טכנולוגית בהשראת הטבע',description:'חקר הטבע, קיימות ובינה מלאכותית ירוקה.',age_label:'ז׳–י׳',meetings:14,hours:28,sort_order:1,status:'published'},
  {id:'course-53819',track_id:'courses',item_type:'course',parent_id:'age-courses-middle',source_kind:'manual',source_id:null,display_title:'יישומי AI בשיתוף Google',display_subtitle:'מרעיון למוצר באמצעות בינה מלאכותית',description:'אוריינות AI, Vibe Coding ופיתוח מוצר דיגיטלי פעיל.',age_label:'ז׳–י׳',meetings:14,hours:28,sort_order:2,status:'published'},
  {id:'course-46091',track_id:'courses',item_type:'course',parent_id:'age-courses-middle',source_kind:'program',source_id:'46091',display_title:'רוקחים עולם',display_subtitle:'חדשנות ויזמות בעולם התרופות',description:'חשיפה לפרמצבטיקה וכימיה דרך פיתוח פתרון יזמי.',age_label:'ז׳–י׳',meetings:14,hours:28,sort_order:3,status:'published'},
  {id:'course-3604',track_id:'courses',item_type:'course',parent_id:'age-courses-middle',source_kind:'program',source_id:'3604',display_title:'פורצות דרך',display_subtitle:'יזמות טכנולוגית והעצמה אישית',description:'יזמות טכנולוגית והובלה נשית עם פיתוח מיזם מקורי.',age_label:'ז׳–י׳',meetings:14,hours:28,sort_order:4,status:'published'},
  {id:'course-premium',track_id:'courses',item_type:'course',parent_id:'age-courses-middle',source_kind:'program',source_id:'52279',display_title:'יזמות פרימיום',display_subtitle:'יזמות, חדשנות ומיומנויות העתיד',description:'חוויה יזמית מלאה מרעיון ועד מיזם.',age_label:'ז׳–י׳',meetings:14,hours:28,sort_order:5,status:'published'}
];

const FALLBACK_CLUB_NAMES=[
  'חוג מייקרים – יוצרים. חוקרים. מגלים.',
  'צעירים להייטק – טעימות מעולמות המדע והטכנולוגיה',
  'חגיגה מדעית – חדשנות וקיימות'
];

// Approved public copy only; operational details and the syllabus stay in Supabase.
const MAKERS_CLUB_COPY={
  display_title:'חוג מייקרים',
  display_subtitle:'יוצרים. חוקרים. מגלים.',
  marketing_short:'תנו לדמיון להמריא ולמדע להתעורר לחיים! חוג מייקרים מזמין את המשתתפים למסע חווייתי ומסקרן בעולמות הכימיה, הפיזיקה, הביולוגיה, הטכנולוגיה, האסטרונומיה, התעופה והחלל. בכל מפגש מגלים תופעה מדעית חדשה, חוקרים כיצד דברים פועלים ובונים תוצר אישי באמצעות ערכת חומרים ייעודית. בסיום כל מפגש לוקחים המשתתפים הביתה את היצירה שבנו במו ידיהם.',
  description_full:'חוג מייקרים הוא תוכנית העשרה שנתית המשלבת מדע, טכנולוגיה, חקר ויצירה בגישת STEM. התוכנית מבוססת על למידה חווייתית ומעשית המאפשרת למשתתפים לגלות את העולם המדעי והטכנולוגי דרך הידיים, לחבר בין דמיון למציאות ולהבין כיצד הדברים סביבנו פועלים.\n\nבכל מפגש נחשפים המשתתפים לתופעה מדעית או לעיקרון טכנולוגי באמצעות הדגמות, שאלות מעוררות סקרנות והדרכה חווייתית. כל משתתף מקבל ערכה אישית הכוללת את החומרים הנדרשים לבניית דגם, מתנסה בהרכבה ובבנייה עצמית, בודק את פעולת התוצר ומבין את העיקרון המדעי העומד מאחוריו.\n\nלאורך השנה מתנסים המשתתפים במגוון רחב של אתגרי בנייה ויצירה, מפתחים חשיבה עצמאית ויצירתית ומחזקים את הביטחון העצמי ואת תחושת המסוגלות. כל מפגש מעניק חוויית גילוי חדשה ומסתיים בתוצר אישי שהמשתתפים לוקחים הביתה בגאווה.',
  goal:'טיפוח סקרנות מדעית, חשיבה יצירתית והנדסית ויכולת פתרון בעיות באמצעות התנסות מעשית בעולמות ה-STEM, תוך פיתוח מיומנויות תכנון, בנייה, מוטוריקה עדינה ועבודה עצמאית וחיזוק הביטחון העצמי, תחושת המסוגלות וחדוות היצירה.',
  learning_process:['מגלים','חוקרים','בונים','מתנסים','מבינים'],
  skills:['אוריינות מדעית','חשיבה יצירתית','חשיבה ביקורתית','חשיבה הנדסית','חשיבה מרחבית','פתרון בעיות','מוטוריקה עדינה','תכנון ובנייה','עבודה עצמאית','עבודת צוות'],
  outcomes:[
    'ערכה אישית בכל מפגש – הכוללת את כל החומרים לבנייה וליצירה.',
    'תוצר אישי חדש בכל מפגש – דגם מדעי או טכנולוגי שנבנה באופן עצמאי ונלקח הביתה.',
    'אוסף אישי עשיר ומגוון של יצירות מדעיות וטכנולוגיות לאורך השנה.',
    'חוויית גילוי ויצירה שממשיכה גם בבית.'
  ],
  closing_line:'בכל מפגש מגלים משהו חדש, בונים במו ידינו ולוקחים הביתה את המדע!'
};

const PORTZOT_DERECH_COPY={
  display_title:'פורצות דרך',
  display_subtitle:'יזמות טכנולוגית והעצמה אישית',
  marketing_short:'לכל נערה יש את היכולת ליזום, להוביל ולחולל שינוי. תוכנית פורצות דרך מזמינה את המשתתפות לגלות את הפוטנציאל הטמון בהן באמצעות מסע המשלב העצמה אישית, מנהיגות נשית ויזמות טכנולוגית. המשתתפות הופכות רעיונות לפתרונות חדשניים ומתנסות בפיתוח מיזם טכנולוגי משלב הרעיון ועד להצגתו בפני קהל.',
  description_full:'תוכנית פורצות דרך יוצרת מרחב המאפשר למשתתפות לגלות את החוזקות שלהן, להעז, לחשוב אחרת ולהתנסות בעולמות המדע, הטכנולוגיה והיזמות. בהשראת נשים פורצות דרך מתחומי המדע והטכנולוגיה נחשפות המשתתפות לאפשרויות חדשות ומפתחות את האמונה ביכולתן להשפיע ולהוביל.\n\nבמהלך התוכנית פועלות המשתתפות בצוותי יזמות, מזהות אתגרים בסביבתן ומפתחות פתרונות טכנולוגיים בעלי ערך. הן מתנסות בתהליכי חקר, חשיבה יצירתית, תיכון הנדסי, אפיון מוצר, בניית אב-טיפוס ושימוש בכלי בינה מלאכותית להמחשת רעיונותיהן.\n\nהתהליך משלב בין התפתחות אישית לעשייה טכנולוגית ומעניק למשתתפות הזדמנות לקבל החלטות, להתמודד עם אתגרים, להביע את עמדתן ולהוביל תהליכים. בשיאו של המסע מציגות המשתתפות את המיזמים שפיתחו באירוע מסכם המבטא את יכולתן להפוך רעיון למציאות.',
  goal:'חיזוק תחושת המסוגלות והביטחון העצמי של המשתתפות, טיפוח מנהיגות נשית ופיתוח חשיבה יזמית, יצירתית והנדסית באמצעות התנסות מעשית בעולמות המדע והטכנולוגיה.',
  learning_process:['מתחברות','מזהות','מפתחות','מדייקות','משיקות'],
  skills:['מנהיגות והעצמה אישית','חשיבה ביקורתית ויצירתית','חשיבה יזמית והנדסית','אוריינות מידע ובינה מלאכותית','פתרון בעיות וקבלת החלטות','אפיון ופיתוח מוצר','עבודת צוות','מיומנויות הצגה ועמידה מול קהל'],
  outcomes:['מיזם טכנולוגי','אב-טיפוס','הדמיה דיגיטלית באמצעות AI','מיתוג המיזם','פוסטר חקר','פיץ׳ יזמי']
};

const CLUB_PUBLIC_COPY={
  'club-makers':MAKERS_CLUB_COPY,
  'club-young-hitech':{
    display_title:'צעירים להייטק',
    display_subtitle:'טעימות מעולמות המדע והטכנולוגיה',
    marketing_short:'איך חושבים כמו חוקרים, יוצרים כמו ממציאים ומפתחים רעיונות כמו יזמים? חוג צעירים להייטק מזמין את המשתתפים למסע חווייתי בעולמות המדע, הטכנולוגיה והחדשנות. באמצעות סדנאות מייקרים, פעילויות חקר, היכרות עם טכנולוגיות החלל, המצאות בהשראת הטבע והתנסות בכלי בינה מלאכותית מגלים המשתתפים עולמות חדשים, בונים תוצרים אישיים ומפתחים מיזם טכנולוגי משלהם.',
    description_full:'צעירים להייטק היא תוכנית העשרה שנתית המשלבת למידה חווייתית והתנסות מעשית בעולמות המדע, הטכנולוגיה, ההנדסה והמתמטיקה (STEM). התוכנית חושפת את המשתתפים למגוון תחומים מרתקים ובהם ביומימיקרי, טכנולוגיות החלל, הנדסה, מייקרים ובינה מלאכותית ומחברת בין סקרנות, דמיון, יצירתיות וחדשנות.\n\nבמהלך המפגשים חוקרים המשתתפים תופעות מדעיות, נחשפים להמצאות ולטכנולוגיות מתקדמות ומתנסים בסדנאות מייקרים שבהן הם בונים תוצרים אישיים ולוקחים אותם הביתה. לצד ההתנסות המעשית לומדים המשתתפים להשתמש בכלים דיגיטליים ובכלי בינה מלאכותית לצורך חקר, יצירה, פיתוח רעיונות והמחשתם.\n\nהתוכנית משלבת למידה מבוססת פרויקטים (PBL), המאפשרת למשתתפים להביא לידי ביטוי את הרעיונות, תחומי העניין והיצירתיות שלהם. במסגרת התהליך היזמי מפתחים המשתתפים רעיון למיזם טכנולוגי אישי, מתנסים בתכנון, בפיתוח ובשימוש בכלים דיגיטליים ומציגים את המיזם בפני קהל. לאורך הדרך מפתחים המשתתפים עצמאות, יוזמה, ביטחון עצמי ותחושת מסוגלות להפוך רעיונות למציאות.',
    goal:'פיתוח סקרנות מדעית, חשיבה טכנולוגית, יצירתית, ביקורתית ויזמית באמצעות חשיפה לעולמות המדע והחדשנות, התנסות מעשית ושימוש מושכל בכלים דיגיטליים ובבינה מלאכותית, תוך הקניית מיומנויות חקר, תכנון, פתרון בעיות ועבודת צוות וחיזוק הביטחון העצמי, היוזמה ותחושת המסוגלות.',
    learning_process:['מגלים','חוקרים','יוצרים','מפתחים','מציגים'],
    skills:['אוריינות מדעית','אוריינות טכנולוגית','אוריינות דיגיטלית','אוריינות בינה מלאכותית','חשיבה ביקורתית','חשיבה יצירתית','חשיבה הנדסית','חשיבה יזמית','פתרון בעיות','למידה עצמאית','עבודת צוות','הצגה בפני קהל'],
    outcomes:[
      'דגמים ותוצרים אישיים – בונים בסדנאות המייקרים ולוקחים הביתה בגאווה.',
      'יצירות דיגיטליות – מגלים את האפשרויות של הבינה המלאכותית והופכים רעיונות לתוצרים.',
      'מיזם טכנולוגי אישי – מרעיון מקורי לפיתוח ולהמחשת הפתרון.',
      'פרזנטציה – מציגים את המיזם ואת תהליך הפיתוח בפני קהל.'
    ],
    closing_line:'לחשוב כמו חוקר, ליצור כמו ממציא ולהגשים רעיונות במציאות!'
  },
  'club-science-fest':{
    display_title:'חגיגה מדעית',
    display_subtitle:'חדשנות וקיימות',
    marketing_short:'כיצד יכולים המדע, הטכנולוגיה והיצירתיות לעזור לנו לבנות עולם טוב וירוק יותר? תוכנית חגיגה מדעית מזמינה את המשתתפים למסע חווייתי בעולמות המדע, הטבע, החדשנות והקיימות. באמצעות סדנאות מייקרים, התנסויות מדעיות, חקר תופעות בטבע ושימוש בכלי בינה מלאכותית מגלים המשתתפים עולמות חדשים, בונים תוצרים אישיים ומפתחים רעיונות חדשניים להתמודדות עם אתגרים סביבתיים. התהליך מוביל לפיתוח מיזם טכנולוגי-סביבתי אישי ולהצגתו בפני קהל.',
    description_full:'חגיגה מדעית היא תוכנית העשרה שנתית המשלבת למידה חווייתית והתנסות מעשית בעולמות המדע, הטכנולוגיה, ההנדסה והמתמטיקה (STEM), בדגש על חדשנות ירוקה וקיימות. התוכנית חושפת את המשתתפים למגוון תחומים ובהם מדעי הטבע, ביומימיקרי, טכנולוגיות החלל, מייקרים ובינה מלאכותית ומחברת בין ידע מדעי, יצירתיות ואחריות סביבתית.\n\nבמהלך המפגשים חוקרים המשתתפים תופעות ומנגנונים בטבע, נחשפים לטכנולוגיות ולפתרונות סביבתיים חדשניים ומתנסים בסדנאות מייקרים שבהן הם בונים תוצרים אישיים ולוקחים אותם הביתה. לצד ההתנסות המעשית משתמשים המשתתפים בכלים דיגיטליים ובבינה מלאכותית להעמקת החקר, לפיתוח רעיונות ולהמחשת פתרונות.\n\nהתוכנית משלבת למידה מבוססת פרויקטים (PBL) ומאפשרת למשתתפים לזהות אתגרים סביבתיים, לחקור פתרונות, לגבש רעיון מקורי ולפתח מיזם טכנולוגי-סביבתי משלהם. לאורך התהליך מפתחים המשתתפים חשיבה עצמאית, יוזמה, אחריות סביבתית ותחושת מסוגלות להשפיע על העולם שסביבם. בסיום התוכנית מציגים את המיזמים בפני קהל.',
    goal:'פיתוח סקרנות מדעית, מודעות סביבתית, חשיבה יצירתית, טכנולוגית ויזמית באמצעות חקר הטבע, התנסות מעשית ושימוש בכלים טכנולוגיים מתקדמים, תוך הקניית מיומנויות חקר, תכנון, פתרון בעיות ועבודת צוות וחיזוק תחושת המסוגלות לפתח פתרונות חדשניים ולתרום לסביבה ולחברה.',
    learning_process:['מגלים','חוקרים','יוצרים','מפתחים','משפיעים'],
    skills:['אוריינות מדעית','אוריינות סביבתית','אוריינות טכנולוגית','אוריינות דיגיטלית','חשיבה ביקורתית','חשיבה יצירתית','חשיבה הנדסית','חשיבה יזמית','פתרון בעיות','שימוש בכלי בינה מלאכותית','עבודת צוות','למידה עצמאית','הצגה בפני קהל'],
    outcomes:[
      'דגמים ותוצרים אישיים – בונים בסדנאות המייקרים ולוקחים הביתה בגאווה.',
      'יצירות דיגיטליות – הופכים רעיונות לפתרונות יצירתיים באמצעות בינה מלאכותית.',
      'מיזם טכנולוגי-סביבתי אישי – מרעיון חדשני לפתרון בעל ערך לסביבה.',
      'פרזנטציה – מציגים את המיזם ואת תהליך הפיתוח בפני קהל.'
    ],
    closing_line:'חוקרים את הטבע, יוצרים באמצעות הטכנולוגיה ומפתחים רעיונות לעולם טוב וירוק יותר!'
  }
};

const FALLBACK_AGES=[
  {id:'age-courses-primary',track_id:'courses',item_type:'age_section',display_title:'בתי הספר היסודיים',display_subtitle:'כיתות א׳–ו׳',description:'קורסים וחוגי העשרה לשכבות היסודי.',age_label:'יסודי',sort_order:1,status:'published'},
  {id:'age-courses-middle',track_id:'courses',item_type:'age_section',display_title:'חטיבות הביניים ולכיתה י׳',display_subtitle:'חט״ב–י׳',description:'קורסים מתקדמים לחטיבות הביניים ולכיתה י׳.',age_label:'חטיבות הביניים ולכיתה י׳',sort_order:2,status:'published'},
  {id:'age-peak-a-c',track_id:'peak_days',item_type:'age_section',display_title:'כיתות א׳–ג׳',description:'ימי שיא לשכבות הצעירות ביסודי.',age_label:'א׳–ג׳',sort_order:1,status:'published'},
  {id:'age-peak-d-f',track_id:'peak_days',item_type:'age_section',display_title:'כיתות ד׳–ו׳',description:'ימי שיא לשכבות הבוגרות ביסודי.',age_label:'ד׳–ו׳',sort_order:2,status:'published'},
  {id:'age-peak-middle',track_id:'peak_days',item_type:'age_section',display_title:'חטיבות הביניים ולכיתה י׳',display_subtitle:'חט״ב',description:'ימי שיא לשכבות החטיבה.',age_label:'חט״ב',sort_order:3,status:'published'}
];

/* Marketing catalog images only — never reuse /pictures/courses (hub + dashboard). */
const COURSE_IMAGES={
  'course-6089':'/stem/assets/images/courses/bio1.webp',
  'course-57651':'/stem/assets/images/courses/space.webp',
  'course-27342':'/stem/assets/images/courses/game.webp',
  'course-67867':'/stem/assets/images/courses/green.webp',
  'course-53828':'/stem/assets/images/courses/bio2.webp',
  'course-53819':'/stem/assets/images/courses/ai.webp',
  'course-46091':'/stem/assets/images/courses/chem.webp',
  'course-3604':'/stem/assets/images/courses/portzot.webp',
  'course-premium':'/stem/assets/images/courses/premium.webp',
  'club-makers':'/stem/assets/images/courses/makers.webp',
  'club-young-hitech':'/stem/assets/images/courses/hitech.webp',
  'club-science-fest':'/stem/assets/images/courses/science.webp'
};

const WORKSHOP_AGE_KEYS={
  'a-c':{id:'a-c',label:AGE_A_C,title:'כיתות א׳–ג׳'},
  'd-f':{id:'d-f',label:AGE_D_F,title:'כיתות ד׳–ו׳'}
};

/* ---------- DOM helpers ---------- */
function el(tag,attrs={},...kids){
  const node=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs||{})){
    if(v==null||v===false)continue;
    if(k==='class')node.className=v;
    else if(k==='html')node.innerHTML=v;
    else if(k.startsWith('on')&&typeof v==='function')node.addEventListener(k.slice(2),v);
    else if(k==='dataset'&&v&&typeof v==='object')Object.assign(node.dataset,v);
    else node.setAttribute(k,v===true?'':String(v));
  }
  for(const kid of kids.flat()){
    if(kid==null||kid===false)continue;
    node.append(kid.nodeType?kid:document.createTextNode(String(kid)));
  }
  return node;
}
const button=(label,onClick,className='sci-btn',attrs={})=>el('button',{type:'button',class:className,onclick:onClick,...attrs},label);

function setImg(target,src,alt=''){
  if(!src){target.replaceChildren();return}
  const img=el('img',{alt,loading:'lazy',decoding:'async'});
  img.onerror=()=>{if(target.contains(img))target.replaceChildren()};
  img.src=src;
  target.replaceChildren(img);
}

async function resolveImg(path,alt=''){
  if(!path)return null;
  try{
    if(window.SCIENCE_API?.imageUrl){
      const url=await SCIENCE_API.imageUrl(path);
      if(url)return url;
    }
  }catch{}
  if(path.startsWith('/')||path.startsWith('http'))return path;
  return null;
}

function gradeChip(label){
  const l=String(label||'');
  return /^(כיתות|כיתה|חט|יסודי|בתי|חטיבות)/.test(l)?l:'כיתות '+l;
}

function sortByOrder(a,b){
  return (a.sort_order??999)-(b.sort_order??999)||String(a.id).localeCompare(String(b.id),'he');
}

/* ---------- Routing ---------- */
function parseRoute(hash){
  const raw=(hash||location.hash||'').replace(/^#\/?/,'');
  const parts=raw.split('/').filter(Boolean);
  const route={view:'home',track:null,age:null,item:null};
  for(let i=0;i<parts.length;i++){
    const p=parts[i],n=parts[i+1];
    if(p==='track'&&n){route.view='track';route.track=n;i++}
    else if(p==='age'&&n){route.view='age';route.age=n;i++}
    else if(p==='item'&&n){route.view='item';route.item=n;i++}
  }
  if(route.item)route.view='item';
  else if(route.age)route.view='age';
  else if(route.track)route.view='track';
  return route;
}

function buildHash(parts){
  const bits=[];
  if(parts.track)bits.push('track',parts.track);
  if(parts.age)bits.push('age',parts.age);
  if(parts.item)bits.push('item',parts.item);
  return bits.length?'#/'+bits.join('/'):'#/';
}

function marketingParams(){
  const params=new URLSearchParams(location.search);
  if(params.has('s'))params.delete('marketing');
  return params;
}

function navigate(parts,{replace=false}={}){
  const params=marketingParams();
  const qs=params.toString();
  const url=location.pathname+(qs?'?'+qs:'')+buildHash(parts);
  if(replace)history.replaceState(null,'',url);
  else history.pushState(null,'',url);
  render();
  window.scrollTo(0,0);
}

function shareBaseUrl(){
  const params=marketingParams();
  params.delete('preview');
  params.delete('print');
  params.delete('printScope');
  params.delete('printEdit');
  params.delete('printBridge');
  const qs=params.toString();
  return location.origin+location.pathname+(qs?'?'+qs:'');
}

/* ---------- State ---------- */
const state={
  loading:true,
  error:null,
  tracks:[],
  items:[],
  links:[],
  snapshot:new Map(),
  marketing:null,
  marketingToken:null,
  shareIds:null,
  shareAge:'',
  route:parseRoute()
};

function itemsOf(trackId,type){
  return state.items.filter(i=>i.track_id===trackId&&(!type||i.item_type===type)&&!isExcluded(i)).sort(sortByOrder);
}

function itemById(id){return state.items.find(i=>i.id===id)}


function courseImage(item){
  const metaImg=item?.meta?.image||item?.meta?.image_path;
  if(typeof metaImg==='string'&&metaImg)return metaImg;
  // Course/club cards keep their own assets — never fall back to home track covers.
  return COURSE_IMAGES[item?.id]||'/stem/assets/images/courses/bio1.webp';
}

function trackImage(track){
  const meta=TRACK_META[track?.id]||{};
  const fromPath=typeof track?.image_path==='string'?track.image_path.trim():'';
  // Priority: image_path (CMS / uploaded dedicated cover) → TRACK_META → fallback.
  if(fromPath)return fromPath;
  if(meta.image)return meta.image;
  return TRACK_META.courses.image;
}

function cleanTrackShort(title){
  const raw=String(title||'').trim();
  if(!raw)return '';
  return raw.replace(/^\s*מסלול\s*(?:[0-9]+|[א-ת])[׳']?\s*[–\-—:·]?\s*/u,'').trim()||raw;
}

function trackDisplay(track){
  const meta=TRACK_META[track.id]||{};
  const number=meta.number||track.sort_order||'';
  return {
    ...track,
    number,
    label:'מסלול '+number,
    short:cleanTrackShort(meta.short||track.title),
    blurb:meta.blurb||track.description||'',
    image:trackImage(track)
  };
}

/* ---------- Data load ---------- */
async function loadData(){
  state.loading=true;state.error=null;render();
  let data=null;
  try{data=await SCIENCE_API.publicData()}
  catch(e){console.warn('science_tech_public unavailable',e.message)}

  const tracks=(data?.tracks||[]).filter(t=>t.status==='published'&&PUBLIC_TRACK_IDS.has(t.id));
  // Keep pedagogical descriptions intact. Exclusion is by title/source only (no blanket text scrubbing).
  const items=(data?.items||[]).filter(i=>i.status==='published'&&PUBLIC_TRACK_IDS.has(i.track_id)&&!isExcluded(i));
  const links=data?.links||[];

  if(!tracks.length){
    state.tracks=FALLBACK_TRACKS.slice();
    state.items=[...FALLBACK_AGES,...FALLBACK_COURSES,...FALLBACK_CAMPS];
  }else{
    const merged=tracks.slice();
    const seen=new Set(merged.map(t=>t.id));
    for(const fb of FALLBACK_TRACKS){
      if(!seen.has(fb.id)){merged.push(fb);seen.add(fb.id)}
    }
    state.tracks=merged.sort(sortByOrder).map(t=>{
      const meta=TRACK_META[t.id];
      if(!meta?.image)return t;
      const path=typeof t.image_path==='string'?t.image_path.trim():'';
      // Keep CMS image_path when it already points at a dedicated track asset; otherwise use TRACK_META.
      if(isDedicatedTrackImage(path))return t;
      return {...t,image_path:meta.image};
    });
    let nextItems=items.length?items:[...FALLBACK_AGES,...FALLBACK_COURSES.filter(c=>!isExcluded(c))];
    if(!nextItems.some(i=>i.track_id==='camps'))nextItems=[...nextItems,...FALLBACK_CAMPS];
    state.items=nextItems;
  }
  if(state.shareIds){
    const chosen=items.filter(i=>isPublishedActivity(i)&&state.shareIds.has(i.id));
    const parents=new Set(chosen.map(i=>i.parent_id));
    const chosenIds=new Set(chosen.map(i=>i.id));
    const dependencies=new Set(links.filter(l=>chosenIds.has(l.item_id)&&l.linked_kind==='item'&&l.link_role==='station').map(l=>l.linked_id));
    state.items=[...chosen,...items.filter(i=>(i.item_type==='age_section'&&parents.has(i.id))||
      (i.item_type==='escape_room'&&dependencies.has(i.id)))];
    const presentTracks=new Set(chosen.map(i=>i.track_id));
    if((data?.workshops_snapshot||[]).some(w=>state.shareIds.has(w.id)&&
        w.ages?.some(age=>Object.values(WORKSHOP_AGE_KEYS).some(a=>a.label===age)&&(!state.shareAge||age===state.shareAge)))){
      presentTracks.add('workshops');
    }
    state.tracks=state.tracks.filter(t=>presentTracks.has(t.id));
    if(!state.tracks.length&&!state.error)state.error='אין פעילויות זמינות בקישור זה.';
  }
  state.items=state.items.map(item=>{
    const approvedCopy=item.id==='course-3604'?PORTZOT_DERECH_COPY:
      Object.hasOwn(CLUB_PUBLIC_COPY,item.id)&&CLUB_PUBLIC_COPY[item.id];
    if(!approvedCopy)return item;
    const {display_title,display_subtitle,...copy}=approvedCopy;
    return {
      ...item,display_title,display_subtitle,description:copy.marketing_short,
      meta:{...item.meta,...copy,subtitle:display_subtitle}
    };
  });
  state.links=links;
  state.snapshot=new Map((data?.workshops_snapshot||[]).map(w=>[w.id,w]));

  const token=state.marketingToken;
  if(token&&/^[0-9a-f-]{36}$/i.test(token)){
    try{state.marketing=await SCIENCE_API.marketingContact(token)}catch{state.marketing=null}
  }

  state.loading=false;
  render();
}

async function resolveShortShareIfNeeded(){
  const params=new URLSearchParams(location.search);
  const code=params.get('s');
  if(!code)return;
  try{
    if(!/^[a-f0-9]{16}$/.test(code))throw Error('Invalid');
    const record=await SCIENCE_API.resolveShortShare(code);
    if(!record||record.catalog!=='science')throw Error('Invalid catalog');
    if(record.ids!=null&&(!Array.isArray(record.ids)||record.ids.some(id=>typeof id!=='string')))throw Error('Invalid selection');
    state.shareIds=record.ids==null?null:new Set(record.ids);
    state.shareAge=Object.values(WORKSHOP_AGE_KEYS).some(a=>a.label===record.age)?record.age:'';
    state.marketingToken=record.marketing||null;
    const hash=record.path||record.hash||'';
    if(hash){
      history.replaceState(null,'',location.pathname+location.search+'#/'+String(hash).replace(/^#?\/?/,''));
    }
    if(record.track||record.item){
      navigate({track:record.track,age:record.age,item:record.item},{replace:true});
    }
  }catch{
    state.error='קישור הקטלוג אינו תקף או אינו זמין.';
    state.loading=false;
  }
}

/* ---------- Views ---------- */
let root,main,printRoot,dialog;

function shell(){
  root=document.getElementById('scienceRoot');
  root.className='sci-app';
  root.replaceChildren();
  const brand=el('a',{class:'sci-brand',href:buildHash({}),onclick:e=>{e.preventDefault();navigate({})}},
    el('img',{src:'/pictures/logo.png',alt:''}),
    el('strong',{},'תעשיידע')
  );
  const actions=el('div',{class:'sci-header-actions',id:'sciHeaderActions'});
  const header=el('header',{class:'sci-header'},el('div',{class:'sci-wrap sci-header-inner'},brand,actions));
  main=el('main',{class:'sci-main'},el('div',{class:'sci-wrap',id:'sciMainWrap'}));
  const footer=el('footer',{class:'sci-footer'},
    el('div',{class:'sci-wrap sci-footer-inner',id:'sciFooterInner'})
  );
  printRoot=el('div',{id:'printRoot','aria-hidden':'true'});
  dialog=el('dialog',{class:'sci-dialog',id:'sciDialog'});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  root.append(header,main,footer,printRoot,dialog);
}

function updateFooterMarketing(){
  const box=document.getElementById('sciFooterInner');
  if(!box)return;
  const p=state.marketing;
  if(p?.name){
    const contact=el('span',{class:'sci-footer-marketing'},
      el('strong',{class:'sci-marketing-name'},'לפרטים נוספים: '+p.name),
      el('span',{class:'sci-marketing-links',dir:'ltr'},
        p.phone?el('a',{href:'tel:'+String(p.phone).replace(/[^+0-9]/g,''),dir:'ltr'},p.phone):null,
        p.phone&&p.email?el('span',{class:'sci-marketing-separator','aria-hidden':'true'},' | '):null,
        p.email?el('a',{href:'mailto:'+p.email,dir:'ltr'},p.email):null
      )
    );
    box.replaceChildren(contact);
  }else{
    // No empty contact region when a marketer was not selected for this catalog.
    box.replaceChildren();
  }
}

function headerActions(extra=[]){
  const box=document.getElementById('sciHeaderActions');
  if(!box)return;
  box.replaceChildren(...extra);
  updateFooterMarketing();
}

function crumbs(parts){
  const nodes=[el('a',{href:'#/',onclick:e=>{e.preventDefault();navigate({})}},'ראשי')];
  if(parts.track){
    nodes.push(el('span',{class:'sep'},'›'));
    const t=state.tracks.find(x=>x.id===parts.track);
    const d=t?trackDisplay(t):null;
    const label=d?d.label+' · '+d.short:(TRACK_META[parts.track]?.short||parts.track);
    nodes.push(el('a',{href:buildHash({track:parts.track}),onclick:e=>{e.preventDefault();navigate({track:parts.track})}},label));
  }
  if(parts.age){
    nodes.push(el('span',{class:'sep'},'›'));
    let ageLabel=parts.age;
    if(parts.track==='workshops'&&WORKSHOP_AGE_KEYS[parts.age])ageLabel=WORKSHOP_AGE_KEYS[parts.age].title;
    else ageLabel=itemById(parts.age)?.display_title||parts.age;
    nodes.push(el('a',{href:buildHash({track:parts.track,age:parts.age}),onclick:e=>{e.preventDefault();navigate({track:parts.track,age:parts.age})}},ageLabel));
  }
  if(parts.item){
    nodes.push(el('span',{class:'sep'},'›'));
    const item=itemById(parts.item);
    nodes.push(el('span',{},item?.display_title||parts.item));
  }
  return el('nav',{class:'sci-crumbs','aria-label':'ניווט'},...nodes);
}

function navRow(parts){
  const backParts={};
  if(parts.item){backParts.track=parts.track;if(parts.age)backParts.age=parts.age}
  else if(parts.age){backParts.track=parts.track}
  const back=button('חזרה',()=>navigate(backParts),'sci-btn sci-btn-back');
  const home=button('לעמוד הראשי',()=>navigate({}),'sci-btn sci-btn-ghost');
  headerActions([back,home]);
  return el('div',{class:'sci-nav-row'},crumbs(parts));
}

function setHomeMode(on){
  if(root)root.classList.toggle('sci-is-home',!!on);
  document.body.classList.toggle('sci-is-home',!!on);
}

const CATALOG_SUBTITLE='מובילים דור אחד קדימה בסקרנות, בחדשנות וביזמות טכנולוגית';

const HOME_CORE_AREAS=[
  ['חקר מדעי','M6 21h14M9 21v-4a4 4 0 0 1 4-4h2M8 4l5 5M10 2l5 5-3 3-5-5zM14 9l2 2M16 11a5 5 0 0 1-5 7H7M4 18h5'],
  ['תיכון הנדסי','M12 3v4M9 7h6M12 7l-7 14M12 7l7 14M7 16h10M5 21l-2 1M19 21l2 1'],
  ['אוריינות טכנולוגית','M8 3v3M12 3v3M16 3v3M8 18v3M12 18v3M16 18v3M3 8h3M3 12h3M3 16h3M18 8h3M18 12h3M18 16h3M6 6h12v12H6zM9 9h6v6H9z'],
  ['פתרון בעיות','M9 18h6M10 22h4M8 15a6 6 0 1 1 8 0l-1 3H9zM12 2v1M3 5l2 2M21 5l-2 2M2 11h2M20 11h2'],
  ['למידה התנסותית','M9 3h6M10 3v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-10V3M7 15h10M10 18h.01M14 17h.01']
];

function homeCoreIcon(path){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
  const shape=document.createElementNS(ns,'path');
  shape.setAttribute('d',path);svg.append(shape);
  return svg;
}

function renderHomeIntro(){
  return el('div',{class:'sci-home-intro'},
    el('div',{class:'sci-home-copy'},
      el('p',{},'תוכניות המדע והטכנולוגיה של תעשיידע מחברות בין ',el('strong',{},'ידע מדעי, תיכון הנדסי והתפתחויות טכנולוגיות'),' לבין אתגרים מהעולם האמיתי.'),
      el('p',{},'התוכניות נשענות על עולמות ידע מדעיים וטכנולוגיים מבוססי מחקר ומשלבות ',el('strong',{},'למידה בין-תחומית בגישת STEM, חקר מדעי, פתרון בעיות, התנסות מעשית ופיתוח תוצרים.')),
      el('p',{},'באמצעות חיבור בין עולמות החינוך, המדע והתעשייה אנו מטפחים ',el('strong',{},'אוריינות מדעית וטכנולוגית'),', חשיבה ביקורתית, יצירתיות ויכולת להתמודד עם אתגרי העתיד.')
    ),
    el('ul',{class:'sci-home-core','aria-label':'תחומי הליבה'},...HOME_CORE_AREAS.map(([label,path])=>el('li',{},homeCoreIcon(path),el('span',{},label))))
  );
}

function renderHome(){
  setHomeMode(true);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const intro=renderHomeIntro();
  const hero=el('section',{class:'sci-hero','aria-labelledby':'sci-title'},
    el('h1',{id:'sci-title'},'תעשיידע – מדע וטכנולוגיה'),
    el('p',{class:'subtitle'},CATALOG_SUBTITLE),
    el('p',{class:'sci-home-mobile-lead'},'תוכניות חינוכיות וחוויות למידה בתחומי המדע והטכנולוגיה.')
  );
  const grid=el('div',{class:'sci-track-grid','aria-label':'מסלולים'});
  for(const track of state.tracks){
    const d=trackDisplay(track);
    const media=el('div',{class:'sci-track-media'});
    setImg(media,d.image,d.short);
    const card=el('a',{
      class:'sci-track-card',
      href:buildHash({track:track.id}),
      dataset:{track:track.id},
      onclick:e=>{e.preventDefault();navigate({track:track.id})}
    },
      media,
      el('div',{class:'sci-track-body'},
        el('div',{class:'sci-track-heading'},
          el('span',{class:'sci-track-num'},d.label),
          el('h2',{},d.short)
        ),
        el('p',{},d.blurb),
        el('span',{class:'sci-track-cta','aria-hidden':'true'},'למידע נוסף',el('span',{class:'sci-track-chevron'},'‹'))
      )
    );
    grid.append(card);
  }
  const tracks=el('section',{class:'sci-home-tracks','aria-labelledby':'sci-home-tracks-title'},
    el('h2',{id:'sci-home-tracks-title',class:'sci-home-tracks-title'},
      el('span',{class:'sci-home-desktop-label'},'מסלולי הפעילות שלנו'),
      el('span',{class:'sci-home-mobile-label'},'בחרו את מסלול הפעילות המתאים לכם')),
    grid);
  const more=el('details',{class:'sci-home-mobile-more'},
    el('summary',{},'על תוכניות המדע והטכנולוגיה שלנו'));
  const mobile=window.matchMedia('(max-width:900px)');
  const syncIntro=()=>{
    if(mobile.matches){more.append(intro);wrap.replaceChildren(hero,tracks,more);}
    else{hero.append(intro);wrap.replaceChildren(hero,tracks);}
  };
  syncIntro();
  if(window.sciHomeLayoutCleanup)window.sciHomeLayoutCleanup();
  const onResize=()=>{
    if(!wrap.contains(hero)||!document.querySelector('.sci-is-home .sci-hero')){
      mobile.removeEventListener('change',onResize);return;
    }
    syncIntro();
  };
  mobile.addEventListener('change',onResize);
  window.sciHomeLayoutCleanup=()=>mobile.removeEventListener('change',onResize);
}

function renderTrack(trackId){
  setHomeMode(false);
  const track=state.tracks.find(t=>t.id===trackId);
  if(!track){navigate({},{replace:true});return}
  if(trackId==='workshops'){renderWorkshops();return}
  const d=trackDisplay(track);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const head=pageHead(d.short,d.blurb);

  if(trackId==='peak_days'){renderPeakDays(null);return}
  if(trackId==='camps'){renderCamps();return}

}

function programFacts(item){
  const grades=item.meta?.grades||item.program?.target_grades||item.age_label;
  return [
    grades?gradeChip(grades):null,
    item.meetings?item.meetings+' מפגשים':null,
    item.hours?item.hours+' שעות':null
  ].filter(Boolean);
}

function programTheme(item){
  const title=item.display_title||'';
  if(/חלל|כוכב|אסטרו/.test(title))return 'orbit';
  if(/ביומימ|ירוק|מדעי|חיים|טבע/.test(title))return 'nature';
  if(/מייק|משחק|רוקח|תנועה|אור|הנדס/.test(title))return 'making';
  if(/פורצות|יזמות/.test(title))return 'enterprise';
  return 'digital';
}

function itemCard(item,ctx){
  const isProgram=item.item_type==='course'||item.item_type==='club';
  const media=el('div',{class:'sci-item-media'});
  const img=isProgram
    ?courseImage(item)
    :item.item_type==='camp'
      ?campImage(item)
      :(TRACK_META[item.track_id]?.image||TRACK_META.courses.image);
  setImg(media,img,item.display_title||'');
  const route={track:ctx.track,age:ctx.age||item.parent_id||undefined,item:item.id};
  const href=buildHash(route);
  const go=e=>{e.preventDefault();navigate(route)};
  const facts=isProgram?programFacts(item):[];
  if(ctx.cta)facts.push(ctx.cta);
  return el('a',{
    class:'sci-item-card sci-course-card'+(isProgram?' sci-program-card':''),
    dataset:{theme:isProgram?programTheme(item):item.id},href,onclick:go
  },
    media,
    el('div',{class:'sci-item-body'},
      el('h3',{},item.display_title),
      el('p',{class:'sci-course-sub'},item.display_subtitle||''),
      el('div',{class:'sci-course-facts'},...facts.map(f=>el('span',{},f)))
    )
  );
}

/* ---------- Shared page head and age selector (all tracks) ---------- */
function pageHead(title,sub){
  return el('div',{class:'sci-section-title sci-courses-head'},
    el('div',{},el('h2',{},title),sub?el('p',{},sub):null)
  );
}

function ageTabs(trackId,list,activeId){
  return el('div',{class:'sci-tabs',role:'tablist','aria-label':'שכבות גיל'},
    ...list.map(a=>{
      const on=a.id===activeId;
      return el('a',{
        class:'sci-tab'+(on?' is-active':''),
        role:'tab',
        'aria-selected':on?'true':'false',
        href:buildHash({track:trackId,age:a.id}),
        onclick:e=>{e.preventDefault();if(!on)navigate({track:trackId,age:a.id},{replace:true})}
      },trackId==='courses'?(a.id==='age-courses-primary'?'יסודי':a.id==='age-courses-middle'?'חטיבות':a.display_title):a.display_title);
    })
  );
}

/* ---------- Peak days: direct view, 3 age groups, 4 stations per day ---------- */
const PEAK_TITLE=TRACK_META.peak_days.short;
const PEAK_SUB=TRACK_META.peak_days.blurb;
const PEAK_FALLBACK_ICON='/stem/assets/images/track-peak-days.webp';

function peakGroups(){
  return itemsOf('peak_days','age_section').filter(a=>a.meta?.peak_group);
}

function peakDaysOf(groupId){
  return state.items.filter(i=>i.item_type==='peak_day'&&i.parent_id===groupId&&!isExcluded(i)).sort(sortByOrder);
}

function isPeakDay(item){
  return !!item&&item.item_type==='peak_day'&&peakGroups().some(g=>g.id===item.parent_id);
}

/** Stations come from item_links (role "station"); a station that is no longer published is simply not listed. */
function peakStations(day){
  return state.links
    .filter(l=>l.item_id===day.id&&l.link_role==='station')
    .sort((a,b)=>(a.sort_order??999)-(b.sort_order??999))
    .map(l=>{
      if(l.linked_kind==='workshop'){
        const w=state.snapshot.get(l.linked_id);
        return w?{kind:'workshop',id:w.id,workshop:w,note:l.sequence_note||''}:null;
      }
      if(l.linked_kind==='item'){
        const it=itemById(l.linked_id);
        return it&&it.item_type==='escape_room'&&!isExcluded(it)?{kind:'escape',id:it.id,item:it}:null;
      }
      return null;
    })
    .filter(Boolean);
}

function peakFacts(day){
  const n=peakStations(day).length;
  const hours=Number(day.hours)||0;
  return [n?n+' סדנאות':null,hours?hours+' שעות פעילות':null].filter(Boolean);
}

function peakIcon(day){
  const src=day.meta?.image||day.meta?.image_path;
  return typeof src==='string'&&src?src:PEAK_FALLBACK_ICON;
}

function peakDayCard(day,groupId){
  const media=el('div',{class:'sci-item-media'});
  setImg(media,peakIcon(day),day.display_title);
  const route={track:'peak_days',age:groupId,item:day.id};
  return el('a',{
    class:'sci-item-card sci-course-card sci-peak-card',
    href:buildHash(route),
    onclick:e=>{e.preventDefault();navigate(route)}
  },
    media,
    el('div',{class:'sci-item-body'},
      el('h3',{},day.display_title),
      el('p',{class:'sci-course-sub'},day.display_subtitle||''),
      el('div',{class:'sci-course-facts'},...peakFacts(day).map(f=>el('span',{},f)))
    )
  );
}

function renderPeakDays(requestedAge){
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const head=pageHead(PEAK_TITLE,PEAK_SUB);
  const nav=navRow({track:'peak_days'});
  const groups=peakGroups();
  if(!groups.length){
    wrap.replaceChildren(nav,head,el('p',{class:'sci-empty'},'ימי השיא יוצגו כאן לאחר פרסום.'));
    return;
  }
  if(requestedAge&&!groups.some(g=>g.id===requestedAge)){navigate({track:'peak_days'},{replace:true});return}
  const active=groups.find(g=>g.id===requestedAge)||groups[0];
  const days=peakDaysOf(active.id);
  const grid=el('div',{class:'sci-item-grid sci-grid-compact sci-grid-3'});
  for(const day of days)grid.append(peakDayCard(day,active.id));
  wrap.replaceChildren(
    nav,head,ageTabs('peak_days',groups,active.id),
    el('div',{class:'sci-tab-panel',role:'tabpanel'},
      days.length?grid:el('p',{class:'sci-empty'},'אין ימי שיא מפורסמים לשכבה זו כרגע.')
    )
  );
}

function destroyPeakView(){
  const view=state.peakView;
  state.peakView=null;
  if(!view)return;
  try{view.ui?.destroy()}catch{}
  view.host?.remove();
  document.body.classList.remove('no-scroll');
}

function stationImage(station){
  if(station.kind==='escape')return station.item.meta?.image||'/stem/assets/images/nature.webp';
  return station.workshop.cover||null;
}

function ageSpan(ages){
  const list=Array.isArray(ages)?ages:[];
  if(list.includes(AGE_A_C)&&list.includes(AGE_D_F))return 'כיתות '+AGE_BOTH;
  return list.length?gradeChip(list[0]):'';
}

function stationCard(station,view,opts={}){
  const media=el('div',{class:'sci-item-media sci-station-media'});
  const isEscape=station.kind==='escape';
  const title=isEscape?'חדר בריחה – '+station.item.display_title:station.workshop.title;
  const sub=isEscape?(station.item.description||''):(station.workshop.summary||'');
  const src=stationImage(station);
  if(src){
    resolveImg(src).then(url=>{if(url&&media.isConnected)setImg(media,url,title)});
  }
  return el('a',{
    class:'sci-item-card sci-course-card sci-station-card',
    href:'#',
    role:'button',
    dataset:{station:station.id},
    onclick:e=>{e.preventDefault();openStation(station,view)}
  },
    media,
    el('div',{class:'sci-item-body'},
      el('h3',{},title),
      el('p',{class:'sci-course-sub sci-clamp'},sub),
      el('div',{class:'sci-course-facts'},
        ...(opts.camp&&!isEscape?[station.note,ageSpan(station.workshop.ages)].filter(Boolean).map(t=>el('span',{},t)):[]),
        el('span',{},isEscape?'לפרטי הפעילות':'לפרטי הסדנה')
      )
    )
  );
}

function openInfoDialog(node){
  const close=button('×',()=>dialog.close(),'sci-btn sci-btn-ghost sci-dialog-close',{'aria-label':'סגירה'});
  dialog.replaceChildren(el('div',{class:'sci-dialog-body'},el('div',{class:'sci-dialog-head'},close),node));
  if(!dialog.open)dialog.showModal();
}

/** Workshop details reuse the original catalog's detail dialog (same content as /workshops/), mounted without its card grid. */
function ensureStationUi(view){
  if(view.ready)return view.ready;
  view.ready=(async()=>{
    const lib=await loadOriginalCatalog();
    if(state.peakView!==view)return null;
    const shadow=view.host.attachShadow({mode:'open'});
    shadow.append(el('style',{},lib.css));
    const root=el('div',{class:'ws-embed ws-dialog-only'});
    shadow.append(root);
    view.ui=window.STEM_UI.mount(root,lib.data,{mode:'public',catalog:'stem',age:view.variantAge||'',ids:view.workshopIds,hideDetailPrice:!!view.hideDetailPrice});
    return view.ui;
  })();
  view.ready.catch(()=>{view.ready=null});
  return view.ready;
}

async function openStation(station,view){
  if(station.kind==='escape'){
    openInfoDialog(renderGenericDetail(station.item));
    return;
  }
  try{
    const ui=await ensureStationUi(view);
    if(ui&&state.peakView===view)ui.open(station.id);
  }catch(e){
    console.warn('workshop details unavailable',e.message);
    openInfoDialog(el('p',{class:'sci-error'},'לא ניתן לטעון את פרטי הסדנה כרגע. נסו לרענן את העמוד.'));
  }
}

function renderPeakItem(itemId){
  if(isPeakDay(itemById(itemId)))renderPeakDay(itemId);
  else navigate({track:'peak_days'},{replace:true});
}

function renderPeakDay(itemId){
  destroyPeakView();
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const day=itemById(itemId);
  if(!isPeakDay(day)){navigate({track:'peak_days'},{replace:true});return}
  const group=itemById(day.parent_id);
  const stations=peakStations(day);
  const host=el('div',{class:'sci-ws-host sci-ws-dialog-only'});
  const view={host,ready:null,ui:null,variantAge:group.meta?.variant_age||'',hideDetailPrice:true,workshopIds:stations.filter(s=>s.kind==='workshop').map(s=>s.id)};
  state.peakView=view;

  const icon=el('div',{class:'sci-peak-hero-icon'});
  setImg(icon,peakIcon(day),day.display_title);
  const theme=programTheme(day);
  const head=el('div',{class:'sci-section-title sci-courses-head sci-peak-head',dataset:{theme}},
    icon,
    el('div',{},
      el('h2',{},day.display_title),
      day.display_subtitle?el('p',{},day.display_subtitle):null,
      el('div',{class:'sci-meta'},
        el('span',{class:'sci-chip'},gradeChip(group.age_label||group.display_title)),
        ...peakFacts(day).map(f=>el('span',{class:'sci-chip green'},f))
      )
    )
  );
  const grid=el('div',{class:'sci-item-grid sci-grid-compact sci-peak-stations',dataset:{theme}});
  for(const st of stations)grid.append(stationCard(st,view));
  wrap.replaceChildren(
    navRow({track:'peak_days',age:group.id,item:day.id}),
    ageTabs('peak_days',peakGroups(),group.id),
    head,
    stations.length?grid:el('p',{class:'sci-empty'},'סדנאות היום יוצגו כאן לאחר פרסום.'),
    catalogPriceLabel(day),
    host
  );
}

/* ---------- Camps: two cards, no intermediate step ---------- */
const CAMPS_TITLE=TRACK_META.camps.short;
const CAMPS_SUB=TRACK_META.camps.blurb;

const CAMP_IMAGES={'camp-techno-kef':'/stem/assets/images/camp-techno-kef.png','camp-space':'/stem/assets/images/camp-space.png'};

function campImage(item){
  const src=item?.meta?.image||item?.meta?.image_path;
  if(typeof src==='string'&&src)return src;
  return CAMP_IMAGES[item?.id]||TRACK_META.camps.image;
}

function renderCamps(){
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const camps=itemsOf('camps','camp');
  const grid=el('div',{class:'sci-item-grid sci-grid-compact sci-grid-2'});
  for(const camp of camps)grid.append(itemCard(camp,{track:'camps',cta:'לפרטי הקייטנה'}));
  wrap.replaceChildren(
    navRow({track:'camps'}),
    pageHead(CAMPS_TITLE,CAMPS_SUB),
    camps.length?grid:el('p',{class:'sci-empty'},'קייטנות המסלול יוצגו כאן לאחר פרסום.')
  );
}

function renderCampItem(itemId){
  destroyPeakView();
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const camp=itemById(itemId);
  if(!camp||camp.track_id!=='camps'||camp.item_type!=='camp'){navigate({track:'camps'},{replace:true});return}
  const meta=camp.meta||{};
  const topics=Array.isArray(meta.topics)?meta.topics:[];
  const stations=peakStations(camp).filter(s=>s.kind==='workshop');
  const host=el('div',{class:'sci-ws-host sci-ws-dialog-only'});
  const view={host,ready:null,ui:null,variantAge:'',hideDetailPrice:true,workshopIds:stations.map(s=>s.id)};
  state.peakView=view;

  if(camp.id==='camp-space'||camp.id==='camp-techno-kef'){
    wrap.replaceChildren(
      navRow({track:'camps',item:camp.id}),
      SCIENCE_CAMP_NEWSLETTER.render({camp,stations,view,el,setImg,stationCard,ageSpan,campImage}),
      host
    );
    return;
  }

  const media=el('div',{class:'sci-detail-media sci-detail-media-contain sci-camp-media'});
  setImg(media,campImage(camp),camp.display_title);
  const infoTile=(label,value)=>value?el('div',{class:'sci-camp-fact'},el('span',{},label),el('strong',{},value)):null;
  const days=SCIENCE_CAMP_NEWSLETTER.makeProgram(el,camp);
  const ws=stations.length?el('div',{class:'sci-item-grid sci-grid-compact'},...stations.map(st=>stationCard(st,view,{camp:true}))):null;

  wrap.replaceChildren(
    navRow({track:'camps',item:camp.id}),
    el('article',{class:'sci-detail sci-camp-detail'},
      media,
      el('div',{class:'sci-detail-top'},
        el('h2',{},camp.display_title),
        camp.display_subtitle?el('p',{class:'lead'},camp.display_subtitle):null
      ),
      el('div',{class:'sci-blocks'},
        block('תיאור הקייטנה',textOrList(camp.description)),
        (meta.audience||meta.format)?block('קהל היעד ומתכונת הפעילות',el('div',{class:'sci-camp-facts'},infoTile('קהל יעד',meta.audience),infoTile('מתכונת מוצעת',meta.format))):null,
        topics.length?block('תחומי התוכן',el('div',{class:'sci-camp-topics'},...topics.map(t=>el('span',{class:'sci-chip'},t)))):null,
        days?block('תוכנית פעילות לדוגמה',days):null,
        ws?block('סדנאות מייקרים מתוך המאגר',el('div',{},
          el('p',{class:'sci-camp-note'},'הסדנאות מוצגות מתוך מאגר הסדנאות המרכזי, בהתאמה לשכבות הגיל. פעילויות ההעשרה והמשחקים בתוכנית הם תוכן משלים.'),ws)):null
      )
    ),
    host
  );
}

/* ---------- Original workshops catalog (/workshops/) mounted as-is ---------- */
const WS_BASE='/workshops/';
const WS_STEM_CSS='/stem/assets/science-workshops.css?v=10';
let wsLibPromise=null;

function loadScriptOnce(src){
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src=src;tag.async=false;
    tag.onload=resolve;
    tag.onerror=()=>reject(new Error('failed to load '+src));
    document.head.append(tag);
  });
}

/** Resolves asset URLs from the original catalog page itself, so STEM always uses the same versions as /workshops/. */
async function originalAssetUrls(){
  const fallback={css:WS_BASE+'assets/catalog.css',api:WS_BASE+'assets/api.js',catalog:WS_BASE+'assets/catalog.js?v=37'};
  try{
    const res=await fetch(WS_BASE,{cache:'no-cache'});
    if(!res.ok)return fallback;
    const doc=new DOMParser().parseFromString(await res.text(),'text/html');
    const pick=(sel,attr)=>{
      const v=doc.querySelector(sel)?.getAttribute(attr);
      return v?new URL(v,location.origin+WS_BASE).pathname+new URL(v,location.origin+WS_BASE).search:null;
    };
    return {
      css:pick('link[rel="stylesheet"][href*="catalog.css"]','href')||fallback.css,
      api:pick('script[src*="/api.js"],script[src^="./assets/api.js"]','src')||fallback.api,
      catalog:pick('script[src*="catalog.js"]','src')||fallback.catalog
    };
  }catch{return fallback}
}

function loadOriginalCatalog(){
  if(wsLibPromise)return wsLibPromise;
  wsLibPromise=(async()=>{
    const urls=await originalAssetUrls();
    const [catalogCss,stemCss]=await Promise.all([
      fetch(urls.css).then(r=>{if(!r.ok)throw new Error('catalog.css');return r.text()}),
      fetch(WS_STEM_CSS).then(r=>r.ok?r.text():'')
    ]);
    if(!window.STEM_API)await loadScriptOnce(urls.api);
    if(!window.STEM_UI)await loadScriptOnce(urls.catalog);
    const data=await window.STEM_API.publicData();
    // @font-face rules are not applied from inside a shadow root, so the original @import font is linked on the document.
    for(const m of catalogCss.matchAll(/@import\s+url\(['"]?([^'")]+)['"]?\)/g)){
      if(document.querySelector('link[href="'+m[1]+'"]'))continue;
      const link=document.createElement('link');
      link.rel='stylesheet';link.href=m[1];
      document.head.append(link);
    }
    // The original stylesheet targets :root/body; inside a shadow root those map to :host.
    const css=catalogCss.replace(/@import[^;]+;/g,'').replace(/(^|[},\s]):root\b/g,'$1:host')+'\n'+stemCss;
    return {css,data};
  })();
  wsLibPromise.catch(()=>{wsLibPromise=null});
  return wsLibPromise;
}

function originalWorkshops(lib){
  return (lib.data.workshops||[])
    .filter(w=>(w.catalogs||[]).includes('stem')&&(w.variants||[]).length);
}

function sharedWorkshops(lib){
  return originalWorkshops(lib).filter(w=>!state.shareIds||state.shareIds.has(w.id));
}

function originalWorkshopsForAge(lib,ageLabel){
  return sharedWorkshops(lib).filter(w=>w.variants.some(v=>v.age_group===ageLabel));
}

function destroyWorkshopsView(){
  const view=state.wsView;
  state.wsView=null;
  if(!view)return;
  view.observer?.disconnect();
  try{view.ui?.destroy()}catch{}
  document.body.classList.remove('no-scroll');
}

function workshopDetailDialog(view){
  return view.root.querySelector('dialog.workshop-detail');
}

function syncWorkshopModal(view,itemId){
  const dialog=workshopDetailDialog(view);
  if(!dialog)return;
  if(!itemId){
    if(dialog.open)dialog.close();
    return;
  }
  if(view.openId!==itemId||!dialog.open){
    view.openId=itemId;
    view.ui.open(itemId);
    if(!dialog.open){
      view.openId=null;
      navigate({track:'workshops',age:view.age},{replace:true});
    }
  }
}

function workshopAges(){
  const available=Object.values(WORKSHOP_AGE_KEYS);
  if(!state.shareIds)return available;
  const ages=new Set([...state.shareIds].flatMap(id=>state.snapshot.get(id)?.ages||[]));
  return available.filter(a=>ages.has(a.label)&&(!state.shareAge||state.shareAge===a.label));
}

async function renderWorkshops(ageKey,itemId){
  setHomeMode(false);
  const ages=workshopAges();
  if(!state.shareIds&&ageKey&&!WORKSHOP_AGE_KEYS[ageKey]){navigate({track:'workshops'},{replace:true});return}
  const conf=ages.find(a=>a.id===ageKey)||ages[0];
  if(!conf){navigate({},{replace:true});return}
  ageKey=conf.id;

  const existing=state.wsView;
  if(existing&&existing.age===ageKey&&existing.host.isConnected){
    syncWorkshopModal(existing,itemId||null);
    return;
  }

  const wrap=document.getElementById('sciMainWrap');
  const head=pageHead(TRACK_META.workshops.short,TRACK_META.workshops.blurb);
  const tabs=ageTabs('workshops',ages.map(a=>({id:a.id,display_title:a.title})),ageKey);
  const meta=el('p',{class:'sci-workshops-meta',role:'status','aria-live':'polite'},'משך כל סדנה 45 דקות');
  const host=el('div',{class:'sci-ws-host'});
  const status=el('p',{class:'sci-loading'},'טוען את הסדנאות…');
  const panel=el('div',{class:'sci-tab-panel',role:'tabpanel','aria-label':conf.title},meta,status,host);
  wrap.replaceChildren(navRow({track:'workshops'}),head,tabs,panel);

  let lib;
  try{lib=await loadOriginalCatalog()}
  catch(e){
    console.warn('original catalog unavailable',e.message);
    status.className='sci-error';
    status.textContent='לא ניתן לטעון את קטלוג הסדנאות כרגע. נסו לרענן את העמוד.';
    return;
  }
  if(!host.isConnected)return;
  status.remove();
  meta.textContent=originalWorkshopsForAge(lib,conf.label).length+' סדנאות · משך כל סדנה 45 דקות';

  const shadow=host.attachShadow({mode:'open'});
  shadow.append(el('style',{},lib.css));
  const root=el('div',{class:'ws-embed'});
  shadow.append(root);

  const ui=window.STEM_UI.mount(root,lib.data,{mode:'public',catalog:'stem',age:conf.label,ids:state.shareIds?[...state.shareIds]:null,lockedAge:!!state.shareAge});
  const view={age:ageKey,host,root,ui,openId:null,pushed:false,pendingId:null};
  state.wsView=view;

  root.addEventListener('click',e=>{
    const card=e.target.closest?.('.workshop-card');
    if(card)view.pendingId=card.dataset.id||null;
  },true);

  const dialog=workshopDetailDialog(view);
  const hashFor=id=>buildHash({track:'workshops',age:ageKey,item:id});
  view.observer=new MutationObserver(()=>{
    if(!dialog.open||!view.pendingId||view.openId===view.pendingId)return;
    view.openId=view.pendingId;
    view.pendingId=null;
    if(parseRoute().item!==view.openId){
      history.pushState(null,'',location.pathname+location.search+hashFor(view.openId));
      view.pushed=true;
      state.route=parseRoute();
    }
  });
  view.observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  dialog.addEventListener('close',()=>{
    view.openId=null;
    if(!parseRoute().item)return;
    if(view.pushed){view.pushed=false;history.back()}
    else history.replaceState(null,'',location.pathname+location.search+buildHash({track:'workshops',age:ageKey}));
  });

  if(itemId)syncWorkshopModal(view,itemId);
}

const COURSES_PAGE_TITLE='קורסים ותוכניות העשרה';
const COURSES_PAGE_SUB='חוויית למידה מתמשכת בתחומי המדע והטכנולוגיה';
const COURSES_CLUBS_TITLE='חוגי העשרה שנתיים';
const COURSES_CLUBS_SUB='כיתות ד׳–ו׳ | 30 מפגשים בני 60 דקות';
const COURSES_PRIMARY_AGE='age-courses-primary';

function renderCourses(requestedAge){
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  const ages=itemsOf('courses','age_section');
  const tabAges=ages.length?ages:FALLBACK_AGES.filter(a=>a.track_id==='courses').sort(sortByOrder);
  const active=tabAges.find(a=>a.id===requestedAge)||tabAges.find(a=>a.id===COURSES_PRIMARY_AGE)||tabAges[0];
  if(!active){wrap.replaceChildren(navRow({track:'courses'}),el('p',{class:'sci-empty'},'אין תוכניות להצגה.'));return}

  const head=pageHead(COURSES_PAGE_TITLE,COURSES_PAGE_SUB);
  const tabs=ageTabs('courses',tabAges,active.id);

  const ctx={track:'courses',age:active.id};
  const courses=state.items.filter(i=>i.parent_id===active.id&&!isExcluded(i)&&i.item_type!=='club').sort(sortByOrder);
  const grid=el('div',{class:'sci-item-grid sci-grid-compact'+(courses.length>4?' sci-grid-5':'')});
  for(const c of courses)grid.append(itemCard(c,ctx));
  const panel=el('div',{class:'sci-tab-panel',role:'tabpanel'},
    courses.length?grid:el('p',{class:'sci-empty'},'אין תוכניות מפורסמות לשכבה זו כרגע.')
  );

  if(active.id===COURSES_PRIMARY_AGE){
    const clubs=state.items.filter(i=>i.item_type==='club'&&i.track_id==='courses'&&!isExcluded(i)).sort(sortByOrder);
    if(clubs.length){
      const clubGrid=el('div',{class:'sci-item-grid sci-grid-compact'});
      for(const club of clubs)clubGrid.append(itemCard(club,ctx));
      panel.append(
        el('div',{class:'sci-section-title sci-clubs-head'},el('div',{},el('h2',{},COURSES_CLUBS_TITLE),el('p',{},COURSES_CLUBS_SUB))),
        clubGrid
      );
    }
  }
  wrap.replaceChildren(navRow({track:'courses'}),head,tabs,panel);
}

function renderAge(trackId,ageId){
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');

  const age=itemById(ageId);
  if(!age){navigate({track:trackId},{replace:true});return}
  const kids=state.items.filter(i=>i.parent_id===ageId&&!isExcluded(i)&&i.item_type!=='club').sort(sortByOrder);
  const head=el('div',{class:'sci-section-title'},
    el('div',{},el('h2',{},age.display_title),el('p',{},age.description||age.display_subtitle||''))
  );
  const grid=el('div',{class:'sci-item-grid'});
  for(const item of kids){
    grid.append(itemCard(item,{track:trackId,age:ageId}));
  }
  const nodes=[navRow({track:trackId,age:ageId}),head];
  if(kids.length)nodes.push(grid);
  else nodes.push(el('p',{class:'sci-empty'},'אין פעילויות מפורסמות לשכבה זו כרגע.'));
  wrap.replaceChildren(...nodes);
}

function textOrList(value){
  if(Array.isArray(value))return el('ul',{},...value.map(v=>el('li',{},v)));
  if(typeof value==='string'&&value.trim()){
    const parts=value.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
    if(parts.length>1)return el('div',{class:'sci-prose'},...parts.map(p=>el('p',{},p)));
    return el('p',{},parts[0]||value.trim());
  }
  return null;
}

function block(title,content,extraClass=''){
  if(!content)return null;
  return el('section',{class:extraClass?'sci-block '+extraClass:'sci-block'},el('h3',{},title),content);
}

function syllabusEntryMeaningful(s){
  return !!(String(s?.title||'').trim()||String(s?.description||'').trim());
}

function ltrSpan(text){
  return el('span',{dir:'ltr',class:'sci-ltr'},text);
}

function normalizeMeetingLabel(label){
  return String(label||'').trim().replace(/\s*[-—]\s*/g,'–');
}

function syllabusMeetingSpan(label){
  const m=String(label||'').match(/(\d+)\s*[–—-]\s*(\d+)/);
  if(!m)return 1;
  return Math.abs(Number(m[2])-Number(m[1]))+1;
}

function syllabusMeetingCount(syllabus){
  return syllabus.reduce((sum,s)=>sum+syllabusMeetingSpan(s.meeting_label),0);
}

function syllabusHeading(entry,order){
  const label=normalizeMeetingLabel(entry.meeting_label);
  const title=String(entry.title||'').trim();
  const range=/[–—-]/.test(label)&&/\d/.test(label);
  const heading=el('h4',{});
  if(label==='מודולרי')heading.append('מפגש מודולרי');
  else if(range){
    heading.append('מפגשים ');
    heading.append(ltrSpan(label));
  }else if(/^\d+$/.test(label))heading.append('מפגש '+label);
  else heading.append('מפגש '+order);
  if(title){
    heading.append(': ');
    const latinOnly=/^[A-Za-z0-9][A-Za-z0-9 .,&/+()-]*$/.test(title);
    heading.append(latinOnly?ltrSpan(title):title);
  }
  return heading;
}

/** One continuous public syllabus: prefer facade expanded list, else source rows. No core/supplement labels. */
function buildPublicSyllabus(item){
  const meta=item.meta||{};
  const program=item.program||{};
  const source=Array.isArray(meta.expanded_syllabus)&&meta.expanded_syllabus.length
    ?meta.expanded_syllabus
    :(Array.isArray(program.syllabus)?program.syllabus:[]);
  return source
    .filter(syllabusEntryMeaningful)
    .sort((a,b)=>(Number(a.meeting_order)||0)-(Number(b.meeting_order)||0))
    .map((s,idx)=>({
      meeting_order:idx+1,
      meeting_label:normalizeMeetingLabel(s.meeting_label)||String(idx+1),
      title:String(s.title||'').trim(),
      description:String(s.description||'').trim()
    }));
}

// Equalise only meeting rows, never the coloured section headings.
function syncSyllabusRowHeights(details){
  if(!details.open||!details.isConnected)return;
  const rows=[...details.querySelectorAll('.sci-syllabus-entry')];
  rows.forEach(row=>{row.style.height='';});
  const height=Math.ceil(Math.max(0,...rows.map(row=>row.getBoundingClientRect().height)));
  if(height)rows.forEach(row=>{row.style.height=height+'px';});
}

// Partition consecutive whole teaching units into up to four balanced columns.
function partitionSyllabusUnits(entries,columnCount=4){
  const units=[];
  for(const entry of entries){
    if(!units.length||entry.section)units.push([]);
    units.at(-1).push(entry);
  }
  // Ungrouped programs have no semantic boundaries; individual entries are safe to split.
  const blocks=units.length===1&&!entries.some(e=>e.section)?entries.map(e=>[e]):units;
  const count=Math.min(columnCount,blocks.length);
  const target=entries.length/count;
  let best=null,bestScore=Infinity;
  function visit(start,left,batches,score){
    if(left===0){
      if(start===blocks.length&&score<bestScore){bestScore=score;best=batches;}
      return;
    }
    for(let end=start+1;end<=blocks.length-left+1;end++){
      const batch=blocks.slice(start,end).flat();
      visit(end,left-1,[...batches,batch],score+(batch.length-target)**2);
    }
  }
  visit(0,count,[],0);
  return best||[entries];
}

function renderSyllabusNode(syllabus,item=null,options={}){

  if(!syllabus.length)return null;
  const meetings=syllabusMeetingCount(syllabus);
  const summary=el('summary',{},'לפתיחת הסילבוס ('+meetings+' מפגשים)');
  const groups={
    'club-makers':[[1,'כוחות, מגנטיות ותנועה'],[7,'אוויר, אנרגיה והנדסה'],[14,'גוף האדם והחומר'],[17,'קול ואופטיקה'],[22,'חלל ויצירה טכנולוגית'],[29,'אתגר וסיכום']],
    'club-young-hitech':[[1,'ביומימיקרי'],[6,'טכנולוגיות החלל'],[11,'הנדסה ומייקרים'],[15,'יישומי בינה מלאכותית'],[21,'פיתוח משחקים'],[24,'יזמות ופיתוח מוצר']],
    'club-science-fest':[[1,'חוקרים את העולם'],[7,'מדעי החיים והחומר'],[13,'הטבע כבר המציא'],[19,'מדע למען הסביבה'],[25,'מפתחים פתרון מקיים'],[29,'הצגת תוצרים וסיכום']]
  };
  const sections=new Map(groups[item?.id]||[]);
  const isProgram=item?.item_type==='course'||item?.item_type==='club';
  const topicCards=!options.print&&item?.item_type==='club'&&sections.size>0;
  const entries=syllabus.map(s=>{
    const section=sections.get(Number(s.meeting_label));
    return {s,section};
  });
  function makeTable(batch,index=0){
    const body=el('tbody',{});
    for(const {s,section} of batch){
      const heading=section;
      if(heading)body.append(el('tr',{class:'sci-syllabus-unit'},el('th',{colspan:3},heading)));
      body.append(el('tr',{class:'sci-syllabus-entry'},
        el('td',{class:'sci-syllabus-number'},ltrSpan(s.meeting_label)),
        el('th',{scope:'row'},el('bdi',{},s.title)),
        el('td',{},s.description)
      ));
    }
    return el('table',{class:'sci-syllabus-table'+(item?.track_id==='courses'?' sci-syllabus-table-courses':''),'aria-label':'סילבוס התוכנית',dir:'rtl'},
      el('thead',{},el('tr',{},...['מפגש','נושא','תוכן הפעילות'].map(t=>el('th',{scope:'col'},t)))),body);
  }
  let content;
  if(topicCards){
    const units=[];
    for(const entry of entries){
      if(!units.length||entry.section)units.push({title:entry.section||'מפגשים',entries:[]});
      units.at(-1).entries.push(entry);
    }
    const cards=el('div',{class:'sci-syllabus-topics'});
    const panels=el('div',{class:'sci-syllabus-panels'});
    units.forEach((unit,index)=>{
      const count=syllabusMeetingCount(unit.entries.map(e=>e.s));
      const id='sci-topic-'+item.id+'-'+index;
      const button=el('button',{type:'button',class:'sci-syllabus-topic','aria-expanded':'false','aria-controls':id,id:id+'-button'},
        el('strong',{},unit.title),el('span',{class:'sci-topic-count'},count+' מפגשים'));
      const panel=el('section',{class:'sci-syllabus-panel',id,'aria-labelledby':id+'-button'},
        el('h4',{class:'sci-syllabus-panel-title'},unit.title),
        makeTable(unit.entries.map(e=>({...e,section:null}))));
      panel.hidden=true;
      button.addEventListener('click',()=>{
        const open=button.getAttribute('aria-expanded')==='true';
        button.setAttribute('aria-expanded',String(!open));
        panel.hidden=open;
      });
      cards.append(button);panels.append(panel);
    });
    content=el('div',{class:'sci-syllabus-layout'},cards,panels);
    return content;
  }else content=makeTable(entries);
  const details=el('details',{class:'sci-syllabus-details'},summary,content);
  let observer=null,lastWidth=0;
  const refresh=()=>requestAnimationFrame(()=>syncSyllabusRowHeights(details));
  details.addEventListener('toggle',()=>{
    summary.textContent=(details.open?'סגירת':'לפתיחת')+' הסילבוס ('+meetings+' מפגשים)';
    if(!isProgram||options.print)return;
    if(details.open){
      refresh();
      if(typeof ResizeObserver==='function'){
        observer?.disconnect();
        observer=new ResizeObserver(records=>{
          if(!details.isConnected){observer.disconnect();return;}
          const width=records[0].contentRect.width;
          if(width!==lastWidth){lastWidth=width;refresh();}
        });
        observer.observe(details);
      }
      if(document.fonts?.ready)document.fonts.ready.then(refresh);
    }else{
      observer?.disconnect();
      observer=null;
      lastWidth=0;
    }
  });
  return details;
}

const SKILL_ICON_PATHS={
  'default':'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 14h-2v-2h2v2zm0-4h-2V6h2v6z',
  'science':'M7 2h10v2l-3 4v6l5 6H5l5-6V8L7 4V2z',
  'info':'M12 2a10 10 0 1 0 .001 20.001A10 10 0 0 0 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
  'digital':'M4 5h16v12H4V5zm2 2v8h12V7H6zm4 12h4v2h-4v-2z',
  'critical':'M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z',
  'creative':'M12 2c2 3 2 6 0 9 2 0 4 2 4 5a4 4 0 1 1-8 0c0-3 2-5 4-5-2-3-2-6 0-9z',
  'problem':'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 3h7v4h-7v-4z',
  'team':'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 20v-1a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4v1H4zm8 0v-1a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4v1h-8z',
  'feedback':'M4 4h16v10H8l-4 4V4z',
  'present':'M3 4h18v12H3V4zm2 2v8h14V6H5zm5 14h4v2h-4v-2z',
  'artifact':'M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.3L18 7.7l-6 3.4L6 7.7l6-3.4zM5 9.5l6 3.4v6.2l-6-3.3V9.5zm8 9.6v-6.2l6-3.4v6.3l-6 3.3z'
};
function skillIconKey(label){
  const t=String(label||'');
  if(/מדע|סביב|קיימות|חקר|בוטנ|זואול/.test(t))return 'science';
  if(/הצג|פרזנט|פיץ|עמידה/.test(t))return 'present';
  if(/מידע|שאל|צורך|קהל|שוק/.test(t))return 'info';
  if(/דיגיטל|AI|הדמי|פרומפט|טכנול|אב-טיפוס|אתר/.test(t))return 'digital';
  if(/ביקורת|אנלוג|מערכת/.test(t))return 'critical';
  if(/יציר|יזמ|חדשנ|המצא/.test(t))return 'creative';
  if(/פתרון|בעי|אסטרטג|תכנון|הנדס/.test(t))return 'problem';
  if(/צוות|שיתוף|מנהיג|מסוגל/.test(t))return 'team';
  if(/משוב|רפלק|שיפור/.test(t))return 'feedback';
  return 'default';
}
function skillIcon(key){
  const d=SKILL_ICON_PATHS[key]||SKILL_ICON_PATHS.default;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('sci-skill-icon');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',d);
  path.setAttribute('fill','currentColor');
  svg.appendChild(path);
  return svg;
}

function renderLearningProcess(steps){
  if(!Array.isArray(steps)||!steps.length)return null;
  const row=el('div',{class:'sci-process'});
  steps.forEach((step,idx)=>{
    row.append(el('div',{class:'sci-process-step'},el('span',{},step)));
    if(idx<steps.length-1)row.append(el('div',{class:'sci-process-arrow','aria-hidden':'true'},'←'));
  });
  return row;
}

function renderSkillsGrid(skills,limit=9){
  const list=Array.isArray(skills)?skills.filter(Boolean).slice(0,limit):[];
  if(!list.length)return null;
  return el('div',{class:'sci-skills-grid'},...list.map(skill=>{
    const key=skillIconKey(skill);
    return el('div',{class:'sci-skill',dataset:{skill:key}},skillIcon(key),el('span',{},skill));
  }));
}

function renderOutcomes(outcomes,emphasize,print){
  let list=[];
  if(Array.isArray(outcomes))list=outcomes.map(o=>typeof o==='string'?o:(o.title||o.name||'')).filter(Boolean);
  else if(typeof outcomes==='string')list=outcomes.split(/[\n,]/).map(s=>s.trim()).filter(Boolean);
  if(!list.length)return null;
  return el('div',{class:'sci-outcomes'},...list.map(outcome=>{
    const text=emphasize?el('strong',{},outcome):outcome;
    if(print)return el('div',{class:'sci-outcome'},text);
    const key=skillIconKey(outcome);
    const type=/דגם|אב־טיפוס|אב-טיפוס|תוצר|מוצר/.test(outcome)||key==='default'?'artifact':key;
    return el('div',{class:'sci-outcome'+(outcome.length>55?' sci-outcome-long':'')},
      skillIcon(type),el('span',{},...((emphasize&&outcome.includes(' - '))?[el('strong',{},outcome.split(' - ')[0]),' - '+outcome.split(' - ').slice(1).join(' - ')]:[text])));
  }));
}

// Public catalog rates apply only to the explicitly approved activity types.
function catalogPriceLabel(item){
  let text='';
  if(item.track_id==='courses'&&item.item_type==='course'){
    if(item.parent_id==='age-courses-primary')text='מחיר לכיתה / קבוצה: 12,000 ש"ח';
    else if(item.parent_id==='age-courses-middle')text='מחיר לכיתה / קבוצה: 12,700 ש"ח';
  }else if(isPeakDay(item)){
    text='מחיר ליום שיא (4 שעות), לכיתה / קבוצה עד 30 תלמידים: 3,000 ש"ח';
  }
  return text?el('p',{class:'sci-catalog-price'},text):null;
}

// Approved catalog labels, shared by screen and A4 renderers; source syllabus unchanged.
const APPROVED_COURSE_LABELS = {
  "course-6089": {
    "skills": [
      "אוריינות מדעית",
      "אוריינות מידע",
      "חשיבה ביקורתית",
      "חשיבה יצירתית",
      "חשיבה הנדסית",
      "חשיבה יזמית",
      "פתרון בעיות",
      "עבודת צוות"
    ],
    "outcomes": [
      "הדמיית מוצר",
      "פוסטר חקר",
      "פיץ׳ יזמי"
    ]
  },
  "course-53828": {
    "skills": [
      "אוריינות מדעית",
      "אוריינות סביבתית",
      "חשיבה ביקורתית",
      "חשיבה יצירתית",
      "חשיבה אנלוגית",
      "חשיבה הנדסית",
      "שימוש בכלי AI",
      "עבודת צוות"
    ],
    "outcomes": [
      "אב-טיפוס",
      "הדמיית מוצר",
      "פוסטר חקר",
      "פיץ׳ יזמי"
    ]
  },
  "course-53819": {
    "skills": [
      "אוריינות AI",
      "אוריינות דיגיטלית",
      "אוריינות מידע",
      "חשיבה ביקורתית",
      "חשיבה יצירתית",
      "חשיבה יזמית",
      "פיתוח דיגיטלי",
      "עבודת צוות"
    ],
    "outcomes": [
      "עיצוב אפליקציה",
      "מחברת חקר",
      "פוסטר מיזם",
      "פיץ׳ יזמי"
    ]
  },
  "course-57651": {
    "skills": [
      "אוריינות מדעית",
      "חשיבה הנדסית",
      "חשיבה מערכתית",
      "חשיבה יצירתית",
      "חשיבה יזמית",
      "פתרון בעיות",
      "תכנון טכנולוגי",
      "עבודת צוות"
    ],
    "outcomes": [
      "דגמים טכנולוגיים",
      "פוסטר חקר",
      "הדמיית AI",
      "פיץ׳ יזמי"
    ]
  },
  "course-27342": {
    "skills": [
      "חשיבה לוגית",
      "חשיבה אסטרטגית",
      "חשיבה יצירתית",
      "תכנון ועיצוב",
      "קבלת החלטות",
      "פתרון בעיות",
      "עבודת צוות",
      "למידת עמיתים"
    ],
    "outcomes": [
      "משחק מקורי",
      "לוח משחק",
      "קלפי משחק",
      "הוראות וחוקים"
    ]
  },
  "course-46091": {
    "skills": [
      "אוריינות מדעית",
      "חקר צורך",
      "הבנת עולם התרופות",
      "חשיבה ביקורתית",
      "פתרון בעיות",
      "יזמות",
      "פיתוח מוצר",
      "הדמיית רעיון"
    ],
    "outcomes": [
      "הדמיית מוצר",
      "פוסטר מדעי",
      "פיץ׳ יזמי"
    ]
  }
};

function renderProgramDetail(item,options={}){
  const approvedCopy=Object.hasOwn(CLUB_PUBLIC_COPY,item.id)&&CLUB_PUBLIC_COPY[item.id];
  const program=item.program||{};
  const meta=item.meta||{};
  const media=el('div',{class:'sci-detail-media'});
  setImg(media,courseImage(item),item.display_title);
  const facts=el('div',{class:'sci-meta'},
    ...programFacts(item).map(fact=>el('span',{class:'sci-chip',dataset:{fact:fact.endsWith(' מפגשים')?'meetings':fact.endsWith(' שעות')?'hours':'grades'}},fact))
  );
  const syllabus=options.print&&options.syllabus?options.syllabus:buildPublicSyllabus(item);
  const short=meta.marketing_short||program.short_description||item.description;
  const fullText=meta.description_full
    ||([program.opening_line,program.program_flow].filter(Boolean).join('\n\n')||null);
  const goals=meta.goal||program.core_idea;
  const process=Array.isArray(meta.learning_process)?meta.learning_process:null;
  const labels=Object.hasOwn(APPROVED_COURSE_LABELS,item.id)?APPROVED_COURSE_LABELS[item.id]:null;
  const skills=labels?.skills||(Array.isArray(meta.skills)&&meta.skills.length?meta.skills:null);
  const outcomes=labels?.outcomes||meta.outcomes||program.final_outcome||program.participants_receive;
  const tools=Array.isArray(meta.tools)?meta.tools:null;

  return el('article',{class:'sci-detail sci-program-detail',dataset:{theme:programTheme(item),programType:item.item_type}},
    media,
    el('div',{class:'sci-detail-top'},
      el('h2',{},item.display_title),
      item.display_subtitle?el('p',{class:'lead'},item.display_subtitle):null,
      facts
    ),
    el('div',{class:'sci-blocks'},
      block('תקציר',textOrList(short),'sci-program-intro'),
      block(item.item_type==='club'?'תיאור התוכנית':'תיאור הקורס',textOrList(fullText&&fullText!==short?fullText:null),'sci-program-intro'),
      block(approvedCopy?'מטרת-על':'מטרת־על',textOrList(goals),'sci-program-goal'),
      block('תהליך הלמידה',renderLearningProcess(process),'sci-program-journey'),
      block('כלים ומיומנויות',renderSkillsGrid(skills,approvedCopy||options.print?Infinity:9)||(tools?el('ul',{},...tools.map(t=>el('li',{},t))):null),'sci-program-skills'),
      block(approvedCopy?'תוצרי הפעילות':'תוצרי סיום',renderOutcomes(outcomes,!!approvedCopy,options.print),'sci-program-outcomes'),
      approvedCopy?el('p',{},el('strong',{},meta.closing_line)):null,
      meta.partner_note?block('הערה',textOrList(meta.partner_note)):null,
      meta.escape_room_note&&!syllabus.some(s=>/חדר בריחה/.test(s.title+' '+s.description))?block('חדר בריחה',textOrList(meta.escape_room_note)):null,
      options.print&&options.price!==undefined?el('p',{class:'sci-catalog-price'},'מחיר לכיתה / קבוצה: '+Number(options.price).toLocaleString('he-IL')+' ש"ח'):catalogPriceLabel(item),
      block('סילבוס התוכנית',renderSyllabusNode(syllabus,item,options),'sci-program-syllabus')
    )
  );
}

function renderCourseDetail(item,ctx){
  return renderProgramDetail(item);
}

function renderGenericDetail(item){
  const meta=item.meta||{};
  const notes=[];
  if(meta.requires_prep)notes.push('נדרשת פעילות הכנה ורכישת ידע מקדים לפני הפעילות.');
  if(meta.note&&item.status==='published'&&!notes.includes(meta.note)&&!/טיוטה|ממתין/.test(meta.note))notes.push(meta.note);
  const structure=Array.isArray(meta.structure)?meta.structure:[];
  const syllabus=buildPublicSyllabus(item);
  const facts=el('div',{class:'sci-meta'},
    item.age_label?el('span',{class:'sci-chip'},gradeChip(item.age_label)):null,
    item.meetings?el('span',{class:'sci-chip green'},item.meetings+' מפגשים'):null,
    item.meeting_minutes?el('span',{class:'sci-chip'},item.meeting_minutes+' דק׳'):null,
    item.hours?el('span',{},item.hours+' שעות'):null
  );
  const structureNode=structure.length?el('div',{class:'sci-syllabus'},...structure.map((s,idx)=>{
    if(typeof s==='string'){
      return el('article',{},el('h4',{},'שלב '+(idx+1)+': '+s));
    }
    const title=s.unit||s.title||('שלב '+(idx+1));
    const meetings=s.meetings?s.meetings+' מפגשים':null;
    return el('article',{},
      el('h4',{},'שלב '+(idx+1)+': '+title+(meetings?' · '+meetings:'')),
      s.note?el('p',{},s.note):null
    );
  })):null;
  let media=null;
  if(item.item_type==='camp'){
    media=el('div',{class:'sci-detail-media sci-detail-media-contain'});
    setImg(media,campImage(item),item.display_title);
  }
  return el('article',{class:'sci-detail'},
    media,
    el('div',{class:'sci-detail-top'},
      el('h2',{},item.display_title),
      item.display_subtitle?el('p',{class:'lead'},item.display_subtitle):null,
      facts.childNodes.length?facts:null
    ),
    el('div',{class:'sci-blocks'},
      block('תיאור',textOrList(meta.marketing_short||item.description)),
      block('תיאור התוכנית',textOrList(meta.description_full&&meta.description_full!==item.description?meta.description_full:null)),
      block('סילבוס התוכנית',syllabus.length?renderSyllabusNode(syllabus):null),
      structureNode?block('מבנה התוכנית',structureNode):null,
      meta.escape_room_note?block('חדר בריחה',textOrList(meta.escape_room_note)):null,
      notes.length?block('מידע חשוב',el('ul',{},...notes.map(n=>el('li',{},n)))):null,
      item.item_type==='industry_lecture'?block('הערה',el('p',{},'נושאים ומרצים ייקבעו בתיאום עם בית הספר.')):null
    )
  );
}

async function renderItem(trackId,ageId,itemId){
  setHomeMode(false);
  headerActions();
  const wrap=document.getElementById('sciMainWrap');
  wrap.replaceChildren(navRow({track:trackId,age:ageId,item:itemId}),el('p',{class:'sci-loading'},'טוען…'));

  const item=itemById(itemId);
  if(!item||item.track_id!==trackId||isExcluded(item)||(state.shareIds&&!state.shareIds.has(itemId))){navigate({track:trackId,age:ageId},{replace:true});return}
  const view=(item.item_type==='course'||item.item_type==='club')
    ?renderProgramDetail(item)
    :renderGenericDetail(item);
  wrap.replaceChildren(navRow({track:trackId,age:ageId,item:itemId}),view);
}

function render(){
  const wrap=document.getElementById('sciMainWrap');
  if(!wrap)return;
  state.route=parseRoute();
  const campId=state.route.track==='camps'?state.route.item:null;
  root.classList.toggle('sci-space-page',campId==='camp-space');
  root.classList.toggle('sci-techno-page',campId==='camp-techno-kef');
  if(state.peakView&&!(state.route.view==='item'&&(state.route.track==='peak_days'||state.route.track==='camps')))destroyPeakView();
  if(state.wsView){
    const ages=workshopAges();
    const next=ages.find(a=>a.id===state.route.age)||ages[0];
    if(state.route.track!=='workshops'||next?.id!==state.wsView.age||!state.wsView.host.isConnected)destroyWorkshopsView();
  }
  if(state.error){
    setHomeMode(false);
    headerActions();
    wrap.replaceChildren(el('p',{class:'sci-error'},state.error));
    return;
  }
  if(state.loading){
    setHomeMode(false);
    headerActions();
    wrap.replaceChildren(el('p',{class:'sci-loading'},'טוען את הקטלוג…'));
    return;
  }
  const r=state.route;
  if(r.track&&!state.tracks.some(t=>t.id===r.track)){navigate({},{replace:true});return}
  if(r.view==='home')renderHome();
  else if(r.view==='track'&&r.track==='courses')renderCourses(null);
  else if(r.view==='track')renderTrack(r.track);
  else if(r.view==='age'&&r.track==='courses')renderCourses(r.age);
  else if((r.view==='age'||r.view==='item')&&r.track==='workshops')renderWorkshops(r.age,r.item);
  else if(r.view==='age'&&r.track==='peak_days')renderPeakDays(r.age);
  else if(r.view==='item'&&r.track==='peak_days')renderPeakItem(r.item);
  else if(r.view==='item'&&r.track==='camps')renderCampItem(r.item);
  else if(r.view==='age')renderAge(r.track,r.age);
  else if(r.view==='item')renderItem(r.track,r.age,r.item);
  else renderHome();
  window.SCIENCE_PRINT?.schedule();
}

/* ---------- Print A4 ---------- */
function qrDataUrl(text){
  try{
    if(typeof qrcode==='function'){
      const qr=qrcode(0,'M');
      qr.addData(text);
      qr.make();
      return qr.createDataURL(4,0);
    }
  }catch{}
  return 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data='+encodeURIComponent(text);
}

/* Dedicated print layouts consume the website's approved data and renderers. */
function printContext(){
  return {
    trackId:state.route.track||null,itemId:state.route.item||null,
    tracks:state.tracks.map(t=>({id:t.id,title:trackDisplay(t).short})),
    items:state.items.filter(i=>!isExcluded(i)&&(['course','club','camp'].includes(i.item_type)||isPeakDay(i)))
      .filter(i=>!state.shareIds||state.shareIds.has(i.id))
      .sort(sortByOrder).map(i=>({id:i.id,title:i.display_title+(i.age_label?' · '+i.age_label:''),trackId:i.track_id,
        ...(i.item_type==='course'?{syllabus:buildPublicSyllabus(i).map(row=>({...row,span:syllabusMeetingSpan(row.meeting_label)})),
          hoursPerMeeting:Number(i.hours)/Number(i.meetings)||Number(i.meeting_minutes)/45||0,
          price:i.parent_id==='age-courses-primary'?12000:i.parent_id==='age-courses-middle'?12700:null}:{})}))
  };
}

async function printCatalogModel(options={}){
  if(state.loading||state.error)throw new Error('נתוני הקטלוג עדיין אינם זמינים להדפסה.');
  const context=printContext();
  const scope=options.scope|| (context.itemId?'item':context.trackId?'track':'full');
  const trackId=options.trackId||context.trackId;
  const itemId=options.itemId||context.itemId;
  if(!['full','track','item','multiple'].includes(scope))throw new Error('אפשרות ההדפסה אינה תקינה.');
  if(scope==='track'&&!state.tracks.some(t=>t.id===trackId))throw new Error('יש לבחור מסלול להדפסה.');
  if(scope==='item'&&!itemId)throw new Error('יש לבחור תוכנית להדפסה.');
  const multiIds=scope==='multiple'?[...new Set(options.itemIds||[])]:[];
  if(scope==='multiple'&&(!multiIds.length||multiIds.some(id=>!context.items.some(i=>i.id===id&&i.syllabus?.length))))throw new Error('יש לבחור קורסים זמינים להדפסה.');
  const tracks=state.tracks.slice().sort(sortByOrder).map(t=>{
    const d=trackDisplay(t);
    return {id:t.id,title:d.short,subtitle:d.blurb,image:d.image};
  });
  const model={title:'קטלוג מדע וטכנולוגיה',intro:CATALOG_SUBTITLE,logo:'/pictures/logo.png',
    contact:state.marketing,tracks,entries:[]};
  if(scope==='full')model.entries.push({id:'catalog-cover',kind:'cover',title:model.title});
  const selected=scope==='item'&&(!state.shareIds||state.shareIds.has(itemId))?itemById(itemId):null;
  const canonical=document.querySelector('link[rel="canonical"]')?.href;
  if(canonical){
    const link=new URL(state.shareIds||new URLSearchParams(location.search).has('s')?shareBaseUrl():canonical);
    link.search=new URL(shareBaseUrl()).search;
    link.searchParams.delete('printScope');
    link.hash=buildHash(scope==='full'?{}:scope==='track'?{track:trackId}:
      {track:selected?.track_id||trackId,age:trackId==='workshops'?state.route.age:undefined,item:itemId});
    model.qrImage=qrDataUrl(link.href);
  }
  const needsWorkshops=scope==='full'||
    (scope==='item'&&!selected)||
    (scope==='track'&&['workshops','camps','peak_days'].includes(trackId))||
    (scope==='item'&&(!selected||selected.item_type==='camp'||isPeakDay(selected)));
  const lib=needsWorkshops?await loadOriginalCatalog():null;
  const originals=new Map((lib?originalWorkshops(lib):[]).map(w=>[w.id,w]));
  async function workshopCard(w,age){
    const variant=w.variants.find(v=>v.age_group===age)||w.variants[0];
    const variants=age?[variant]:w.variants.filter(v=>Object.values(WORKSHOP_AGE_KEYS).some(a=>a.label===v.age_group));
    const shown=variants.length?variants:[variant];
    const product=variant.models?.find(m=>m.is_default)||variant.models?.find(m=>m.id===w.default_product_id)||variant.models?.[0];
    const images=(product?.images||[]).filter(i=>i.storage_path);
    const image=images.find(i=>i.is_primary)||images.find(i=>i.stage==='finished')||images[0];
    if(!image?.storage_path)throw new Error('חסרה תמונה מקורית לסדנה '+w.title);
    const src=await window.STEM_API.imageUrl(image.storage_path);
    if(!src)throw new Error('לא ניתן לטעון את תמונת הסדנה '+w.title);
    const summaries=new Map();
    for(const v of shown){const value=v.summary||w.summary||'';if(value){if(!summaries.has(value))summaries.set(value,[]);summaries.get(value).push(v.age_group)}}
    const ageText=[...new Set(shown.map(v=>v.age_group))].join(', ');
    const durations=new Map();
    for(const v of shown){if(v.duration_minutes){if(!durations.has(v.duration_minutes))durations.set(v.duration_minutes,[]);durations.get(v.duration_minutes).push(v.age_group)}}
    const durationText=[...durations].map(([minutes,ages])=>minutes+' דקות'+(durations.size>1?' ('+ages.join(', ')+')':'')).join(' · ');
    return el('article',{class:'sci-pdf-workshop',dataset:{workshopId:w.id}},
      el('img',{src,alt:w.title,loading:'eager'}),
      el('h3',{},w.title),
      w.subtitle?el('p',{class:'subtitle'},w.subtitle):null,
      ...[...summaries].map(([summary,ages])=>el('p',{class:'description'},(summaries.size>1?'כיתות '+ages.join(', ')+': ':'')+summary)),
      el('p',{class:'facts'},'כיתות '+ageText+(durationText?' · '+durationText:''))
    );
  }
  async function appendItem(item){
    if(!item||isExcluded(item))throw new Error('התוכנית המבוקשת אינה זמינה בקטלוג הציבורי.');
    const track=tracks.find(t=>t.id===item.track_id);
    let node,kind;
    if(['course','club'].includes(item.item_type)){
      kind='program';
      const custom=item.item_type==='course'&&(scope==='item'?options.customSyllabus:scope==='multiple'?options.customSyllabuses?.[item.id]:null);
      if(custom){
        if(!Array.isArray(custom.rows)||!custom.rows.length||custom.rows.length>100)throw new Error('יש להזין בין 1 ל-100 שורות מפגש.');
        let count=0;
        const syllabus=custom.rows.map((row,index)=>{
          const span=Number(row.span);
          const title=String(row.title||'').trim(),description=String(row.description||'').trim();
          if(!title||!description||!Number.isInteger(span)||span<1||span>100)throw new Error('יש להשלים נושא ותוכן לכל מפגש.');
          const first=count+1;count+=span;
          return {meeting_order:index+1,meeting_label:span===1?String(first):first+'–'+count,title,description};
        });
        if(count>100)throw new Error('ניתן להפיק עד 100 מפגשים.');
        const rate=Number(item.hours)/Number(item.meetings)||Number(item.meeting_minutes)/45;
        if(!Number.isFinite(rate)||rate<=0)throw new Error('משך המפגש המקורי אינו מוגדר.');
        const price=custom.price==null?undefined:Number(custom.price);
        if(price!==undefined&&(!Number.isFinite(price)||price<0))throw new Error('מחיר לא תקין.');
        node=renderProgramDetail({...item,meetings:count,hours:Math.round(count*rate*100)/100},{print:true,syllabus,price});
      }else node=renderProgramDetail(item,{print:true});
      // Preserve the original course image for the dedicated print hero.
      if(item.item_type!=='course')node.querySelectorAll('.sci-detail-media,img,picture').forEach(n=>n.remove());
    }else if(item.item_type==='camp'){
      kind='camp';
      const printStation=(station,view,opts)=>stationCard(station,view,opts);
      node=SCIENCE_CAMP_NEWSLETTER.render({camp:item,stations:peakStations(item).filter(s=>s.kind==='workshop'),
        view:{},el,setImg:()=>{},stationCard:printStation,ageSpan,campImage});
      node.querySelectorAll('.sci-space-hero-art,.sci-item-media,.sci-detail-media,img,picture').forEach(n=>n.remove());
    }else{
      kind='peak';node=renderGenericDetail(item);
      node.querySelectorAll('.sci-detail-media').forEach(n=>n.remove());
      const group=itemById(item.parent_id);
      node.querySelector('.sci-meta')?.append(el('span',{},gradeChip(group?.age_label||item.age_label||'')),
        ...peakFacts(item).map(f=>el('span',{},f)));
      const cards=el('div',{class:'sci-pdf-stations'});
      for(const station of peakStations(item)){
        if(station.kind==='workshop'){
          const w=originals.get(station.id);
          if(!w)throw new Error('פרטי סדנת יום השיא אינם זמינים: '+station.id);
          cards.append(await workshopCard(w,group?.meta?.variant_age));
        }else cards.append(renderGenericDetail(station.item));
      }
      node.querySelector('.sci-blocks').append(block('סדנאות ופעילויות ביום השיא',cards));
      const price=catalogPriceLabel(item);
      if(price)node.querySelector('.sci-blocks').append(price);
    }
    model.entries.push({id:item.id,kind,programType:item.item_type,trackId:item.track_id,trackTitle:track?.title||item.track_id,
      title:item.display_title,subtitle:item.display_subtitle,age:item.age_label,node});
  }
  if(scope==='multiple'){for(const id of multiIds)await appendItem(itemById(id));}
  else if(scope==='item'&&selected)await appendItem(selected);
  else if(scope==='item'){
    const w=(!state.shareIds||state.shareIds.has(itemId))&&originals.get(itemId);
    if(!w)throw new Error('הפעילות המבוקשת אינה זמינה להדפסה.');
    const node=el('section',{},el('h2',{},w.title),el('div',{class:'sci-pdf-workshop-grid'},await workshopCard(w,state.shareAge)));
    model.entries.push({id:w.id,kind:'workshops',trackId:'workshops',trackTitle:TRACK_META.workshops.short,title:w.title,node});
  }else for(const track of tracks.filter(t=>scope==='full'||t.id===trackId)){
    if(track.id==='workshops'){
      const unique=new Map();
      for(const age of Object.values(WORKSHOP_AGE_KEYS).filter(a=>!state.shareAge||a.label===state.shareAge)){
        for(const w of originalWorkshopsForAge(lib,age.label))unique.set(w.id,w);
      }
      const cards=await Promise.all([...unique.values()].map(w=>workshopCard(w,state.shareAge)));
      const node=el('section',{},el('h2',{},track.title),el('div',{class:'sci-pdf-workshop-grid'},...cards));
      model.entries.push({id:'workshops-all',kind:'workshops',trackId:track.id,trackTitle:track.title,title:track.title,node});
    }else if(track.id==='peak_days'){
      for(const group of peakGroups())for(const day of peakDaysOf(group.id))await appendItem(day);
    }else for(const item of itemsOf(track.id).filter(i=>['course','club','camp'].includes(i.item_type)))await appendItem(item);
  }
  return model;
}

async function printA4(opts={}){
  if(!window.SCIENCE_PRINT)throw new Error('מנגנון ההדפסה לא נטען. יש לרענן את העמוד.');
  return SCIENCE_PRINT.print(opts);
}

/* ---------- Boot ---------- */
window.SCIENCE_UI={printA4,navigate,parseRoute,el,button};

async function boot(){
  shell();
  window.SCIENCE_PRINT?.configure({root:printRoot,provider:printCatalogModel,getContext:printContext});
  const params=marketingParams();
  const wantPrint=params.get('print')==='1';
  const wantPreview=params.get('preview')==='1';
  state.marketingToken=params.get('marketing')||document.body.dataset.marketing||null;
  window.addEventListener('hashchange',()=>render());
  window.addEventListener('popstate',()=>render());
  await resolveShortShareIfNeeded();
  if(!state.error)await loadData();
  else render();
  if(wantPreview&&!state.error){
    const wrap=document.getElementById('sciMainWrap');
    if(wrap){
      wrap.prepend(el('div',{class:'sci-preview-banner',role:'status'},
        'תצוגה מקדימה ציבורית · מוצגים פריטים מפורסמים בלבד. טיוטות זמינות רק במסך הניהול (scienceAdmin).'
      ));
    }
  }
  if(params.get('printEdit')==='1'&&!state.error){
    await SCIENCE_API.connectPrintSession();
    await SCIENCE_PRINT.choose();
  }else if(wantPrint&&!state.error){
    try{await printA4({scope:params.get('printScope')||undefined})}
    catch(e){openInfoDialog(el('p',{class:'sci-error'},'לא ניתן להכין את הקטלוג להדפסה. '+e.message))}
  }
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
