/* Shared page start-up: language, data, header/footer, re-render on language change. */

import { loadData } from './data.js';
import { applyLang, setStrings, onLangChange, t } from './i18n.js';
import { renderFooter, showError } from './ui.js';

export async function boot(render) {
  applyLang();
  let data;
  try {
    data = await loadData();
  } catch (err) {
    showError(err);
    return;
  }
  setStrings(data.ui);
  const run = async () => {
    try {
      await render(data);
      renderFooter();
    } catch (err) {
      showError(err);
    }
  };
  onLangChange(run);
  await run();
}

export function setTitle(...parts) {
  document.title = [...parts.filter(Boolean), t('siteTitle')].join(' · ');
}
