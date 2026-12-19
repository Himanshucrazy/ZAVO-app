/* Clean inline SVG icons matching ZAVO stroke style */
(function () {
  const base = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const make = (paths, size) => {
    const attrs = size ? base.replace('width="20" height="20"', `width="${size}" height="${size}"`) : base;
    return `<svg ${attrs}>${paths}</svg>`;
  };

  window.ZavoIcons = {
    home: (s) => make('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>', s),
    search: (s) => make('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
    heart: (s, filled) => {
      const attrs = (s ? base.replace('width="20" height="20"', `width="${s}" height="${s}"`) : base)
        .replace('fill="none"', filled ? 'fill="currentColor"' : 'fill="none"');
      return `<svg ${attrs}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>`;
    },
    bag: (s) => make('<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', s),
    user: (s) => make('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>', s),
    pin: (s) => make('<path d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>', s),
    bell: (s) => make('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/>', s),
    back: (s) => make('<path d="M15 18 9 12l6-6"/>', s),
    arrowRight: (s) => make('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', s),
    chevronRight: (s) => make('<path d="m9 6 6 6-6 6"/>', s),
    chevronDown: (s) => make('<path d="m6 9 6 6 6-6"/>', s),
    plus: (s) => make('<path d="M12 5v14"/><path d="M5 12h14"/>', s),
    minus: (s) => make('<path d="M5 12h14"/>', s),
    close: (s) => make('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', s),
    ticket: (s) => make('<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9Z"/><path d="M14 7v10" stroke-dasharray="2 2"/>', s),
    clock: (s) => make('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s),
    check: (s) => make('<path d="m5 12 5 5L20 7"/>', s),
    checkCircle: (s) => make('<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>', s),
    sliders: (s) => make('<path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h4"/><path d="M12 12h8"/><circle cx="10" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/>', s),
    receipt: (s) => make('<path d="M5 3v18l3-2 2 2 2-2 2 2 2-2 3 2V3l-3 2-2-2-2 2-2-2-2 2-3-2Z"/><path d="M9 9h6"/><path d="M9 13h6"/>', s),
    wallet: (s) => make('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h2"/>', s),
    help: (s) => make('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.5 1.5c0 1.5-2 2-2 3.5"/><path d="M12 17h.01"/>', s),
    settings: (s) => make('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.38 1.26 1 1.51H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>', s),
    trash: (s) => make('<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>', s),
    edit: (s) => make('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', s),
    info: (s) => make('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>', s),
    logout: (s) => make('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>', s),
    truck: (s) => make('<path d="M1 7h13v10H1z"/><path d="M14 10h4l4 4v3h-8z"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18" cy="18.5" r="2"/>', s),
    star: (s) => make('<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17l-5.6 3 1.1-6.1L3 9.5l6.2-.9Z"/>', s),
    shield: (s) => make('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>', s)
  };
})();
