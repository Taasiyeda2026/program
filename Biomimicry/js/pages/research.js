import { boot, setTitle } from '../core/boot.js';
import { renderHeader, renderScene } from '../core/ui.js';
import { researchWorkspace } from '../core/research-config.js';
import { getLang, setLang } from '../core/i18n.js';
import { L, completeResearch, missingResearchAnswers, organismReference, renderQuestions } from '../components/research-questions.js';

const root = document.getElementById('app');
const posterHub = new URL('biomimicry-elementary/hub/', researchWorkspace.posterApp);
const runtimeUrl = new URL('cloud-runtime.json', researchWorkspace.posterApp);
const preferredOrganism = new URLSearchParams(location.search).get('id');
let client;
let autosave;
let session;
let data;
let activeTab = 'questions';
let saveStatus = 'saved';
let saveError = '';
let view = {};
let requiresReentry = false;

function errorText(error) {
  if (error === 'entry_required') return L('לקוד בן ארבע ספרות צריך גם את הקישור הקבוצתי.', 'أدخلوا رابط المجموعة مع الرمز المكوّن من أربع خانات.');
  if (['denied', 'code', 'invalid'].includes(error)) return L('בדקו את הקוד והקישור או פנו למדריך.', 'تحقّقوا من الرمز والرابط أو توجّهوا إلى المرشد.');
  if (error === 'rate_limit') return L('נסו שוב בעוד כמה דקות.', 'حاولوا مجددًا بعد بضع دقائق.');
  return L('לא הצלחנו להתחבר. בדקו את החיבור ונסו שוב.', 'تعذّر الاتصال. تحقّقوا من الشبكة وحاولوا مجددًا.');
}

function saveLabel() {
  return {
    pending: L('ממתין לשמירה', 'بانتظار الحفظ'),
    saving: L('שומר בענן…', 'جارٍ الحفظ في السحابة…'),
    saved: L('נשמר בענן', 'حُفظ في السحابة'),
    error: saveError === 'denied'
      ? L('החיבור לקבוצה הסתיים. היכנסו שוב כדי לשמור.', 'انتهى اتصال المجموعة. سجّلوا الدخول مجددًا للحفظ.')
      : L('השמירה נכשלה. התשובות עדיין כאן.', 'تعذّر الحفظ. إجاباتكم ما زالت هنا.'),
    conflict: L('מישהו בקבוצה שמר תשובות חדשות. השוו את הגרסאות לפני שמירה.', 'حفظ أحد أفراد المجموعة إجابات جديدة. قارنوا النسختين قبل الحفظ.'),
  }[saveStatus];
}

function updateSave(status, error = '') {
  const saveStatusBefore = saveStatus;
  saveStatus = status;
  saveError = error;
  if (status === 'saved' && saveStatusBefore === 'saving') {
    window.opener?.postMessage({ type: 'group-activity-saved' }, posterHub.origin);
  }
  if (!view.status) return;
  view.status.textContent = saveLabel();
  view.retry.hidden = status !== 'error';
  view.compare.hidden = status !== 'conflict';
  if (status !== 'conflict') view.versions.replaceChildren();
}

async function modules() {
  if (!client) {
    const [project, save] = await Promise.all([
      import(new URL('core/cloud/biomimicry-project.js', researchWorkspace.posterApp)),
      import(new URL('core/cloud/biomimicry-autosave.js', researchWorkspace.posterApp)),
    ]);
    client = { ...project, ...save };
  }
  return client;
}

function login(error = '', reconnect = false) {
  view = {};
  requiresReentry = reconnect;
  const createUrl = new URL('../?mode=cloud&view=create&from=hub', posterHub);
  createUrl.searchParams.set('lang', getLang());
  const label = L('קוד הקבוצה', 'رمز المجموعة');
  root.innerHTML = `<section class="panel research-login"><h1>${L('חוקרים את הטבע', 'نبحث في الطبيعة')}</h1>
    <form><label class="research-field">${label}
      <input name="code" type="password" autocomplete="off" inputmode="numeric" maxlength="6" dir="ltr" required>
    </label><label class="research-field" data-linked hidden>${L('הקישור הקבוצתי לקוד המקוצר', 'رابط المجموعة للرمز المختصر')}
      <input name="link" type="text" autocomplete="off" dir="ltr" spellcheck="false">
    </label>
    <div>
      ${reconnect ? '' : `<a class="btn" href="${createUrl.href}">${L('קבוצה חדשה', 'مجموعة جديدة')}</a>`}
      <button class="btn" type="submit">${L('המשך', 'متابعة')}</button>
    </div>
    <p role="status"></p></form></section>`;
  const form = root.querySelector('form');
  const status = form.querySelector('[role=status]');
  status.textContent = error;
  form.elements.code.addEventListener('input', () => {
    form.querySelector('[data-linked]').hidden = form.elements.code.value.trim().length !== 4;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('button');
    submit.disabled = true;
    try {
      await connect(form.elements.code.value, form.elements.link.value, reconnect);
      form.reset();
    } catch (failure) {
      status.textContent = errorText(failure.message);
    } finally {
      submit.disabled = false;
    }
  });
}

