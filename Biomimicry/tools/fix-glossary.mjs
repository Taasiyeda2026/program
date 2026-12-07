#!/usr/bin/env node
/* Targeted glossary fixes: definitions, duplicate merges, bank sync.
   Run from Biomimicry/:  node tools/fix-glossary.mjs */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = name => JSON.parse(readFileSync(join(ROOT, 'data', `${name}.json`), 'utf8'));

const DEF_FIXES = {
  'מערבולת': {
    he: 'תנועה סיבובית של מים או אוויר.',
    ar: 'حركة دائريّة للماء أو الهواء.'
  },
  'שחיקה': {
    he: 'תהליך שבו חומר מאבד בהדרגה חלקים קטנים ממנו בעקבות חיכוך, מים או רוח.',
    ar: 'عمليّة تفقد فيها المادّة تدريجيًّا أجزاء صغيرة منها بسبب الاحتكاك أو الماء أو الرياح.'
  },
  'אנרגיה': {
    he: 'היכולת לגרום לתנועה או לשינוי, למשל לחמם גוף או להניע אותו.',
    ar: 'القدرة على إحداث حركة أو تغيّر، مثل تسخين جسم أو تحريكه.'
  },
  'ריר': {
    he: 'חומר לח וחלקלק שגופם של יצורים חיים מסוימים מייצר.',
    ar: 'مادّة رطبة وزلقة تنتجها أجسام بعض الكائنات الحيّة.'
  },
  'חספוס': {
    he: 'תכונה של משטח שיש בו בליטות ושקעים קטנים והוא אינו חלק.',
    ar: 'صفة لسطح فيه نتوءات وانخفاضات صغيرة وهو غير أملس.'
  },
  'גמישות': {
    he: 'היכולת של חומר להתכופף או לשנות צורה בלי להישבר.',
    ar: 'قدرة المادّة على الانحناء أو تغيّر الشكل من دون أن تنكسر.'
  },
  'דנטיקלים': {
    he: 'קשקשים זעירים הדומים לשיניים ומכסים את עור הכריש. צורתם עשויה לסייע לתנועתו במים.',
    ar: 'حراشف دقيقة تشبه الأسنان وتغطّي جلد القرش. وقد يساعد شكلها على حركته في الماء.'
  },
  'קשקשים עוריים': {
    he: 'קשקשים זעירים הדומים לשיניים ומכסים את עור הכריש. צורתם עשויה לסייע לתנועתו במים.',
    ar: 'حراشف دقيقة تشبه الأسنان وتغطّي جلد القرش. وقد يساعد شكلها على حركته في الماء.'
  }
};

/* Canonical term keeps the entry; aliases become forms and are removed as separate entries. */
const MERGE_INTO = {
  'סיבים': 'סיב',
  'רכסים': 'רכס',
  'שכבות': 'שכבה',
  'יונים': 'יון',
  'מינרלים': 'מינרל',
  'גבישים': 'גביש',
  'מקטעים': 'מקטע',
  'דנטיקלים': 'קשקשים עוריים',
  'רקמות': 'רקמה'
};

const EXTRA_ALIAS_FORMS = {
  'סיב': { he: ['סיב', 'הסיב', 'סיבים', 'הסיבים'], ar: ['ليف', 'الليف', 'ألياف', 'الألياف'] },
  'רכס': { he: ['רכס', 'הרכס', 'רכסים', 'הרכסים'], ar: ['نتوء', 'النتوء', 'نتوءات', 'النتوءات', 'النتوء الطولي'] },
  'שכבה': { he: ['שכבה', 'השכבה', 'שכבות', 'השכבות'], ar: ['طبقة', 'الطبقة', 'طبقات', 'الطبقات'] },
  'יון': { he: ['יון', 'היון', 'יונים', 'היונים'], ar: ['أيون', 'الأيون', 'أيونات', 'الأيونات'] },
  'מינרל': { he: ['מינרל', 'המינרל', 'מינרלים', 'המינרלים'], ar: ['معدن', 'المعدن', 'معادن', 'المعادن'] },
  'גביש': { he: ['גביש', 'הגביש', 'גבישים', 'הגבישים'], ar: ['بلورة', 'البلورة', 'بلورات', 'البلورات'] },
  'מקטע': { he: ['מקטע', 'המקטע', 'מקטעים', 'המקטעים'], ar: ['قطاع', 'القطاع', 'قطاعات', 'القطاعات', 'حلقة بنيوية'] },
  'קשקשים עוריים': {
    he: ['קשקשים עוריים', 'הקשקשים העוריים', 'דנטיקלים', 'הדנטיקלים', 'דנטיקל'],
    ar: ['الحراشف الجلدية', 'حراشف جلدية', 'أُسَيْنانات', 'الأُسَيْنانات']
  },
  'רקמה': { he: ['רקמה', 'הרקמה', 'רקמות', 'הרקמות'], ar: ['نسيج', 'النسيج', 'أنسجة', 'الأنسجة'] }
};

