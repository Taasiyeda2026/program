import { getLang, pick } from '../core/i18n.js';
import { esc } from '../core/dom.js';
import { mainImage, organismMain, wirePlaceholders } from '../core/media.js';

export const L = (he, ar) => getLang() === 'ar' ? ar : he;

const systems = {
  movement: ['תנועה', 'الحركة'],
  stability: ['שיווי משקל ויציבות', 'التوازن والثبات'],
  defense: ['הגנה', 'الحماية'],
  grip: ['אחיזה והידבקות', 'التمسك والالتصاق'],
  breathing: ['נשימה וחילוף גזים', 'التنفس وتبادل الغازات'],
  temperature: ['ויסות חום', 'تنظيم الحرارة'],
  camouflage: ['הסוואה והתחבאות', 'التمويه والاختباء'],
  communication: ['תקשורת ואיתות', 'التواصل والإشارات'],
  structure: ['מבנה ותמיכה', 'البنية والدعم'],
  other: ['אחרת', 'جهاز آخر'],
};

const challenges = {
  food: ['מציאת מזון', 'العثور على الغذاء'],
  water: ['מציאת מים', 'العثور على الماء'],
  predators: ['התגוננות מטורפים', 'الحماية من المفترسات'],
  climate: ['חום או קור', 'الحر أو البرد'],
  movement: ['תנועה בסביבה', 'الحركة في البيئة'],
  grip: ['אחיזה במשטחים', 'التمسك بالأسطح'],
  camouflage: ['הסוואה', 'التمويه'],
  changing: ['תנאי סביבה משתנים', 'ظروف بيئية متغيرة'],
  other: ['אתגר נוסף', 'تحدٍّ آخر'],
};
const abilities = { ...systems, water: ['איסוף מים', 'جمع الماء'] };
const principles = {
  flexibility: ['גמישות', 'المرونة'],
  stability: ['יציבות', 'الثبات'],
  strength: ['חוזק', 'المتانة'],
  adhesion: ['הידבקות', 'الالتصاق'],
  heat: ['העברת חום', 'انتقال الحرارة'],
  energy: ['חיסכון באנרגיה', 'توفير الطاقة'],
  flow: ['זרימה', 'التدفق'],
  friction: ['חיכוך', 'الاحتكاك'],
  structure: ['מבנה וצורה', 'البنية والشكل'],
  weight: ['חלוקת משקל', 'توزيع الوزن'],
  insulation: ['בידוד חום', 'العزل الحراري'],
  pressure: ['לחץ', 'الضغط'],
  reflection: ['החזרת אור', 'انعكاس الضوء'],
  sensing: ['קליטת מידע', 'استقبال المعلومات'],
  other: ['עיקרון נוסף', 'مبدأ آخر'],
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
  const input = node('textarea', { name, value: target[name] ?? '', maxLength, rows: maxLength <= 100 ? 1 : 2, dir: 'auto' });
  const hint = node('small', { className: 'research-input-limit', hidden: true });
  function showLimit() {
    hint.hidden = input.value.length < maxLength * .9;
    hint.textContent = L(`מגבלת שמירה טכנית: ${input.value.length} מתוך ${maxLength}`,
      `الحد التقني للحفظ: ${input.value.length} من ${maxLength}`);
  }
  input.addEventListener('input', () => {
    target[name] = input.value;
    (target.inputLanguages ??= {})[name] = getLang();
    showLimit();
    edit();
  });
  showLimit();
  const field = control(label, input);
  field.append(hint);
  return field;
}

function selectField(label, name, options, value, change) {
  const select = node('select', { name });
  select.append(new Option(L('בחרו אפשרות', 'اختاروا إجابة'), ''));
  for (const [key, text] of options) select.append(new Option(text, key));
  select.value = value ?? '';
  select.addEventListener('change', () => change(select.value));
  return control(label, select);
}