async function connect(code, shortLink, reconnect = false) {
  const lib = await modules();
  const binding = await lib.openBiomimicryProject({ code, shortLink, posterHub, runtimeUrl });
  if (!binding) return false;
  if (reconnect && binding.poster.id !== session.binding.poster.id) {
    await lib.closeBiomimicryProject();
    throw new Error('denied');
  }
  const api = lib.createBiomimicryModuleApi(binding, 'research');
  const [latest, group] = await Promise.all([api.read(), lib.readBiomimicryGroup
    ? lib.readBiomimicryGroup(binding)
    : Promise.resolve(lib.readBiomimicryProposal?.(binding)).then(proposal => ({ proposal }))]);
  const { proposal = {}, members = [] } = group;
  const originalOrganism = typeof proposal.organism === 'string' ? proposal.organism.trim() : '';
  const normalized = value => value?.normalize('NFC').trim().toLocaleLowerCase();
  const matches = originalOrganism ? data.organisms.filter(organism =>
    Object.values(organism.names).some(name => typeof name === 'string' && normalized(name) === normalized(originalOrganism))) : [];
  const proposedOrganism = matches.length === 1 ? organismReference(data, matches[0].id) : null;
  const retained = reconnect ? session.state : null;
  const expected = reconnect ? { revision: autosave.revision } : latest;
  autosave?.dispose();
  session = {
    binding, api, originalOrganism, proposedOrganism, members,
    state: retained ?? { ...latest.state,
      organism: latest.state.organism ?? (Object.hasOwn(latest.state, 'organism') ? null
        : (originalOrganism ? proposedOrganism : organismReference(data, preferredOrganism))),
    },
    status: reconnect ? session.status : latest.status,
  };
  autosave = lib.createProjectAutosave(api, expected, updateSave);
  requiresReentry = false;
  updateSave('saved');
  workspace();
  if (reconnect) {
    autosave.edit(session.state, session.status);
    await autosave.flush();
  }
  return true;
}

function version(host, title, state) {
  const column = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = title;
  const content = document.createElement('p');
  const collect = value => typeof value === 'string' ? [value] : (Array.isArray(value) ? value.flatMap(collect)
    : value && typeof value === 'object' ? Object.entries(value).filter(([key]) => !['id', 'area', 'habitat', 'image'].includes(key))
      .flatMap(([, item]) => collect(item)) : []);
  content.textContent = [
    state.organism?.name?.[getLang()], state.reason, state.systemLabel?.[getLang()], state.systemOther,
    ...collect(state.choiceLabels?.challenges?.[getLang()]), ...collect(state.choiceLabels?.abilities?.[getLang()]), ...collect(state.choiceLabels?.principles?.[getLang()]), state.challenge, state.helps, state.mechanism, state.advantage, ...collect(state.parts), state.principle,
    ...collect(state.ideas), state.decisionReason, state.researchQuestion, state.summary, state.openQuestion,
  ].filter(Boolean).join('\n');
  column.append(heading, content);
  host.append(column);
}

async function compareVersions() {
  const localView = view;
  try {
    const latest = await session.api.read();
    if (localView !== view) return;
    const comparison = document.createElement('div');
    comparison.className = 'research-versions';
    version(comparison, L('התשובות שלכם כאן', 'إجاباتكم هنا'), session.state);
    version(comparison, L('התשובות השמורות בענן', 'الإجابات المحفوظة في السحابة'), latest.state);
    const useCloud = document.createElement('button');
    useCloud.type = 'button';
    useCloud.className = 'btn';
    useCloud.textContent = L('טעינת התשובות מהענן', 'تحميل الإجابات من السحابة');
    useCloud.addEventListener('click', async () => {
      session.state = latest.state;
      session.status = latest.status;
      await autosave.resolve(latest);
      workspace();
    });
    const useHere = document.createElement('button');
    useHere.type = 'button';
    useHere.className = 'btn';
    useHere.textContent = L('שמירת התשובות שלנו כגרסה חדשה', 'حفظ إجاباتنا كنسخة جديدة');
    useHere.addEventListener('click', () => {
      void autosave.resolve(latest, { keepEdits: true });
    });
    view.versions.replaceChildren(comparison, useCloud, useHere);
  } catch {
    view.status.textContent = errorText('network');
  }
}

