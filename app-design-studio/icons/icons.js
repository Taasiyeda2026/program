/* icons.js — original line-icon set (24x24 grid, stroke based). Drawn for this project, no third-party license.
   ADS.icons[name] = inner SVG markup. Use ADS.icon(name, size) to get a full <svg>. */
(function () {
  'use strict';
  const ADS = (window.ADS = window.ADS || {});
  const I = (ADS.icons = {});
  const add = (names, svg) => { names.split(' ').forEach((n) => { I[n] = svg; }); };

  I.home = '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>';
  I['arrow-right'] = '<path d="M4 12h16M14 6l6 6-6 6"/>';
  I['arrow-left'] = '<path d="M20 12H4M10 6l-6 6 6 6"/>';
  I['chevron-right'] = '<path d="m9 5 7 7-7 7"/>';
  I['chevron-left'] = '<path d="m15 5-7 7 7 7"/>';
  I['chevron-up'] = '<path d="m5 15 7-7 7 7"/>';
  I['chevron-down'] = '<path d="m5 9 7 7 7-7"/>';
  I.menu = '<path d="M4 6h16M4 12h16M4 18h16"/>';
  I.search = '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>';
  I.user = '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-4 4-6 8-6s7.2 2 8 6"/>';
  I.users = '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18.5 14.8c1.7.7 2.7 2.4 3 5.2"/>';
  I.heart = '<path d="M12 20.5s-8.5-5.2-8.5-11A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.5c0 5.8-8.5 11-8.5 11z"/>';
  I.star = '<path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>';
  I.cart = '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.5 12h11l2-8.5H6.2"/>';
  I.bag = '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>';
  I.camera = '<path d="M3 8.5h4l1.8-2.5h6.4L17 8.5h4V19H3z"/><circle cx="12" cy="13.5" r="3.5"/>';
  I.image = '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="1.7"/><path d="m21 16-5-5-9 8.5"/>';
  I.upload = '<path d="M12 16V4.5M7 9l5-5 5 5"/><path d="M4 15.5V20h16v-4.5"/>';
  I.download = '<path d="M12 4v11.5M7 11l5 5 5-5"/><path d="M4 15.5V20h16v-4.5"/>';
  I.plus = '<path d="M12 5v14M5 12h14"/>';
  I.minus = '<path d="M5 12h14"/>';
  I.check = '<path d="m4.5 12.5 5 5 10-11"/>';
  I.close = '<path d="m6 6 12 12M18 6 6 18"/>';
  I.share = '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="6" r="2.6"/><circle cx="17.5" cy="18" r="2.6"/><path d="m8.3 10.8 7-3.6M8.3 13.2l7 3.6"/>';
  I.send = '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>';
  I.save = '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>';
  I.bookmark = '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>';
  I.bell = '<path d="M6 17.5V11a6 6 0 0 1 12 0v6.5l1.5 1.5h-15z"/><path d="M10 21.5h4"/>';
  I.settings = '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>';
  I.calendar = '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>';
  I.clock = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.5l3.5 2"/>';
  I.pin = '<path d="M12 21.5s6.5-6 6.5-11.2a6.5 6.5 0 0 0-13 0C5.5 15.5 12 21.5 12 21.5z"/><circle cx="12" cy="10" r="2.4"/>';
  I.map = '<path d="m3 6.5 6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>';
  I.phone = '<path d="M5 3.5h4l1.6 4.5-2.3 1.4a11 11 0 0 0 6.3 6.3l1.4-2.3 4.5 1.6v4c0 1-1 1.9-2 1.9C10.6 20.9 3.1 13.4 3.1 5.5c0-1 .9-2 1.9-2z"/>';
  I.mail = '<rect x="3" y="5.5" width="18" height="13.5" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/>';
  I.lock = '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>';
  I.eye = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
  I.info = '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.6v.2"/>';
  I.alert = '<path d="M12 3.5 22 20H2z"/><path d="M12 10v4.5M12 17.2v.2"/>';
  I.book = '<path d="M4 4.5h6a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4zM20 4.5h-6a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h6z"/>';
  I.pencil = '<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/><path d="m14 6.5 3.5 3.5"/>';
  I.trash = '<path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6"/>';
  I.filter = '<path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z"/>';
  I.list = '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>';
  I.grid = '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>';
  I['bar-chart'] = '<path d="M4 20.5h16"/><rect x="5.5" y="11" width="3.2" height="9.5" rx=".6"/><rect x="10.5" y="5" width="3.2" height="15.5" rx=".6"/><rect x="15.5" y="14" width="3.2" height="6.5" rx=".6"/>';
  I.pie = '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z"/><path d="M15 3.8a8.5 8.5 0 0 1 5.2 5.2H15z"/>';
  I.trend = '<path d="m3.5 17 5.5-6 4 3.5 7-8"/><path d="M15 6.5h5.5V12"/>';
  I.target = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>';
  I.trophy = '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.2 4.6 3.6 5M16 6h3.5c0 3-1.2 4.6-3.6 5M12 14v4M8.5 20.5h7"/>';
  I.medal = '<circle cx="12" cy="14.5" r="5.5"/><path d="m8.5 10-3-6.5h4L12 8M15.5 10l3-6.5h-4L12 8"/><path d="m12 12.2.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>';
  I.gift = '<rect x="3.5" y="9" width="17" height="4" rx="1"/><path d="M5 13v7.5h14V13M12 9v11.5M12 9S9.8 3.8 7.5 5.2 8.5 9 12 9zm0 0s2.2-5.2 4.5-3.8S15.5 9 12 9z"/>';
  I.tag = '<path d="M3.5 12.2V4.5h7.7l9.3 9.3-7.7 7.7z"/><circle cx="8" cy="9" r="1.3"/>';
  I.percent = '<path d="m19 5-14 14"/><circle cx="7" cy="7" r="2.3"/><circle cx="17" cy="17" r="2.3"/>';
  I.wallet = '<path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M4 7.5V6a1.5 1.5 0 0 1 1.7-1.5L17 5.5"/><circle cx="16" cy="14" r="1.2"/>';
  I.card = '<rect x="2.8" y="5.5" width="18.4" height="13" rx="2.2"/><path d="M2.8 10h18.4M6.5 15h4"/>';
  I.bus = '<rect x="4.5" y="3.5" width="15" height="14.5" rx="3"/><path d="M4.5 11.5h15M8 18v2.5M16 18v2.5"/><circle cx="8" cy="14.7" r=".9"/><circle cx="16" cy="14.7" r=".9"/>';
  I.car = '<path d="M4 16.5V12l2.2-5h11.6l2.2 5v4.5zM4 12h16"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>';
  I.bike = '<circle cx="6" cy="16" r="3.8"/><circle cx="18" cy="16" r="3.8"/><path d="M6 16l4-8h5l3 8M10 8H8M13 12H8.5"/>';
  I.train = '<rect x="5.5" y="3" width="13" height="15" rx="3.5"/><path d="M5.5 11h13M9 21l1.5-3M15 21l-1.5-3"/><circle cx="9" cy="14.5" r=".9"/><circle cx="15" cy="14.5" r=".9"/>';
  I.plane = '<path d="M21 4 3.5 10.5l6 2.2 2.2 6zM9.5 12.7 21 4"/>';
  I.paw = '<circle cx="6.5" cy="10" r="1.9"/><circle cx="10" cy="6" r="1.9"/><circle cx="14" cy="6" r="1.9"/><circle cx="17.5" cy="10" r="1.9"/><path d="M12 11.5c-3 0-5 2.8-5 5 0 1.6 1.3 2.5 2.6 2.5 1.2 0 1.4-.7 2.4-.7s1.2.7 2.4.7c1.3 0 2.6-.9 2.6-2.5 0-2.2-2-5-5-5z"/>';
  I.leaf = '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 14"/><path d="M5 19c2-5 5-8 9-10"/>';
  I.tree = '<path d="M12 21v-6M12 15c-4 0-6-2.5-6-5.2 0-2.2 1.8-4 3.8-4 .5-1.7 1.4-2.8 2.2-2.8s1.7 1.1 2.2 2.8c2 0 3.8 1.8 3.8 4 0 2.700-2 5.200-6 5.200z"/>';
  I.sun = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>';
  I.moon = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
  I.drop = '<path d="M12 3.5s6 6.2 6 11a6 6 0 0 1-12 0c0-4.800 6-11 6-11z"/>';
  I.apple = '<path d="M12 8c-1.800-1.500-6-1.500-6 4.200 0 3.500 2.300 8 4.500 8 .9 0 1-.5 1.500-.5s.6.500 1.500.5c2.200 0 4.500-4.500 4.500-8 0-5.700-4.200-5.700-6-4.200z"/><path d="M12 8c0-2 1-3.500 3-4"/>';
  I.utensils = '<path d="M7 3v8M4.500 3v5a2.500 2.500 0 0 0 5 0V3M7 11v10M17.500 21V3c-2.200 1.200-3.500 4-3.500 7.500h3.500"/>';
  I.coffee = '<path d="M4.500 8.500h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.500 10h1.800a2.200 2.200 0 0 1 0 4.500h-1.800M8 3.500v2.500M12 3.500v2.500"/>';
  I.dumbbell = '<path d="M6.500 8v8M17.500 8v8M3.500 10v4M20.500 10v4M6.500 12h11"/>';
  I.run = '<circle cx="14.500" cy="4.500" r="2"/><path d="m11 8.500-3 3.500 3 1.500v5.500M11 8.500l4 1 2.500 3M11 13.500l-2.500 5.500M13 15l3 4.500"/>';
  I.pulse = '<path d="M2.500 12h4l2.500-6.500L13 18l2.500-6H21.500"/>';
  I.pill = '<rect x="3" y="8.500" width="18" height="7" rx="3.500" transform="rotate(-35 12 12)"/><path d="m9.200 8.100 6.700 7.800"/>';
  I.cross = '<path d="M9.500 3.500h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>';
  I.cpu = '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.500" y="9.500" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>';
  I.bulb = '<path d="M9 17.500h6M10 21h4M8.500 14.500C6.500 13 5.500 11 5.500 9a6.500 6.500 0 0 1 13 0c0 2-1 4-3 5.500-.7.600-1 1.200-1 3h-5c0-1.800-.3-2.400-1-3z"/>';
  I.sparkle = '<path d="M12 3.500c.8 4.500 3.500 7.200 8 8-4.500.8-7.200 3.500-8 8-.8-4.500-3.500-7.200-8-8 4.500-.8 7.200-3.500 8-8z"/><path d="M19 3.500v3M17.500 5h3"/>';
  I.lipstick = '<rect x="8" y="12" width="8" height="8.500" rx="1.200"/><path d="M9 12V9.500h6V12M10 9.500V4l5 2.500v3"/>';
  I.palette = '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.400 0 2-.8 2-1.800 0-1.400-1.600-1.800-1.600-3.200a2 2 0 0 1 2-2H18a3 3 0 0 0 3-3C21 6.800 17 3.500 12 3.500z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7.500" r="1"/><circle cx="14.500" cy="7.500" r="1"/>';
  I.mirror = '<ellipse cx="12" cy="9.500" rx="6" ry="7"/><path d="M12 16.500V21M8.500 21h7"/>';
  I.shirt = '<path d="m8.500 3.500-5.500 3 2.500 4 2.500-1V20.500h8V9.500l2.500 1 2.500-4-5.500-3c-.5 1.500-1.800 2.500-3.500 2.500S9 5 8.500 3.500z"/>';
  I.graduation = '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.500V16c0 1.500 2.700 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>';
  I.briefcase = '<rect x="3" y="7.500" width="18" height="12.500" rx="2"/><path d="M9 7.500V5.500a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 5.500v2M3 13h18"/>';
  I.building = '<path d="M5 20.500V4.500h9v16M14 9.500h5v11M3 20.500h18M8 8h3M8 12h3M8 16h3M16.500 13h.01M16.500 17h.01"/>';
  I.flag = '<path d="M5.500 21V4M5.500 4.500h12l-2.500 4 2.500 4h-12"/>';
  I.play = '<path d="M8 5v14l11-7z"/>';
  I.pause = '<path d="M8 5v14M16 5v14"/>';
  I.video = '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.500 5-3v9l-5-3z"/>';
  I.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>';
  I.music = '<path d="M9 18V5.500l10-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>';
  I.wifi = '<path d="M2.500 9a14 14 0 0 1 19 0M5.500 12.500a9.500 9.500 0 0 1 13 0M8.500 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r=".8"/>';
  I.battery = '<rect x="3" y="8" width="16" height="8.500" rx="2"/><path d="M21.500 11v2.500"/><rect x="5" y="10" width="9" height="4.500" rx=".6"/>';
  I.thumbs = '<path d="M7.500 10.500V20H4V10.500zM7.500 10.500 11 3.500c1.600 0 2.500 1 2.500 2.500v3.500H19a1.500 1.500 0 0 1 1.500 1.800l-1.300 6.500a2 2 0 0 1-2 1.700H7.500"/>';
  I.message = '<path d="M4 5.500h16v11H11l-4.500 4v-4H4z"/><path d="M8 10h8M8 13h5"/>';
  I.shield = '<path d="M12 3 4.500 6v5.500c0 4.500 3.200 8 7.500 9.500 4.300-1.500 7.500-5 7.500-9.500V6z"/><path d="m8.800 12 2.400 2.400 4.200-4.600"/>';
  I.siren = '<path d="M6 19.500v-6a6 6 0 0 1 12 0v6M4 19.500h16M12 3v2M4.500 6.500 6 8M19.500 6.500 18 8M9.500 13.500a2.500 2.500 0 0 1 2.500-2.500"/>';
  I.helmet = '<path d="M3.500 15.500v-3a8.500 8.500 0 0 1 17 0v3z"/><path d="M3.500 15.500h17v2.500h-17zM12 4v5M8 9.500c0-2 1-4 4-5.500"/>';
  I.recycle = '<path d="m8.500 6 2-3.500h3L15.500 6M8.500 6 6 10.500H3.500M8.500 6l-2 1M15.500 6l2.500 4.500h2.500M12 19.500h-5l-3-5 1.800-3M12 19.500h5l3-5-1.800-3M7 19.500l1.300-2.200M17 19.500l-1.300-2.200"/>';
  I.bone = '<path d="M7 5a2.500 2.500 0 0 0-3.500 3.500A2.500 2.500 0 0 0 5.500 12L12 18.500a2.500 2.500 0 0 0 3.500 3.500A2.500 2.500 0 0 0 19 18.500a2.500 2.500 0 0 0 1.500-2.500L12 7.500z" transform="translate(0 -3) scale(1)"/>';
  I.fish = '<path d="M3 12c3-5 8-6 12-3.500l4-2.500v12l-4-2.500C11 18 6 17 3 12z"/><circle cx="9" cy="11" r=".9"/>';
  I.cloud = '<path d="M7 18.500a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 10.500a4 4 0 0 1-.5 8z"/>';
  I.rain = '<path d="M7 15a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 7a4 4 0 0 1-.5 8zM8 18.500l-1 2.500M12 18.500l-1 2.500M16 18.500l-1 2.500"/>';
  I.thermometer = '<path d="M10 14.500V5a2 2 0 0 1 4 0v9.500a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>';
  I.clipboard = '<rect x="5" y="4.500" width="14" height="16.500" rx="2"/><path d="M9 4.500V3h6v1.500M8.500 10h7M8.500 14h7M8.500 17.500h4"/>';
  I['check-circle'] = '<circle cx="12" cy="12" r="8.800"/><path d="m8 12.300 2.800 2.800 5.200-5.600"/>';
  I.refresh = '<path d="M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5"/>';
  I.link = '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1 1M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1-1"/>';
  I.help = '<circle cx="12" cy="12" r="8.800"/><path d="M9.500 9.500a2.600 2.600 0 1 1 3.800 2.300c-.9.500-1.300 1-1.300 2M12 16.700v.2"/>';
  I.flame = '<path d="M12 21a6 6 0 0 1-6-6c0-3.500 2.500-5 3.500-8.500C12 8 13.500 8 14 5c3.200 2.500 4 6 4 10a6 6 0 0 1-6 6z"/><path d="M12 21c-1.800 0-3-1.200-3-3 0-1.800 1.500-2.500 3-5 1.500 2.500 3 3.200 3 5 0 1.800-1.200 3-3 3z"/>';
  I.steps = '<path d="M8 4.500c-2 0-3 2-3 4.500 0 2 1 3 1 5v1.500h4V12c0-3 .5-7.500-2-7.500zM16 9.500c-2.500 0-2 4.500-2 7.500v1.500h4V19c0-2 1-3 1-5 0-2.500-1-4.500-3-4.500z"/><path d="M6 19.500h4M14 21h4"/>';
  I.brain = '<path d="M9.500 4A3 3 0 0 0 6.500 7a3 3 0 0 0-2 5 3 3 0 0 0 2 4.800A3 3 0 0 0 9.500 20c1.400 0 2.500-1 2.500-2.200V5.500C12 4.600 11 4 9.500 4zM14.500 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 4.800 3 3 0 0 1-3 3.200c-1.400 0-2.500-1-2.500-2.200V5.500c0-.9 1-1.500 2.500-1.500z"/>';
  I.robot = '<rect x="4.500" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.500M12 4.500h.01M9 13h.01M15 13h.01M9.500 16.500h5M2.500 12.500v3M21.500 12.500v3"/>';
  I.scissors = '<circle cx="6" cy="6.500" r="2.500"/><circle cx="6" cy="17.500" r="2.500"/><path d="m8 8 12 9M8 16 20 7"/>';
  I.spray = '<rect x="7" y="9.500" width="8" height="11" rx="1.500"/><path d="M9 9.500V6h4v3.500M13 6h3.500M19 4.500h.01M19 7h.01M19 9.500h.01"/>';
  I.flower = '<circle cx="12" cy="10" r="2.200"/><path d="M12 7.800c-1.500-3 1.500-4.500 0-5.300M12 7.800c1.500-3-1.500-4.500 0-5.300M14.200 10c3-1.500 4.500 1.500 5.300 0M9.800 10c-3-1.500-4.500 1.500-5.300 0M12 12.200c0 3-2 4.500-3 5.300M12 12.200c0 3 2 4.500 3 5.300M12 14v7"/>';
  I.face = '<circle cx="12" cy="12" r="8.800"/><path d="M8.500 14.500c1.700 2 5.300 2 7 0M9 9.500h.01M15 9.500h.01"/>';
  I.face2 = '<circle cx="12" cy="12" r="8.800"/><path d="M8.500 15.500h7M9 9.500h.01M15 9.500h.01"/>';
  I.face3 = '<circle cx="12" cy="12" r="8.800"/><path d="M8.500 16c1.700-2 5.300-2 7 0M9 9.500h.01M15 9.500h.01"/>';
  I.layers = '<path d="m12 3.500 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>';
  I.sliders = '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>';
  I.globe = '<circle cx="12" cy="12" r="8.800"/><path d="M3.500 12h17M12 3.200c3 3 3 14.600 0 17.600M12 3.200c-3 3-3 14.600 0 17.600"/>';
  I.zap = '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>';
  I.package = '<path d="m12 3 8.500 4.500v9L12 21l-8.500-4.500v-9z"/><path d="m3.500 7.500 8.500 4.500 8.500-4.500M12 12v9"/>';
  I.truck = '<path d="M2.500 6.500h11v10h-11zM13.500 10h4l3 3v3.500h-7"/><circle cx="7" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>';
  I.store = '<path d="M4 9.500 5.500 4h13L20 9.500M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5 12v8.500h14V12M10 20.500v-5h4v5"/>';
  I.id = '<rect x="3" y="5.500" width="18" height="13" rx="2"/><circle cx="9" cy="11.500" r="2"/><path d="M6 16c.7-1.700 4.300-1.700 5 0M14 10h4M14 13.500h3"/>';
  I.edit = '<path d="M12 20.500h8.500M16 4l4 4L8 20H4v-4z"/>';
  I.copy = '<rect x="8.500" y="8.500" width="12" height="12" rx="2"/><path d="M15.500 8.500V5a1.500 1.500 0 0 0-1.500-1.500H5A1.500 1.500 0 0 0 3.500 5v9A1.500 1.500 0 0 0 5 15.500h3.500"/>';
  I.dots = '<circle cx="5.500" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="18.500" cy="12" r="1.500"/>';
  I.logout = '<path d="M9.500 4.500h-5v15h5M14 8l4.500 4-4.500 4M18.500 12H9"/>';
  I.language = '<path d="M3.500 6h10M8.500 4v2M5.500 6c.5 3.500 3 6.500 6 8M11.500 6c-.5 3.500-3 6.500-6.500 8.500M12 20l4-9.500 4 9.500M13.500 17h5"/>';
  I.sparkles = I.sparkle;
  I.waves = '<path d="M3 8c2 2 4 2 6 0s4-2 6 0 4 2 6 0M3 13c2 2 4 2 6 0s4-2 6 0 4 2 6 0M3 18c2 2 4 2 6 0s4-2 6 0 4 2 6 0"/>';
  I.bed = '<path d="M3.500 18.500V6M3.500 15h17v3.500M20.500 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.500" r="1.800"/>';
  I.smile = I.face;
  I.award = I.medal;
  I.lightning = I.zap;
  I.cube = I.package;
  I.key = '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l2.500 2.500M13.500 9.500 16 12"/>';
  I.crown = '<path d="m3.500 18.500 1.500-10 4.500 4 2.500-6.500 2.500 6.500 4.500-4 1.500 10z"/>';
  I.dog = '<path d="M4.500 8.500 7 5l3 2h4l3-2 2.500 3.500-1.500 4V17a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-4.500z"/><path d="M9.500 12h.01M14.500 12h.01M10.500 16h3"/>';
  I.cat = '<path d="M5 4.500v5a7 7 0 0 0 14 0v-5l-4 2.500H9z"/><path d="M9.500 12h.01M14.500 12h.01M11 15.500l1 .8 1-.8"/>';
  I.egg = '<path d="M12 3.500c3.500 0 6 5.500 6 10a6 6 0 0 1-12 0c0-4.500 2.500-10 6-10z"/>';
  I.carrot = '<path d="m14 7 3 3-7.500 11-5.500-4.500zM14 7c.5-2.500 2-4 4-4M14 7c-2.500-.5-4-2-4-4M14 7c2.500-.5 4 1 5 3"/>';
  I.pizza = '<path d="M3.500 6.500a20 20 0 0 1 17 0L12 21z"/><circle cx="10" cy="9.500" r="1"/><circle cx="14.500" cy="11" r="1"/><circle cx="12" cy="15" r="1"/>';
  I.bottle = '<path d="M10 3h4v3l1.500 2.500V20a1.500 1.500 0 0 1-1.500 1.500h-4A1.500 1.500 0 0 1 8.500 20V8.500L10 6z"/><path d="M8.500 12h7"/>';
  I.crosshair = '<circle cx="12" cy="12" r="7"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>';
  I.timer = '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.500M9.500 3h5M12 3v3"/>';
  I.ruler = '<path d="m4 16.500 12.500-12.500 3.500 3.500L7.500 20z"/><path d="m8 12.500 2 2M11 9.500l1.500 1.500M14 6.500l2 2"/>';

  I.rocket = '<path d="M12 19l-4-4c1-7 7-13 13-12 1 6-5 12-9 16z"/><circle cx="15.5" cy="8.5" r="2"/><path d="m8 10-4 1-2 4 6-.3m6 2.5-.3 5 4-2 1-4M5 18l-3 4 4-2"/>';
  I['credit-card'] = '<rect x="2" y="5" width="20" height="14" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M3 10h18M6 15h5m4 0h3"/>';
  I.images = '<path d="M3 17V5q0-2 2-2h12" fill="none"/><rect x="6" y="6" width="15" height="15" rx="3" fill="currentColor" fill-opacity=".12"/><path d="m7 17 4-4 3 3 2-2 4 4"/><circle cx="16.5" cy="10.5" r="1.4" fill="#eab35c" stroke="none"/>';
  I.laptop = '<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M4 16h16l2 4H2z"/>';
  I.headphones = '<path d="M4 14v-3a8 8 0 1 1 16 0v3"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>';
  I.books = '<rect x="4" y="5" width="15" height="5" rx="1"/><rect x="5" y="10" width="15" height="5" rx="1"/><rect x="3" y="15" width="16" height="5" rx="1"/>';
  I.stethoscope = '<path d="M5 3v5a5 5 0 0 0 10 0V3M10 13v3a5 5 0 0 0 10 0v-1"/><circle cx="20" cy="12" r="3" fill="#82d6df"/><path d="M4 3h3m6 0h3" stroke-width="2.1"/>';
  ADS.iconNames = Object.keys(I);
  // Self-contained dimensional SVGs: no external assets, same rendering in exports.
  const tones = {
    play:['#ffe0cf','#ee8d8f','#b84469'],
    home:['#cff6ff','#3588a6','#164763'],book:['#b9a4fa','#7454c7','#47358f'],graduation:['#9ed0ff','#365c8c','#152744'],
    calendar:['#ffc5b4','#ec614d','#9e3447'],clipboard:['#d1c1ff','#755ad4','#493593'],check:['#9cf2c8','#269c70','#146444'],
    bag:['#fff4b1','#ffb53e','#a8561b'],cart:['#9ce5df','#399b9b','#216d75'],lipstick:['#ffc8db','#d65788','#9b285b'],
    paw:['#ffdb9c','#c98940','#915623'],dog:['#ffdcac','#c99158','#86522c'],cat:['#ffd5aa','#c48c6d','#895541'],
    shield:['#c0f3d9','#3db689','#1a765b'],leaf:['#b3ec9c','#62ab56','#306d3d'],dumbbell:['#b5def9','#4b91bb','#325a93'],
    heart:['#ffb5cb','#e45d91','#ad3569'],star:['#fff2a7','#e7aa32','#a66b19'],trophy:['#fff1a3','#e8ad32','#a36b17'],
    gift:['#ffcfda','#d86b9c','#a13c72'],image:['#a9e5dc','#50a99b','#337a82'],camera:['#d6ddeb','#879bb4','#485d7b'],
    user:['#c7c5ff','#7775cf','#48438e'],users:['#c7c5ff','#7775cf','#48438e'],pin:['#ffb9b7','#dd676a','#a7434d'],
    'bar-chart':['#a8f5fd','#16aac8','#126f99'],clock:['#c7d8ff','#6586cf','#405c99'],folder:['#ffe5a4','#e4ae52','#a97526'],
    palette:['#ffcce2','#a27bd7','#75529f'],search:['#c5dcf7','#7397c2','#3e628e'],bell:['#ffe4a2','#d7a44c','#926923'],
    food:['#ffddad','#db9260','#9f583c'],coffee:['#f1d0b0','#bb8a63','#80573b'],cpu:['#a6e6e0','#3fa29d','#246a71']
  };
  const art={
    target:'<circle cx="11" cy="13" r="9" fill="#e46c95" stroke="#9f4365"/><circle cx="11" cy="13" r="6.4" fill="#fff3f8" stroke="#b84c70"/><circle cx="11" cy="13" r="3.5" fill="#ed8bae" stroke="#c04f73"/><path d="m11 13 8-8 2 .5-1-3.5-2 1-1 2a1 1 0 0 0 1 1" stroke="#f4b54a" stroke-width="2" fill="none"/>',
    users:'<circle cx="5" cy="8" r="3" fill="#b394e9" stroke="#7353b1"/><circle cx="19" cy="8" r="3" fill="#b394e9" stroke="#7353b1"/><path d="M1 19v-3a4 4 0 0 1 8 0v3zm14 0v-3a4 4 0 0 1 8 0v3z" fill="#9064c7" stroke="#7353b1"/><circle cx="12" cy="7" r="4" fill="#7ee3f7" stroke="#2a85b5"/><path d="M6 21v-4a6 6 0 0 1 12 0v4Z" fill="#45b2e1" stroke="#2a85b5"/>',
    laptop:'<rect x="4" y="3" width="16" height="13" rx="2" fill="#588ec5" stroke="#2c5687"/><rect x="6" y="5" width="12" height="9" rx="1" fill="#b7eaff" stroke="none"/><path d="M4 16h16l2 4H2z" fill="#b4bed3" stroke="#536f8c"/><path d="M8 18h8" stroke="#e8f7ff"/>',
    headphones:'<path d="M4 14v-3a8 8 0 1 1 16 0v3" stroke="#6e61b7" stroke-width="3"/><path d="M6 11a6 6 0 1 1 12 0" stroke="#b5a4ea" stroke-width="1"/><rect x="3" y="12" width="5" height="9" rx="2" fill="#8972c6" stroke="#50438f"/><rect x="16" y="12" width="5" height="9" rx="2" fill="#a385dc" stroke="#50438f"/>',
    books:'<path d="M4 7l10-3 7 3-11 4-6-2z" fill="#d8a5e5" stroke="#8b639c"/><path d="M4 11l10-3 7 4-11 4-6-2z" fill="#85bce8" stroke="#4b81b3"/><path d="M3 16l10-3 8 4-11 4-7-3z" fill="#fed179" stroke="#9b7139"/><path d="m4 17 6 2 9-3" stroke="#fff4d9"/>',
    bulb:'<path d="M7 15c-2-2-3-4-3-6a8 8 0 0 1 16 0c0 2-1 4-3 6l-2 3H9z" fill="#f9cc59" stroke="#c18227"/><path d="M7 9a5 5 0 0 1 4-5" stroke="#fff2be" stroke-width="2"/><rect x="8" y="17" width="8" height="4" rx="1" fill="#596c98" stroke="#364972"/><path d="M10 22h4" stroke="#364972" stroke-width="1.6"/>',
    stethoscope:'<path d="M5 3v5a5 5 0 0 0 10 0V3M10 13v3a5 5 0 0 0 10 0v-1" stroke="#264f6f" stroke-width="2.8"/><path d="M5 4v4a5 5 0 0 0 10 0V4M10 14v2a5 5 0 0 0 10 0v-1" stroke="#79c4d8" stroke-width="1.7"/><circle cx="20" cy="12" r="2.6" fill="#b1e6ef" stroke="#317993"/><path d="M4 3h3m6 0h3" stroke="#4a6d8d" stroke-width="2.1"/>',
    trophy:'<path d="M6 5H3v3q0 4 5 5m10-8h3v3q0 4-5 5" stroke="D" stroke-width="2.4"/><path d="M6 3h12v5q0 6-5 7v3h3l2 3H6l2-3h3v-3Q6 14 6 8Z" fill="G" stroke="D"/><path d="M8 5v3q0 3 2 4M8 19h8" stroke="#fff5bc" stroke-width="1.4"/>',
    image:'<rect x="2" y="4" width="20" height="16" rx="3.5" fill="G" stroke="D"/><circle cx="16.8" cy="8.5" r="2.4" fill="#ffe595" stroke="none"/><path d="m3 17 6-6 5 5 3-2 4 4q-1 2-3 2H6q-2 0-3-3Z" fill="#187d82" stroke="none"/><path d="m4 17 5-5 5 5" stroke="#92f0df" stroke-width="1.3"/>',
    play:'<circle cx="12" cy="12" r="9.4" fill="G" stroke="D"/><path d="M10 8.1l6 3.9-6 3.9z" fill="#fff3ee" stroke="none"/><path d="M5 10a7 7 0 0 1 7-5" stroke="#fff5e9" opacity=".75"/>',
    rocket:'<path d="M11 16l-4-4c1-5 7-10 14-10 0 7-5 13-10 14Z" fill="#b3ebf4" stroke="#34648d"/><path d="M15 3l6-1-1 6z" fill="#dd6938" stroke="none"/><circle cx="14.5" cy="8.5" r="2" fill="#367ba3" stroke="#d3f7ff"/><path d="m8 11-5 2-1 3 5-.5m6 0 .5 5 3-1 2-5" fill="#79c6d8" stroke="#367ba3"/><path d="m7 17-4 1-2 5 5-2z" fill="#ffbc49" stroke="none"/>',
    home:'<path d="M3 11.2 12 3l9 8.2v1.9h-2v8H5v-8H3z" fill="G" stroke="D"/><path d="M9 21v-7h6v7" fill="D" stroke="none"/><path d="M4 11.4 12 4l8 7.4" stroke="#fff" opacity=".6" fill="none"/>',
    book:'<path d="M3 5q5-2 9 1v15q-4-3-9-1z" fill="G" stroke="D"/><path d="M21 5q-5-2-9 1v15q4-3 9-1z" fill="G" stroke="D"/><path d="M5 7q4-1 6 1v10q-3-2-6-1zm14 0q-4-1-6 1v10q3-2 6-1z" fill="#fff" stroke="none" opacity=".91"/><path d="M6 10h3m-3 3h3m6-3h3m-3 3h3" stroke="D" opacity=".5"/>',
    graduation:'<path d="M5 11v6q7 5 14 0v-6" fill="G" stroke="D"/><path d="m1 9 11-6 11 6-11 6z" fill="G" stroke="D"/><path d="m12 9 8 3v6" stroke="#eab85e" stroke-width="1.7" fill="none"/><circle cx="20" cy="19" r="1.3" fill="#eab85e" stroke="none"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3" fill="#fff" stroke="D"/><path d="M3 8q0-3 3-3h12q3 0 3 3v3H3z" fill="G" stroke="none"/><path d="M8 3v5m8-5v5" stroke="D" stroke-width="2"/><path d="M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2m3 0h1" stroke="D" opacity=".6"/>',
    bag:'<path d="M5 8h14l2 13H3z" fill="G" stroke="D"/><path d="M8 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="D" stroke-width="2"/><path d="M6 11 5 18" stroke="#fff" opacity=".55"/>',
    heart:'<path d="M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13Z" fill="G" stroke="D"/><path d="M5 8q1-3 4-2" stroke="#fff" opacity=".7" fill="none"/>',
    star:'<path d="m12 2 3.1 6.4 7.1 1-5.1 5 1.2 7.1-6.3-3.4-6.3 3.4 1.2-7.1-5.1-5 7.1-1z" fill="G" stroke="D"/><path d="m12 4-2.5 5.5-5.4.8" stroke="#fff" opacity=".6" fill="none"/>',
    shield:'<path d="M12 2 21 6v7c0 5-5 8-9 10-4-2-9-5-9-10V6z" fill="G" stroke="D"/><path d="m7 12 3.4 3.4 6.5-7" stroke="#fff" stroke-width="2.6" fill="none"/>',
    leaf:'<path d="M3 19C1 6 12 3 22 2c-1 12-5 20-16 19z" fill="G" stroke="D"/><path d="M3 22 17 7M9 16l-1-5m5 1 5 1" fill="none" stroke="#fff" opacity=".75"/>',
    paw:'<path d="M5 18c0-3 4-7 7-7s7 4 7 7-3 4-7 2c-4 2-7 1-7-2z" fill="G" stroke="D"/><ellipse cx="4.5" cy="9" rx="2.6" ry="3.5" fill="G" stroke="D"/><ellipse cx="10" cy="5.5" rx="2.5" ry="3.6" fill="G" stroke="D"/><ellipse cx="15.5" cy="5.5" rx="2.5" ry="3.6" fill="G" stroke="D"/><ellipse cx="20.3" cy="9.5" rx="2.4" ry="3.3" fill="G" stroke="D"/>',
    'bar-chart':'<rect x="3" y="13" width="5" height="9" rx="1.2" fill="G" stroke="D"/><rect x="10" y="8" width="5" height="14" rx="1.2" fill="G" stroke="D"/><rect x="17" y="3" width="5" height="19" rx="1.2" fill="G" stroke="D"/><path d="M5 15v5m7-10v10m7-15v15" stroke="#fff" opacity=".5"/>',
    user:'<circle cx="12" cy="7" r="5" fill="G" stroke="D"/><path d="M3 21v-2c0-4 4-7 9-7s9 3 9 7v2z" fill="G" stroke="D"/><path d="M9 4q-2 1-2 3" stroke="#fff" opacity=".6" fill="none"/>',
    lipstick:'<rect x="7" y="14" width="10" height="8" rx="2" fill="G" stroke="D"/><rect x="8" y="11" width="8" height="4" rx="1" fill="#e4c697" stroke="#a48155"/><path d="M9 11V5l6-3v9z" fill="G" stroke="D"/><path d="M10 6v4" stroke="#fff" opacity=".5"/>',
    dumbbell:'<rect x="6" y="10" width="12" height="4" rx="2" fill="G" stroke="D"/><rect x="2" y="5" width="5" height="14" rx="2" fill="G" stroke="D"/><rect x="17" y="5" width="5" height="14" rx="2" fill="G" stroke="D"/><path d="M4 7v10m15-10v10" stroke="#fff" opacity=".5"/>',
    dog:'<ellipse cx="5" cy="9" rx="3" ry="6" fill="D" stroke="none"/><ellipse cx="19" cy="9" rx="3" ry="6" fill="D" stroke="none"/><rect x="5" y="4" width="14" height="17" rx="6" fill="G" stroke="D"/><ellipse cx="12" cy="16" rx="5" ry="4" fill="#fff1da" stroke="none"/><circle cx="9" cy="10" r="1.2" fill="#493227" stroke="none"/><circle cx="15" cy="10" r="1.2" fill="#493227" stroke="none"/><ellipse cx="12" cy="14" rx="2" ry="1.3" fill="#493227" stroke="none"/>',
    cat:'<path d="m4 3 5 4h6l5-4v11q0 7-8 7t-8-7z" fill="G" stroke="D"/><path d="m6 6 3 3H6m12-3-3 3h3" fill="#f6b5bb" stroke="none"/><circle cx="9" cy="12" r="1.2" fill="#46352e" stroke="none"/><circle cx="15" cy="12" r="1.2" fill="#46352e" stroke="none"/><path d="m10 15 2 2 2-2" fill="none" stroke="D"/>'
  };
  let seq=0;
  ADS.icon = function (name, size, extra) {
    const body=I[name]||I.star, p=tones[name]||['#d9e7fa','#809ac4','#4b6596'];
    const id='adsicon'+(++seq), g='url(#'+id+')';
    size=size||20;
    const defs='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".55" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[2]+'"/></linearGradient></defs>';
    const custom=art[name];
    const shape=custom?custom.replaceAll('fill="G"','fill="'+g+'"').replaceAll('stroke="D"','stroke="'+p[2]+'"').replaceAll('fill="D"','fill="'+p[2]+'"'):'<g transform="translate(0 .7)" stroke="'+p[2]+'" stroke-width="2.7" opacity=".36">'+body+'</g><g stroke="'+g+'" stroke-width="2.4">'+body+'</g><g transform="translate(0 -.45)" stroke="'+p[0]+'" stroke-width=".65" opacity=".8">'+body+'</g>';
    return '<svg class="ico" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'+(extra||'')+'>'+defs+shape+'</svg>';
  };
})();