function radioField(label, name, options, value, change) {
  const group = node('fieldset', { className: 'research-choice-grid' }, [node('legend', { textContent: label })]);
  for (const [key, text] of options) {
    const radio = node('input', { type: 'radio', name, value: key, checked: key === value });
    radio.addEventListener('change', () => { if (radio.checked) change(key); });
    group.append(node('label', {}, [radio, node('span', { textContent: text })]));
  }
  return group;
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
  const habitat = node('p');
  const showHabitat = () => {
    const id = data.byId.get(state.organism?.id)?.habitat;
    habitat.textContent = pick(data.habitatById.get(id)?.name) ||
      L('בחרו אורגניזם כדי לראות את בית הגידול שלו.', 'اختاروا كائنًا حيًا لعرض موطنه.');
  };
  function checks(label, key, choices) {
    const group = node('fieldset', { className: 'research-choice-grid' }, [node('legend', { textContent: label })]);
    const otherKey = key + 'Other';
    function updateLabels() {
      (state.choiceLabels ??= {})[key] = Object.fromEntries(
        ['he', 'ar'].map((lang, i) => [lang, (state[key] ?? []).map(value =>
          value === 'other' ? state[otherKey]?.trim() || choices[value]?.[i] : choices[value]?.[i]
        ).filter(Boolean).join(', ')]));
    }
    const other = textField(L('פרטו את הבחירה הנוספת', 'وضّحوا الاختيار الآخر'), otherKey, state, () => {
      updateLabels();
      edit();
    });
    other.hidden = !(state[key] ?? []).includes('other');
    for (const [id, title] of list(choices)) {
      const input = node('input', { type: 'checkbox', name: key, value: id, checked: (state[key] ?? []).includes(id) });
      input.addEventListener('change', () => {
        const selected = new Set(state[key] ?? []);
        if (input.checked) selected.add(id);
        else selected.delete(id);
        state[key] = [...selected];
        other.hidden = !selected.has('other');
        updateLabels();
        edit();
      });
      group.append(node('label', {}, [input, node('span', { textContent: title })]));
    }
    return node('div', {}, [group, other]);
  }
  showHabitat();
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
  const search = node('input', { type: 'search', placeholder: L('שם או בית גידול', 'الاسم أو الموطن') });
  const organismName = selectField(L('בחרו אורגניזם לחקר', 'اختاروا كائنًا حيًا للبحث'), 'organism',
    options, state.organism?.id, id => {
      if (state.organism?.id && state.organism.id !== id) {
        state.needsReview = true;
        review.hidden = false;
      }
      state.organism = organismReference(data, id);
      information(info, data, state);
      showHabitat();
      edit();
    });
  const organismSelect = organismName.querySelector('select');
  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase(getLang());
    organismSelect.replaceChildren(new Option(L('בחרו אפשרות', 'اختاروا إجابة'), ''));
    for (const [key, name] of options) {
      const organism = data.byId.get(key);
      const habitat = pick(data.habitatById.get(organism.habitat).name);
      if (key === state.organism?.id || [name, habitat, organism.names.scientific].some(
        text => text?.toLocaleLowerCase(getLang()).includes(query)
      )) organismSelect.append(new Option(name, key));
    }
    organismSelect.value = state.organism?.id ?? '';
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

  form.replaceChildren(
    review,
    section('נעים להכיר', 'التعرّف إلى الكائن الحي', [
      control(L('חיפוש במאגר', 'البحث في قاعدة البيانات'), search), organismName,
      field('reason', 'מה מיוחד באורגניזם ולמה בחרנו בו?', 'ما الذي يميّز هذا الكائن الحي ولماذا اخترناه؟'),
      hint('מה מיוחד בו? לדוגמה, בחרנו בשממית כי היא מצליחה לטפס על קירות חלקים בלי ליפול.',
        'ما الذي يميّزه؟ مثلًا، اخترنا الوزغة لأنها تستطيع تسلّق الجدران الملساء دون أن تسقط.'),
    ]),
    section('העולם שלי', 'عالمي', [
      habitat, checks(L('אתגרי הישרדות', 'تحديات البقاء'), 'challenges', challenges),
      field('challenge', 'איך האתגר משפיע על האורגניזם?', 'كيف يؤثر التحدي في الكائن الحي؟'),
    ]),
    section('כוח־העל שלי', 'قدرتي الخارقة', [
      radioField(L('איזו מערכת בחרנו לחקור?', 'أي جهاز اخترنا أن نبحث؟'), 'system', list(systems), state.system, id => {
        state.system = id;
        state.systemLabel = id && systems[id] ? { he: systems[id][0], ar: systems[id][1] } : null;
        otherSystem.hidden = id !== 'other';
        edit();
      }), otherSystem,
      checks(L('מה המערכת מאפשרת?', 'ماذا يتيح الجهاز؟'), 'abilities', abilities),
      field('helps', 'תארו יכולת אחת במילים שלכם', 'صفوا قدرة واحدة بكلماتكم'),
      field('advantage', 'איזה יתרון מעניק המנגנון לאורגניזם?', 'ما الميزة التي تمنحها الآلية للكائن الحي؟'),
    ]),
    section('סוד המנגנון', 'سر الآلية', [
      field('mechanism', 'איך המנגנון פועל?', 'كيف تعمل الآلية؟'),
      table, button(L('הוספת חלק', 'إضافة جزء'), () => { state.parts.push({}); drawParts(); edit(); }),
      hint('זהו את החלקים החשובים. לדוגמה, כריות בכף הרגל של שממית מסייעות באחיזה ושערות זעירות מגדילות את המגע.',
        'حدّدوا الأجزاء المهمة. مثلًا، تساعد وسائد قدم الوزغة على الالتصاق، وتزيد الشعيرات الدقيقة مساحة التلامس.'),
    ]),
    section('המדע שמאחורי הקסם', 'العلم وراء السحر', [
      checks(L('עקרונות מדעיים', 'مبادئ علمية'), 'principles', principles),
      field('principle', 'איזה עיקרון חכם גילינו במנגנון?', 'ما المبدأ الذكي الذي اكتشفناه في الآلية؟'),
      hint('חשבו למשל על גמישות, יציבות, חוזק, אחיזה, חיסכון באנרגיה, הגנה, זרימה או הסתגלות.',
        'فكّروا مثلًا في المرونة أو الثبات أو القوة أو الالتصاق أو توفير الطاقة أو الحماية أو التدفق أو التكيّف.'),
    ]),
  );
  const navigation = node('nav', { className: 'research-steps-nav', ariaLabel: L('שלבי החקר', 'مراحل البحث') });
  form.querySelectorAll('.research-step').forEach((step, index) => {
    step.id = 'research-step-' + (index + 1);
    navigation.append(node('a', { href: '#' + step.id, textContent: (index + 1) + ' · ' + step.querySelector('h2').textContent }));
  });
  form.prepend(navigation);
}