/* Light pedagogical rewrites for circular / overly dense defs (shared terms only). */
const PEDAGOGY_FIXES = {
  'שחיקה': DEF_FIXES['שחיקה'], /* was circular: used שחיקה in its own def */
  'חיכוך': {
    he: 'כוח שמפריע לתנועה כאשר שני משטחים נוגעים זה בזה.',
    ar: 'قوّة تعيق الحركة عندما يلامس سطحان أحدهما الآخر.'
  },
  'מנגנון': {
    he: 'הדרך שבה משהו פועל ומבצע פעולה מסוימת.',
    ar: 'الطريقة التي يعمل بها شيء ما وينفّذ فعلًا معيّنًا.'
  },
  'מצע': {
    he: 'משטח או חומר שעליו יצור חי נמצא, נע או גדל.',
    ar: 'سطح أو مادّة يوجد عليها كائن حيّ، أو يتحرّك أو ينمو.'
  },
  'אלסטיות': {
    he: 'היכולת של חומר לחזור לצורתו המקורית לאחר שמותחים או לוחצים אותו.',
    ar: 'قدرة المادّة على العودة إلى شكلها الأصلي بعد شدّها أو ضغطها.'
  },
  'רקמה': {
    he: 'קבוצה של תאים בגוף הפועלים יחד ומבצעים תפקיד מסוים.',
    ar: 'مجموعة خلايا في الجسم تعمل معًا وتؤدّي وظيفة معيّنة.'
  },
  'שטח מגע': {
    he: 'גודל האזור שבו שני גופים נוגעים זה בזה.',
    ar: 'حجم المنطقة التي يتلامس فيها جسمان.'
  },
  'מרקם': {
    he: 'הצורה שבה משטח נראה או מרגיש, למשל חלק או מחוספס.',
    ar: 'الهيئة التي يبدو بها السطح أو يُحسّ، مثلًا أملس أو خشن.'
  },
  'ויסות': {
    he: 'התאמה של תהליך כדי לשמור על מצב מתאים, למשל שמירה על חום הגוף.',
    ar: 'ضبط عمليّة للحفاظ على حالة مناسبة، مثل الحفاظ على حرارة الجسم.'
  },
  'מטבוליזם': {
    he: 'כל התהליכים בגוף שבהם חומרים נבנים או מתפרקים ואנרגיה מנוצלת.',
    ar: 'جميع العمليّات في الجسم التي تُبنى فيها الموادّ أو تتحلّل وتُستخدم الطاقة.'
  },
  'חילוף חומרים': {
    he: 'כל התהליכים בגוף שבהם חומרים נבנים או מתפרקים ואנרגיה מנוצלת.',
    ar: 'جميع العمليّات في الجسم التي تُبنى فيها الموادّ أو تتحلّل وتُستخدم الطاقة.'
  },
  'התאמה': {
    he: 'תכונה של יצור חי שמתאימה היטב לתפקיד או לסביבה שבה היא עוזרת.',
    ar: 'صفة لدى كائن حيّ تناسب جيّدًا الوظيفة أو البيئة التي تساعده فيها.'
  },
  'הסתגלות': {
    he: 'שינוי בתכונות או בהתנהגות שעוזר ליצור חי להתמודד עם סביבתו.',
    ar: 'تغيّر في الصفات أو السلوك يساعد الكائن الحيّ على مواجهة بيئته.'
  },
  'הישרדות': {
    he: 'היכולת להישאר בחיים ולהתמודד עם סכנות ואתגרים בסביבה.',
    ar: 'القدرة على البقاء على قيد الحياة ومواجهة الأخطار والتحدّيات في البيئة.'
  }
};

function uniq(arr) {
  return [...new Set((arr || []).filter(Boolean))];
}

function applyDef(entry, def) {
  entry.def = { he: def.he, ar: def.ar };
}

function mergeForms(entry, extraHe = [], extraAr = []) {
  entry.forms = entry.forms || {};
  entry.forms.he = uniq([...(entry.forms.he || []), entry.term.he, ...extraHe]).filter(f => f !== entry.term.he);
  entry.forms.ar = uniq([...(entry.forms.ar || []), entry.term.ar, ...extraAr]).filter(f => f !== entry.term.ar);
  if (!entry.forms.he.length) delete entry.forms.he;
  if (!entry.forms.ar.length) delete entry.forms.ar;
  if (entry.forms && !Object.keys(entry.forms).length) delete entry.forms;
}

