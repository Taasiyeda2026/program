import { getLang, pick } from '../core/i18n.js';
import { esc } from '../core/dom.js';
import { mainImage, organismMain, wirePlaceholders } from '../core/media.js';

export const L = (he, ar) => getLang() === 'ar' ? ar : he;

const systems = {
  movement: ['תנועה', 'الحركة'],
  stability: ['שיווי משקל ויציבות', 'التوازن والثبات'],
  defense: ['הגנה', 'الحماية'],
  grip: ['אחיזה והידבקות', 'الإمساك والالتصاق'],
  breathing: ['נשימה וחילוף גזים', 'التنفس وتبادل الغازات'],
  temperature: ['ויסות חום', 'تنظيم الحرارة'],
  camouflage: ['הסוואה והתחבאות', 'التمويه والاختباء'],
  communication: ['תקשורת ואיתות', 'التواصل والإشارات'],
  structure: ['מבנה ותמיכה', 'البنية والدعم'],
  other: ['אחרת', 'جهاز آخر'],
};

const areas = {
  kitchen: ['מטבח', 'المطبخ'],
  accessibility: ['אנשים עם מוגבלויות', 'الأشخاص ذوو الإعاقة'],
  transportation: ['תחבורה', 'المواصلات'],
  computers: ['מחשבים ואינטרנט', 'الحواسيب والإنترنت'],
  playground: ['רחוב וגן שעשועים', 'الشارع والملعب'],
  school: ['בית הספר', 'المدرسة'],
  home: ['הבית', 'المنزل'],
  hiking: ['טיולים', 'الرحلات'],
  hospital: ['בית חולים', 'المستشفى'],
  older: ['אוכלוסייה מבוגרת', 'كبار السن'],
  emergency: ['משטרה וכיבוי אש', 'الشرطة والإطفاء'],
  factories: ['מפעלים', 'المصانع'],
  other: ['אחר', 'مجال آخر'],
};

function node(tag, props = {}, children = []) {
  const item = Object.assign(document.createElement(tag), props);
  item.append(...children.filter(child => child != null));
  return item;
}

function control(label, input) {
  return node('label', { className: 'research-field' }, [node('span', { textContent: label }), input]);
}

function button(label, action) {
  const item = node('button', { type: 'button', className: 'btn', textContent: label });
  item.addEventListener('click', action);
  return item;
}

function textField(label, name, target, edit, maxLength = 650) {
  const input = node('textarea', { name, value: target[name] ?? '', maxLength, rows: 3, dir: 'auto' });
  input.addEventListener('input', () => { target[name] = input.value; edit(); });
  return control(label, input);
}

function selectField(label, name, options, value, change) {
  const select = node('select', { name });
  select.append(new Option(L('בחרו אפשרות', 'اختاروا إجابة'), ''));
  for (const [key, text] of options) select.append(new Option(text, key));
  select.value = value ?? '';
  select.addEventListener('change', () => change(select.value));
  return control(label, select);
}

function section(he, ar, children) {
  return node('section', { className: 'research-step' }, [node('h2', { textContent: L(he, ar) }), ...children]);
}

function hint(he, ar) {
  return node('details', {}, [
    node('summary', { textContent: L('רמז ודוגמה', 'تلميح ومثال') }),
    node('p', { textContent: L(he, ar) }),
  ]);
}

export function organismReference(data, id) {
  const organism = data.byId.get(id);
  if (!organism) return null;
  return {
    id,
    name: { he: organism.names.he, ar: organism.names.ar },
    habitat: organism.habitat,
    habitatName: data.habitatById.get(organism.habitat).name,
    image: new URL(organismMain(organism), location.href).href,
  };
}

function information(host, data, state) {
  const organism = data.byId.get(state.organism?.id);
  const title = node('h2', { textContent: L('מידע מהמאגר', 'معلومات من قاعدة البيانات') });
  if (!organism) {
    host.replaceChildren(title, node('p', { textContent: L('בחרו אורגניזם כדי לקרוא עליו.', 'اختاروا كائنًا حيًا للقراءة عنه.') }));
    return;
  }
  const picture = node('figure');
  picture.innerHTML = mainImage(organism);
  const habitat = pick(data.habitatById.get(organism.habitat).name);
  const fullPage = node('a', {
    className: 'btn', textContent: L('לדף האורגניזם', 'إلى صفحة الكائن الحي'),
    href: 'organism.html?id=' + encodeURIComponent(organism.id), target: '_blank', rel: 'noopener',
  });
  host.replaceChildren(title, node('h3', { textContent: pick(organism.names) }),
    node('p', { textContent: habitat }), picture, fullPage);
  for (const zone of data.structure.zones) {
    const text = pick(organism.zones[zone.key]);
    if (text) {
      const details = node('details');
      details.innerHTML = `<summary>${esc(pick(zone.label))}</summary><p>${esc(text)}</p>`;
      host.append(details);
    }
  }
  wirePlaceholders(host, data.byId);
}

