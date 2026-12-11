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
  const search = node('input', { type: 'search', placeholder: L('שם או בית גידול', 'الاسم أو الموطن') });
  const organismName = selectField(L('בחרו אורגניזם לחקר', 'اختاروا كائنًا حيًا للبحث'), 'organism',
    options, state.organism?.id, id => {
      if (state.organism?.id && state.organism.id !== id) {
        state.needsReview = true;
        review.hidden = false;
      }
      state.organism = organismReference(data, id);
      information(info, data, state);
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
        textField(L('איזו המצאה בהשראת המנגנון יכולה לעזור?', 'ما الاختراع المستوحى من الآلية الذي يمكنه المساعدة؟'),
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
      control(L('חיפוש במאגר', 'البحث في قاعدة البيانات'), search), organismName,
      field('reason', 'מה מיוחד באורגניזם ולמה בחרנו בו?', 'ما الذي يميّز هذا الكائن الحي ولماذا اخترناه؟'),
      hint('מה מיוחד בו? לדוגמה, בחרנו בשממית כי היא מצליחה לטפס על קירות חלקים בלי ליפול.',
        'ما الذي يميّزه؟ مثلًا، اخترنا الوزغة لأنها تستطيع تسلّق الجدران الملساء دون أن تسقط.'),
    ]),
    section('המערכת הביולוגית', 'الجهاز الحيوي', [
      radioField(L('איזו מערכת בחרנו לחקור?', 'أي جهاز اخترنا أن نبحث؟'), 'system', list(systems), state.system, id => {
        state.system = id;
        state.systemLabel = id && systems[id] ? { he: systems[id][0], ar: systems[id][1] } : null;
        otherSystem.hidden = id !== 'other';
        edit();
      }), otherSystem,
    ]),
    section('איך המנגנון פועל בטבע?', 'كيف تعمل الآلية في الطبيعة؟', [
      field('challenge', 'עם איזה אתגר האורגניזם מתמודד בטבע?', 'ما التحدي الذي يواجهه الكائن الحي في الطبيعة؟'),
      field('helps', 'מה המערכת מאפשרת לאורגניזם לעשות?', 'ماذا يتيح الجهاز للكائن الحي أن يفعل؟'),
      field('mechanism', 'איך המנגנון פועל?', 'كيف تعمل الآلية؟'),
      field('advantage', 'איזה יתרון מעניק המנגנון לאורגניזם?', 'ما الميزة التي تمنحها الآلية للكائن الحي؟'),
      hint('מה זז? מה חזק? מה גמיש? מה משתנה? בכף הרגל של השממית יש מבנים זעירים המגדילים את המגע עם המשטח.',
        'ما الذي يتحرّك؟ ما الذي يتميّز بالقوة أو المرونة؟ ما الذي يتغيّر؟ توجد في قدم الوزغة تراكيب دقيقة تزيد مساحة التلامس مع السطح.'),
    ]),
    section('חלקים ותפקידים במערכת', 'أجزاء الجهاز ووظائفها', [
      table, button(L('הוספת חלק', 'إضافة جزء'), () => { state.parts.push({}); drawParts(); edit(); }),
      hint('זהו את החלקים החשובים. לדוגמה, כריות בכף הרגל של שממית מסייעות באחיזה ושערות זעירות מגדילות את המגע.',
        'حدّدوا الأجزاء المهمة. مثلًا، تساعد وسائد قدم الوزغة على الالتصاق، وتزيد الشعيرات الدقيقة مساحة التلامس.'),
    ]),
    section('הרעיון החכם של הטבע', 'الفكرة الذكية في الطبيعة', [
      field('principle', 'איזה עיקרון חכם גילינו במנגנון?', 'ما المبدأ الذكي الذي اكتشفناه في الآلية؟'),
      hint('חשבו למשל על גמישות, יציבות, חוזק, אחיזה, חיסכון באנרגיה, הגנה, זרימה או הסתגלות.',
        'فكّروا مثلًا في المرونة أو الثبات أو القوة أو الالتصاق أو توفير الطاقة أو الحماية أو التدفق أو التكيّف.'),
    ]),
    section('רעיונות להמצאות', 'أفكار لاختراعات', [
      node('p', { textContent: L('בחרו שני תחומים והציעו בעיה ורעיון בכל תחום. תחום שלישי הוא רשות.', 'اختاروا مجالين واقترحوا مشكلة وفكرة في كل مجال. المجال الثالث اختياري.') }),
      ideas, addIdea,
    ]),
    section('בחירת כיוון להמשך', 'اختيار فكرة للمتابعة', [
      direction, field('decisionReason', 'למה בחרנו ברעיון הזה?', 'لماذا اخترنا هذه الفكرة؟'),
    ]),
    section('סיכום קבוצתי', 'ملخّص المجموعة', [
      field('summary', 'מה הדבר החשוב ביותר שלמדנו מהטבע?', 'ما أهم شيء تعلّمناه من الطبيعة؟'),
      field('openQuestion', 'איזו שאלה עדיין מסקרנת אותנו? (רשות)', 'ما السؤال الذي ما زال يثير فضولنا؟ (اختياري)'),
      (() => {
        const recap = node('details', {}, [node('summary', { textContent: L('תצוגת סיכום החקר', 'عرض خلاصة البحث') })]);
        recap.addEventListener('toggle', () => {
          recap.querySelector('p')?.remove();
          if (recap.open) recap.append(node('p', { className: 'research-recap', textContent: [
            pick(state.organism?.name), state.reason, state.systemOther || pick(state.systemLabel),
            state.challenge, state.helps, state.mechanism, state.advantage, state.principle,
            ...(state.parts ?? []).map(part => [part.name, part.role].filter(Boolean).join(' – ')),
            ...(state.ideas ?? []).map(idea => [idea.problem, idea.idea].filter(Boolean).join(' – ')),
            state.decisionReason, state.summary, state.openQuestion,
          ].filter(Boolean).join('\n') }));
        });
        return recap;
      })(),
    ]),
  );
}

export function completeResearch(state) {
  const hasText = value => Boolean(value?.trim());
  return !state.needsReview && Boolean(state.organism?.id && state.system && state.selectedIdea) &&
    (state.system !== 'other' || hasText(state.systemOther)) &&
    ['reason', 'challenge', 'helps', 'mechanism', 'advantage', 'principle',
      'decisionReason', 'summary'].every(key => hasText(state[key])) &&
    state.parts?.some(part => hasText(part.name) && hasText(part.role)) &&
    (() => {
      const completed = (state.ideas ?? []).filter(i => i.area && (i.area !== 'other' || hasText(i.areaOther)) && hasText(i.problem) && hasText(i.idea));
      return new Set(completed.map(i => i.area)).size >= 2 && completed.some(i => i.id === state.selectedIdea);
    })();
}