function cleanEntry(entry) {
  const out = {
    term: { he: entry.term.he, ar: entry.term.ar },
    def: { he: entry.def.he, ar: entry.def.ar }
  };
  if (entry.forms) {
    const forms = {};
    if (entry.forms.he?.length) forms.he = uniq(entry.forms.he.filter(f => f !== out.term.he));
    if (entry.forms.ar?.length) forms.ar = uniq(entry.forms.ar.filter(f => f !== out.term.ar));
    if (Object.keys(forms).length) out.forms = forms;
  }
  return out;
}

function fixGlossaryList(list) {
  const byHe = new Map();
  let defsFixed = 0;
  let merges = 0;

  for (const raw of list || []) {
    let key = raw.term?.he;
    if (!key) continue;
    const entry = JSON.parse(JSON.stringify(raw));

    /* Redirect aliases to canonical */
    if (MERGE_INTO[key]) {
      const canonKey = MERGE_INTO[key];
      const existing = byHe.get(canonKey);
      if (existing) {
        mergeForms(existing, [key, ...(entry.forms?.he || [])], [...(entry.forms?.ar || []), entry.term.ar]);
        merges++;
        continue;
      }
      /* Canonical missing: rename this alias into canonical */
      entry.term.he = canonKey;
      if (EXTRA_ALIAS_FORMS[canonKey]?.ar?.[0]) entry.term.ar = EXTRA_ALIAS_FORMS[canonKey].ar[0];
      mergeForms(entry, [key, ...(entry.forms?.he || [])], entry.forms?.ar || []);
      key = canonKey;
      merges++;
    }

    if (byHe.has(key)) {
      const existing = byHe.get(key);
      mergeForms(existing, entry.forms?.he || [], entry.forms?.ar || []);
      merges++;
      continue;
    }

    byHe.set(key, entry);
  }

  for (const [key, entry] of byHe) {
    if (EXTRA_ALIAS_FORMS[key]) {
      mergeForms(entry, EXTRA_ALIAS_FORMS[key].he, EXTRA_ALIAS_FORMS[key].ar);
      if (EXTRA_ALIAS_FORMS[key].ar?.[0] && (!entry.term.ar || entry.term.ar === entry.term.he)) {
        entry.term.ar = EXTRA_ALIAS_FORMS[key].ar[0];
      }
    }
    const fix = DEF_FIXES[key] || PEDAGOGY_FIXES[key];
    if (fix && (entry.def?.he !== fix.he || entry.def?.ar !== fix.ar)) {
      applyDef(entry, fix);
      defsFixed++;
    }
  }

  const out = [...byHe.values()].map(cleanEntry);
  out.sort((a, b) => b.term.he.length - a.term.he.length || a.term.he.localeCompare(b.term.he, 'he'));
  return { list: out, defsFixed, merges };
}

function main() {
  const orgFile = load('organisms');
  const bankFile = load('glossary-bank');

  let totalDefs = 0, totalMerges = 0, orgMerges = 0;
  for (const org of orgFile.organisms) {
    const before = (org.glossary || []).length;
    const { list, defsFixed, merges } = fixGlossaryList(org.glossary || []);
    org.glossary = list;
    totalDefs += defsFixed;
    totalMerges += merges;
    orgMerges += Math.max(0, before - list.length);
  }

  const bankFix = fixGlossaryList(bankFile.glossary || []);
  bankFile.glossary = bankFix.list;
  bankFile.note = bankFile.note || 'Shared glossary terms reused across organisms. Organism-specific terms remain only on their records in organisms.json.';

  writeFileSync(join(ROOT, 'data', 'organisms.json'), JSON.stringify(orgFile, null, 2) + '\n');
  writeFileSync(join(ROOT, 'data', 'glossary-bank.json'), JSON.stringify(bankFile, null, 2) + '\n');

  const afterTotal = orgFile.organisms.reduce((n, o) => n + (o.glossary || []).length, 0);
  const afterUnique = new Set(orgFile.organisms.flatMap(o => (o.glossary || []).map(g => g.term.he))).size;

  const report = {
    organisms: orgFile.organisms.length,
    defsFixed: totalDefs + bankFix.defsFixed,
    duplicateSlotsRemoved: orgMerges,
    mergeOps: totalMerges + bankFix.merges,
    afterTotal,
    afterUnique,
    bankSize: bankFile.glossary.length
  };
  console.log(JSON.stringify(report, null, 2));
}

main();
