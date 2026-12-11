/* finalize.js — marks components whose "fill" is an accent colour (progress, charts, selected states)
   rather than the card background, and verifies the registry once every component file has loaded. */
(function () {
  'use strict';
  const ADS = window.ADS, R = ADS.registry;
  const ACC = ('nav-steps nav-dots input-checkbox input-checkgroup input-switch input-radio input-slider input-range input-calendar input-rating input-chips ' +
    'shop-size-picker shop-color-picker shop-order-status shop-deal-timer school-streak health-water health-symptoms health-sleep sport-steps sport-rings ' +
    'work-skills work-salary work-pipeline data-progress-bar data-progress-circle data-bar-chart data-hbars data-line-chart data-area-chart data-pie data-donut ' +
    'data-gauge data-metric-spark data-rating-summary data-timeline transit-lines tech-chat').split(' ');
  ACC.forEach((id) => { if (R.defs[id]) R.defs[id].acc = true; else console.warn('acc: unknown component', id); });
  ADS.componentCount = R.list.length;
})();