function setMobileTab(tab) {
  activeTab = tab;
  for (const button of root.querySelectorAll('[role=tab]')) {
    const current = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(current));
    button.tabIndex = current ? 0 : -1;
  }
  root.querySelector('.research-layout').dataset.tab = tab;
}

function workspace() {
  root.innerHTML = `<article class="panel research-workspace">
    <header class="research-heading"><div><h1>${L('מפגש 7 · חוקרים את הטבע', 'اللقاء ٧ · نبحث في الطبيعة')}</h1>
      <p data-group dir="auto"></p><a data-hub rel="noreferrer">${L('מרחב הקבוצה', 'مساحة المجموعة')}</a></div><button class="btn" type="button" data-logout>${L('יציאה מהקבוצה', 'الخروج من المجموعة')}</button></header>
    <nav class="research-process-nav" aria-label="${L('שלבי העבודה', 'مراحل العمل')}" data-process></nav>
    <div class="research-mobile-tabs" role="tablist" aria-label="${L('אזורי חקר', 'أقسام البحث')}">
      <button class="btn" role="tab" id="questions-tab" aria-controls="research-questions" type="button" data-tab="questions">${L('שאלות חקר', 'أسئلة البحث')}</button>
      <button class="btn" role="tab" id="information-tab" aria-controls="research-info" type="button" data-tab="info">${L('מידע מהמאגר', 'معلومات من قاعدة البيانات')}</button>
    </div>
    <div class="research-status">
      <p role="status"></p><button class="btn" type="button" data-retry hidden>${L('ניסיון חוזר', 'إعادة المحاولة')}</button>
      <button class="btn" type="button" data-compare hidden>${L('השוואת תשובות', 'مقارنة الإجابات')}</button>
      <div data-versions></div>
    </div>
    <div class="research-layout">
      <section id="research-questions" aria-labelledby="questions-tab">
        <p data-proposed-organism hidden></p><div data-questions></div>
        <p data-complete-status role="status"></p>
        <div class="research-actions">
          <button class="btn" type="button" data-complete>${L('סיימנו את חקר הטבע', 'أنهينا بحث الطبيعة')}</button>
          <a class="btn" data-next rel="noreferrer">${L('לאפיון מוצר', 'إلى توصيف المنتج')}</a>
        </div>
      </section>
      <aside id="research-info" aria-labelledby="information-tab"></aside>
    </div>
  </article>`;
  const at = selector => root.querySelector(selector);
  view = { status: at('.research-status [role=status]'), retry: at('[data-retry]'),
    compare: at('[data-compare]'), versions: at('[data-versions]') };
  at('[data-group]').textContent = session.members.join(', ') || session.binding.poster.title || '';
  updateSave(saveStatus, saveError);
  for (const tab of root.querySelectorAll('[role=tab]')) {
    tab.addEventListener('click', () => setMobileTab(tab.dataset.tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const target = event.key === 'Home' ? 'questions' : event.key === 'End' ? 'info'
        : tab.dataset.tab === 'questions' ? 'info' : 'questions';
      setMobileTab(target);
      at(`[data-tab="${target}"]`).focus();
    });
  }
  setMobileTab(activeTab);
  function edit() {
    if (session.status === 'not_started' || !completeResearch(session.state)) session.status = 'in_progress';
    if (session.status !== 'completed') at('[data-complete-status]').textContent = '';
    autosave.edit(session.state, session.status);
  }
  const proposed = at('[data-proposed-organism]');
  if (session.originalOrganism && !session.proposedOrganism) {
    proposed.hidden = false;
    proposed.textContent = L(
      `מקור ההשראה בהצעה, ״${session.originalOrganism}״, אינו מזוהה במאגר. בחרו בעצמכם את האורגניזם שתחקור הקבוצה.`,
      `مصدر الإلهام في الفكرة «${session.originalOrganism}» غير محدّد في قاعدة البيانات. اختاروا بأنفسكم الكائن الحي الذي ستبحثه المجموعة.`);
  }
  renderQuestions(at('[data-questions]'), at('#research-info'), data, session.state, edit);
  view.retry.addEventListener('click', () => {
    if (saveError === 'denied') login(saveLabel(), true);
    else void autosave.flush();
  });
  view.compare.addEventListener('click', compareVersions);
  const completeStatus = at('[data-complete-status]');
  if (session.status === 'completed') completeStatus.textContent = L('מפגש החקר הושלם', 'اكتمل لقاء البحث');
  at('[data-complete]').addEventListener('click', async () => {
    const missing = missingResearchAnswers(session.state);
    if (missing.length) {
      completeStatus.textContent = L('חסר להשלמה: ', 'المطلوب للإكمال: ') + missing.join(' · ');
      return;
    }
    session.status = 'completed';
    autosave.edit(session.state, 'completed');
    if (await autosave.flush()) completeStatus.textContent = L('מפגש החקר הושלם', 'اكتمل لقاء البحث');
  });
  at('[data-logout]').addEventListener('click', async () => {
    if (!await autosave.flush() && !window.confirm(L('יש תשובות שעדיין לא נשמרו. לצאת מהקבוצה?', 'بعض الإجابات لم تُحفظ بعد. هل تريدون الخروج من المجموعة؟'))) return;
    autosave.dispose();
    session = null;
    login();
    await client.closeBiomimicryProject();
  });
  async function leave(event) {
    event.preventDefault();
    const href = event.currentTarget.href;
    if (client.navigateProject) return client.navigateProject(href, () => autosave.flush());
    if (await autosave.flush()) location.assign(href);
  }
  at('[data-hub]').href = client.posterWorkspaceUrl(posterHub, getLang(), 'hub');
  at('[data-hub]').addEventListener('click', leave);
  const process = at('[data-process]');
  const processLabels = [
    ['research','שאלות חקר','أسئلة البحث'], ['prompt','פרומפט','الموجّه'],
    ['poster','פוסטר חקר','ملصق البحث'], ['pitch','פיץ׳','العرض الموجز'],
    ['presentation','פרזנטציה','عرض الشرائح'],
  ];
  for (const [id,he,ar] of processLabels) {
    const link = document.createElement('a');
    link.textContent = L(he,ar);
    if (id === 'research') { link.href = location.href; link.setAttribute('aria-current','page'); link.addEventListener('click', event => event.preventDefault()); }
    else {
      link.href = client.posterWorkspaceUrl(posterHub, getLang(), id);
      link.addEventListener('click', leave);
    }
    process.append(link);
  }
  const next = at('[data-next]');
  next.href = client.posterWorkspaceUrl(posterHub, getLang());
  next.addEventListener('click', leave);
}