export function renderQuestions(form, info, data, state, edit) {
  const list = (options) => Object.entries(options).map(([key, names]) => [key, L(...names)]);
  const field = (name, he, ar) => textField(L(he, ar), name, state, edit);
  state.parts ??= [];
  state.ideas ??= [];
  const review = node('div', { className: 'research-review', hidden: !state.needsReview }, [
    node('p', { textContent: L('בחרתם אורגניזם חדש. עברו על התשובות שלכם ובדקו מה מתאים לעדכן.', 'اخترتم كائنًا حيًا جديدًا. راجعوا إجاباتكم وحددوا ما يحتاج إلى تحديث.') }),
    button(L('בדקנו את התשובות', 'راجعنا الإجابات'), () => {
      state.needsReview = false;
      review.hidden = true;
      edit();
    }),
  ]);
  const otherSystem = field('systemOther', 'כתבו איזו מערכת', 'اكتبوا اسم الجهاز');
  otherSystem.hidden = state.system !== 'other';
  const options = data.organisms.map(o => [o.id, pick(o.names) || o.names.scientific || o.id])
    .sort((a, b) => a[1].localeCompare(b[1], getLang()));
  const organismName = selectField(L('האורגניזם שלנו', 'الكائن الحي الذي اخترناه'), 'organism',
    options, state.organism?.id, id => {
      if (state.organism?.id && state.organism.id !== id) {
        state.needsReview = true;
        review.hidden = false;
      }
      state.organism = organismReference(data, id);
      information(info, data, state);
      edit();
    });
  information(info, data, state);

  const table = node('div', { className: 'research-rows' });
  function drawParts() {
    table.replaceChildren(...state.parts.map((part, i) => node('div', { className: 'research-row' }, [
      textField(L('חלק במערכת', 'الجزء في الجهاز'), 'name', part, edit, 100),
      textField(L('מה החלק עושה?', 'ما وظيفة الجزء؟'), 'role', part, edit, 250),
      button(L('הסרת חלק', 'إزالة الجزء'), () => { state.parts.splice(i, 1); drawParts(); edit(); }),
    ])));
  }
  drawParts();

  const ideas = node('div', { className: 'research-rows' });
  const direction = node('div');
  const addIdea = button(L('הוספת תחום', 'إضافة مجال'), () => {
    if (state.ideas.length >= 3) return;
    state.ideas.push({ id: crypto.randomUUID(), area: '', problem: '', idea: '' });
    drawIdeas();
    edit();
  });
  function drawDirection() {
    direction.replaceChildren(selectField(L('הרעיון שנרצה להמשיך איתו', 'الفكرة التي نريد متابعتها'),
      'selectedIdea', state.ideas.filter(i => i.idea?.trim()).map(i => [i.id, i.idea]),
      state.selectedIdea, id => { state.selectedIdea = id; edit(); }));
  }
  function drawIdeas() {
    ideas.replaceChildren(...state.ideas.map((item, i) => {
      const other = textField(L('כתבו את התחום', 'اكتبوا المجال'), 'areaOther', item, edit, 100);
      other.hidden = item.area !== 'other';
      return node('div', { className: 'research-row' }, [
        selectField(L('תחום', 'المجال'), 'area', list(areas), item.area, id => {
          item.area = id;
          other.hidden = id !== 'other';
          edit();
        }),
        other,
        textField(L('איזו בעיה קיימת בתחום הזה?', 'ما المشكلة الموجودة في هذا المجال؟'), 'problem', item, edit, 350),
        textField(L('איזו המצאה בהשראת הטבע יכולה לעזור?', 'ما الاختراع المستوحى من الطبيعة الذي يمكنه المساعدة؟'),
          'idea', item, () => { drawDirection(); edit(); }, 350),
        button(L('הסרת תחום', 'إزالة المجال'), () => {
          state.ideas.splice(i, 1);
          if (state.selectedIdea === item.id) state.selectedIdea = '';
          drawIdeas();
          edit();
        }),
      ]);
    }));
    addIdea.disabled = state.ideas.length >= 3;
    drawDirection();
  }
  drawIdeas();

  form.replaceChildren(
    review,
    section('היכרות עם האורגניזם', 'التعرّف إلى الكائن الحي', [
      organismName, field('reason', 'מה מעניין באורגניזם ולמה בחרתם דווקא בו?', 'ما المثير للاهتمام في الكائن الحي، ولماذا اخترتموه؟'),
    ]),
    section('המערכת הביולוגית', 'الجهاز الحيوي', [
      selectField(L('איזו מערכת נחקור?', 'أي جهاز سنبحث؟'), 'system', list(systems), state.system, id => {
        state.system = id;
        state.systemLabel = id && systems[id] ? { he: systems[id][0], ar: systems[id][1] } : null;
        otherSystem.hidden = id !== 'other';
        edit();
      }), otherSystem,
    ]),
    section('איך המנגנון פועל בטבע?', 'كيف تعمل الآلية في الطبيعة؟', [
      field('challenge', 'עם איזה אתגר האורגניזם מתמודד בטבע?', 'ما التحدي الذي يواجهه الكائن الحي في الطبيعة؟'),
      field('helps', 'איך המערכת עוזרת לאורגניזם?', 'كيف يساعد الجهاز الكائن الحي؟'),
      field('mechanism', 'איך המערכת פועלת?', 'كيف يعمل الجهاز؟'),
      field('advantage', 'למה זה פתרון טוב בטבע?', 'لماذا يُعدّ هذا حلًا جيدًا في الطبيعة؟'),
      hint('חשבו מה קורה לפני הפעולה ומה קורה במהלכה. למשל, כשנוגעים בצמח רגיש, חלק ממנו זז. מה מאפשר את התנועה?',
        'فكّروا فيما يحدث قبل بدء العملية وأثناءها. مثلًا، عند لمس نبات حساس يتحرك جزء منه. ما الذي يتيح هذه الحركة؟'),
    ]),
    section('חלקים ותפקידים במערכת', 'أجزاء الجهاز ووظائفها', [
      table, button(L('הוספת חלק', 'إضافة جزء'), () => { state.parts.push({}); drawParts(); edit(); }),
    ]),
    section('הרעיון החכם של הטבע', 'الفكرة الذكية في الطبيعة', [
      field('principle', 'מה למדנו מהדרך שבה המערכת פועלת בטבע?', 'ماذا تعلّمنا من طريقة عمل الجهاز في الطبيعة؟'),
      hint('חשבו למשל על גמישות, יציבות, חוזק, אחיזה, חיסכון באנרגיה, הגנה, זרימה או הסתגלות.',
        'فكّروا مثلًا في المرونة أو الثبات أو القوة أو الالتصاق أو توفير الطاقة أو الحماية أو التدفق أو التكيّف.'),
    ]),
    section('רעיונות להמצאות', 'أفكار لاختراعات', [
      node('p', { textContent: L('בחרו שניים או שלושה תחומים. בכל תחום הציעו בעיה ורעיון.', 'اختاروا مجالين أو ثلاثة، واكتبوا مشكلةً وفكرةً في كل مجال.') }),
      ideas, addIdea,
    ]),
    section('בחירת כיוון להמשך', 'اختيار فكرة للمتابعة', [
      direction, field('decisionReason', 'למה בחרתם ברעיון הזה?', 'لماذا اخترتم هذه الفكرة؟'),
      field('researchQuestion', 'איזו שאלה מחברת בין המערכת בטבע, הבעיה והפתרון שלכם?',
        'ما السؤال الذي يربط بين الجهاز في الطبيعة والمشكلة والحل الذي اقترحتموه؟'),
    ]),
    section('סיכום קבוצתי', 'ملخّص المجموعة', [
      field('summary', 'מה הדבר החשוב ביותר שלמדתם היום מהטבע?', 'ما أهم شيء تعلّمتموه اليوم من الطبيعة؟'),
      field('openQuestion', 'איזו שאלה עדיין מסקרנת אתכם?', 'ما السؤال الذي ما زال يثير فضولكم؟'),
    ]),
  );
}

export function completeResearch(state) {
  const hasText = value => Boolean(value?.trim());
  return !state.needsReview && Boolean(state.organism?.id && state.system && state.selectedIdea) &&
    (state.system !== 'other' || hasText(state.systemOther)) &&
    ['reason', 'challenge', 'helps', 'mechanism', 'advantage', 'principle',
      'decisionReason', 'researchQuestion', 'summary', 'openQuestion'].every(key => hasText(state[key])) &&
    state.parts?.some(part => hasText(part.name) && hasText(part.role)) &&
    state.ideas?.length >= 2 && new Set(state.ideas.map(i => i.area)).size === state.ideas.length &&
    state.ideas.every(i => i.area && (i.area !== 'other' || hasText(i.areaOther)) &&
      hasText(i.problem) && hasText(i.idea));
}