export function missingResearchAnswers(state) {
  const missing = [];
  const require = (answer, he, ar) => { if (!answer) missing.push(L(he, ar)); };
  const hasText = value => Boolean(value?.trim());
  const selectedOrSaved = (key, legacy) => state[key]?.length > 0 ||
    (!Object.hasOwn(state, key) && hasText(state[legacy]));
  require(!state.needsReview, 'בדיקת התשובות לאחר החלפת האורגניזם', 'مراجعة الإجابات بعد تغيير الكائن الحي');
  require(state.organism?.id, 'בחירת אורגניזם', 'اختيار الكائن الحي');
  require(state.system, 'בחירת מערכת לחקר', 'اختيار الجهاز للبحث');
  require(state.system !== 'other' || hasText(state.systemOther), 'שם המערכת האחרת', 'اسم الجهاز الآخر');
  require(selectedOrSaved('challenges', 'challenge'), 'בחירת אתגר הישרדות', 'اختيار تحدّي البقاء');
  require(selectedOrSaved('abilities', 'helps'), 'בחירת יכולת של המערכת', 'اختيار قدرة الجهاز');
  require(selectedOrSaved('principles', 'principle'), 'בחירת עיקרון מדעי', 'اختيار مبدأ علمي');
  require(hasText(state.reason), 'הסבר לבחירת האורגניזם', 'سبب اختيار الكائن الحي');
  require(hasText(state.mechanism), 'תיאור אופן פעולת המנגנון', 'وصف كيفية عمل الآلية');
  require(hasText(state.advantage), 'היתרון שהמנגנון מעניק לאורגניזם', 'الميزة التي تمنحها الآلية للكائن الحي');
  require(hasText(state.principle), 'הסבר העיקרון שנמצא במנגנון', 'شرح المبدأ الذي اكتشفتموه في الآلية');
  require(state.parts?.some(part => hasText(part.name) && hasText(part.role)),
    'שם ותפקיד של לפחות חלק אחד במערכת', 'اسم ووظيفة جزء واحد على الأقل من الجهاز');
  return missing;
}

export function completeResearch(state) {
  return missingResearchAnswers(state).length === 0;
}