const requestedLanguage = new URLSearchParams(location.search).get('lang');
if (['he', 'ar'].includes(requestedLanguage)) setLang(requestedLanguage);

boot(async source => {
  data = source;
  setTitle(L('חוקרים את הטבע', 'نبحث في الطبيعة'));
  renderHeader(data, { current: 'research' });
  renderScene(null);
  if (!researchWorkspace.enabled) {
    root.textContent = L('שאלות החקר ייפתחו בהמשך.', 'ستتاح أسئلة البحث لاحقًا.');
    return;
  }
  if (requiresReentry) {
    login('', true);
    return;
  }
  if (session) {
    workspace();
    return;
  }
  try {
    if (!await connect()) {
      // Start on the poster origin so the research tab inherits the same
      // authenticated workspace when it returns to product definition.
      const hub = new URL(posterHub);
      hub.search = new URLSearchParams({ mode: 'cloud', lang: getLang() });
      if (data.byId.has(preferredOrganism)) hub.searchParams.set('organism', preferredOrganism);
      location.replace(hub.href);
    }
  } catch (error) {
    const lib = await modules().catch(() => null);
    if (error.message === 'denied') await lib?.closeBiomimicryProject();
    login(errorText(error.message));
  }
});

window.addEventListener('poster:session-idle', event => {
  if (!session) return;
  event.preventDefault();
  void (async () => {
    await autosave.flush();
    if (autosave.dirty) {
      login(L('החיבור לקבוצה הסתיים. היכנסו שוב כדי לשמור.', 'انتهى اتصال المجموعة. سجّلوا الدخول مجددًا للحفظ.'), true);
    } else {
      autosave.dispose();
      session = null;
      login();
    }
    await client.closeBiomimicryProject();
  })();
});
window.addEventListener('pagehide', event => {
  if (event.persisted) root.hidden = true;
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  void (async () => {
    try {
      const active = await client?.openBiomimicryProject({ runtimeUrl });
      if (session && active?.poster.id !== session.binding.poster.id) {
        autosave.dispose();
        session = null;
        login();
      }
    } catch {
      autosave?.dispose();
      session = null;
      login();
    } finally {
      root.hidden = false;
    }
  })();
});
