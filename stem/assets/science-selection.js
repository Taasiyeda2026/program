(() => {
  'use strict';

  const tracks = {
    courses: 'קורסים ותוכניות העשרה',
    workshops: 'סדנאות מייקרים STEM',
    peak_days: 'ימי שיא במדע וטכנולוגיה',
    camps: 'קייטנות מדע וטכנולוגיה'
  };
  const activityTypes = new Set(['course', 'club', 'peak_day', 'camp']);
  const excludedSources = new Set(['57646', '9545', '53819']);
  const excludedTitles = /אסטרואיד|asteroid|אופק יזמות פרימיום|סודות ויסודות הבינה|השמיים אינם הגבול/i;

  function isExcluded(item) {
    return !item || excludedSources.has(String(item.source_id)) ||
      excludedTitles.test(`${item.display_title || ''} ${item.title || ''}`);
  }

  function isPublishedActivity(item) {
    return item.status === 'published' && Object.hasOwn(tracks, item.track_id) &&
      activityTypes.has(item.item_type) && !isExcluded(item);
  }

  window.SCIENCE_SELECTION = { tracks, isExcluded, isPublishedActivity };
})();
