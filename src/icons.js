const ICONS = {
  trash: `
    <path class="ico-lid" d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
    <path class="ico-bin" d="M6.5 7l1 12.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7M10 11v6M14 11v6" />
  `,
  scissors: `
    <circle class="ico-ring-a" cx="6" cy="6" r="3" />
    <circle class="ico-ring-b" cx="6" cy="18" r="3" />
    <path class="ico-blade-a" d="M8.5 8.2L20 19" />
    <path class="ico-blade-b" d="M8.5 15.8L20 5" />
  `,
  paste: `
    <path class="ico-board" d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Z" />
    <path class="ico-board" d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
    <path class="ico-sheet" d="M9 12h6M9 16h4" />
  `,
  copy: `
    <rect class="ico-back" x="8" y="8" width="12" height="12" rx="2.5" />
    <path class="ico-front" d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  `,
  sparkles: `
    <path class="ico-spark-main" d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3Z" />
    <path class="ico-spark-sub" d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    <path class="ico-spark-sub" d="M5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16Z" />
  `,
  undo: `
    <path class="ico-arc" d="M4 9h10a5.5 5.5 0 0 1 0 11H10" />
    <path class="ico-head" d="M8 5L4 9l4 4" />
  `,
  save: `
    <path class="ico-tray" d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    <path class="ico-arrow" d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />
  `,
  splitAudio: `
    <path class="ico-wave" d="M3 10v4M6 7v10M9 9v6" />
    <path class="ico-split" d="M13 12h8M17 8l4 4-4 4" />
  `,
  fullscreen: `
    <path class="ico-corner ico-tl" d="M4 9V5a1 1 0 0 1 1-1h4" />
    <path class="ico-corner ico-tr" d="M15 4h4a1 1 0 0 1 1 1v4" />
    <path class="ico-corner ico-br" d="M20 15v4a1 1 0 0 1-1 1h-4" />
    <path class="ico-corner ico-bl" d="M9 20H5a1 1 0 0 1-1-1v-4" />
  `,
  fullscreenExit: `
    <path class="ico-corner ico-tl" d="M9 4v4a1 1 0 0 1-1 1H4" />
    <path class="ico-corner ico-tr" d="M15 4v4a1 1 0 0 0 1 1h4" />
    <path class="ico-corner ico-br" d="M15 20v-4a1 1 0 0 1 1-1h4" />
    <path class="ico-corner ico-bl" d="M9 20v-4a1 1 0 0 0-1-1H4" />
  `,
  play: `
    <path class="ico-tri" d="M7 5.5v13l11-6.5-11-6.5Z" />
  `,
  pause: `
    <rect class="ico-bar-a" x="6" y="5" width="4" height="14" rx="1" />
    <rect class="ico-bar-b" x="14" y="5" width="4" height="14" rx="1" />
  `,
  previous: `
    <path class="ico-bar" d="M5 6v12" />
    <path class="ico-tri" d="M19 6l-9 6 9 6V6Z" />
  `,
  next: `
    <path class="ico-tri" d="M5 6l9 6-9 6V6Z" />
    <path class="ico-bar" d="M19 6v12" />
  `,
  volumeHigh: `
    <path class="ico-speaker" d="M4 10v4h4l5 4V6L8 10H4Z" />
    <path class="ico-wave ico-wave-1" d="M16.5 9.2a4.2 4.2 0 0 1 0 5.6" />
    <path class="ico-wave ico-wave-2" d="M19 6.8a7.5 7.5 0 0 1 0 10.4" />
  `,
  volumeMute: `
    <path class="ico-speaker" d="M4 10v4h4l5 4V6L8 10H4Z" />
    <path class="ico-cross" d="M16.5 9.5l4 5M20.5 9.5l-4 5" />
  `,
  folder: `
    <path class="ico-folder" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
  `,
  folderOpen: `
    <path class="ico-folder-back" d="M3 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v1" />
    <path class="ico-folder-front" d="M3.5 18l2-7h15l-2 7H3.5Z" />
  `,
  filePlus: `
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5" />
    <path class="ico-plus" d="M12 11v6M9 14h6" />
  `,
  video: `
    <rect x="3" y="6" width="13" height="12" rx="2.5" />
    <path class="ico-lens" d="M16 10l5-2.5v9L16 14v-4Z" />
  `,
  videoPlus: `
    <rect x="3" y="6" width="13" height="12" rx="2.5" />
    <path d="M16 10l5-2.5v9L16 14v-4Z" />
    <path class="ico-plus" d="M9.5 9.5v5M7 12h5" />
  `,
  film: `
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4" />
  `,
  music: `
    <path class="ico-note" d="M9 17V6l10-2v11" />
    <circle cx="6.5" cy="17.5" r="2.5" />
    <circle cx="16.5" cy="15.5" r="2.5" />
  `,
  menu: `
    <path class="ico-line-1" d="M4 7h16" />
    <path class="ico-line-2" d="M4 12h16" />
    <path class="ico-line-3" d="M4 17h16" />
  `,
  settings: `
    <circle class="ico-core" cx="12" cy="12" r="3" />
    <path class="ico-gear" d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  `,
  zoomIn: `
    <circle class="ico-lens" cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
    <path class="ico-plus" d="M11 8.5v5M8.5 11h5" />
  `,
  zoomOut: `
    <circle class="ico-lens" cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
    <path d="M8.5 11h5" />
  `,
  lock: `
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path class="ico-shackle" d="M8 11V7.5a4 4 0 0 1 8 0V11" />
  `,
  unlock: `
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path class="ico-shackle" d="M8 11V7.5a4 4 0 0 1 7.6-1.7" />
  `,
  link: `
    <path class="ico-chain-a" d="M10 13.5a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
    <path class="ico-chain-b" d="M14 10.5a4.5 4.5 0 0 0-6.4 0l-2.1 2.1a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
  `,
  unlink: `
    <path class="ico-chain-a" d="M15 8.5l2-2a3.5 3.5 0 0 1 5 5l-2 2" />
    <path class="ico-chain-b" d="M9 15.5l-2 2a3.5 3.5 0 0 1-5-5l2-2" />
    <path d="M8 4v3M4 8h3M16 20v-3M20 16h-3" />
  `,
  arrowLeft: `
    <path class="ico-arrow" d="M19 12H5M11 6l-6 6 6 6" />
  `,
  close: `
    <path class="ico-cross" d="M6 6l12 12M18 6L6 18" />
  `,
  plus: `
    <path class="ico-plus" d="M12 5v14M5 12h14" />
  `,
  chevronUp: `
    <path d="M6 14l6-6 6 6" />
  `,
  chevronDown: `
    <path d="M6 10l6 6 6-6" />
  `,
  chevronRight: `
    <path d="M10 6l6 6-6 6" />
  `,
  alertTriangle: `
    <path d="M12 3.5L2.5 19.5h19L12 3.5Z" />
    <path d="M12 9.5v4.5M12 17h.01" />
  `,
  gauge: `
    <path d="M4.5 16.5a8.5 8.5 0 1 1 15 0" />
    <path class="ico-needle" d="M12 13l4-4" />
    <circle cx="12" cy="13" r="1.2" />
  `,
  fadeIn: `
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M9 15l5-3-5-3v6Z" />
  `,
  fadeOut: `
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M15 9l-5 3 5 3V9Z" />
  `,
  sliders: `
    <path d="M4 7h16M4 12h16M4 17h16" />
    <circle class="ico-knob-1" cx="9" cy="7" r="2" />
    <circle class="ico-knob-2" cx="15" cy="12" r="2" />
    <circle class="ico-knob-3" cx="10" cy="17" r="2" />
  `,
};

export function icon(name, size = 16, extraClass = '') {
  const body = ICONS[name] || '';
  const cls = extraClass ? `h-icon h-icon-${name} ${extraClass}` : `h-icon h-icon-${name}`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.dataset.icon;
    const size = Number(el.dataset.size) || 16;
    const extraClass = el.dataset.iconClass || '';
    el.innerHTML = icon(name, size, extraClass);
  });
}
