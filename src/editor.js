import { setCurrentPath, saveEditProject, getFlatList, setFromTree, setFromFiles } from './playlist.js';
import { icon } from './icons.js';
import { transitionBetweenViews } from './transitions.js';

const $ = (s) => document.querySelector(s);
const FADE_DUR_DEFAULT = 1.5; // segundos padrão de fade
const TIMELINE_MIN_DURATION = 60; // duração mínima da timeline em segundos

// ─── DOM refs ────────────────────────────────────────────────────────────────
const playerView   = $('#player-view');
const editorView   = $('#editor-view');
export function setEditorEnabled() {}

const btnBack      = $('#editor-back');
const btnSave      = $('#editor-save-btn');
const btnUndo      = $('#btn-undo');
const btnStart     = $('#btn-start');
const btnPreview   = $('#btn-preview');
const btnPause     = $('#btn-pause');
const btnPreviewFullscreen = $('#btn-preview-fullscreen');
const editorPreviewPanel   = $('.editor-preview-panel');
const slowmoBadge          = $('#editor-slowmo-badge');
const slowmoVal            = $('#slowmo-val');

// Header & Preview Timecode refs
const editorTimecodeDisplay = $('#editor-timecode-display');
const previewCurrentTime    = $('#preview-current-time');
const inspectorClipBadge    = $('#inspector-clip-badge');

// Left Column: Media Library refs
const editorMediaList        = $('#editor-media-list');
const editorMediaCount       = $('#editor-media-count');
const editorMediaEmpty       = $('#editor-media-empty');
const btnEditorOpenFiles     = $('#btn-editor-open-files');
const btnEditorOpenFolder    = $('#btn-editor-open-folder');

// Middle Toolbar contextual & quick action buttons
const btnCut         = $('#btn-cut');
const btnDeleteClip  = $('#btn-delete-clip');
const btnCopyClip    = $('#btn-copy-clip');
const btnPasteClip   = $('#btn-paste-clip');
const btnAddVideoTop = $('#btn-add-video-top');
const btnAddMp3      = $('#btn-add-mp3');
const btnSplitAudio  = $('#btn-split-audio');
const btnAnimTable   = $('#btn-anim-table');
const btnFadeLink    = $('#btn-fade-link');
const btnZoomIn      = $('#btn-zoom-in');
const btnZoomOut     = $('#btn-zoom-out');
const zoomLevelText  = $('#zoom-level-text');

// Track Header Action buttons (Mute / Lock)
const thMuteVideo = $('#th-mute-video');
const thLockVideo = $('#th-lock-video');
const thMuteAudio = $('#th-mute-audio');
const thLockAudio = $('#th-lock-audio');
const thMuteMp3   = $('#th-mute-mp3');
const thLockMp3   = $('#th-lock-mp3');

// Animation Table panel refs
const animTablePanel   = $('#anim-table-panel');
const animCloseBtn     = $('#anim-close-btn');
const rowFadeIn        = $('#row-fade-in');
const rowFadeOut       = $('#row-fade-out');
const rowZoomAnim      = $('#row-zoom-anim');
const btnToggleFadeIn  = $('#btn-toggle-fade-in');
const btnToggleFadeOut = $('#btn-toggle-fade-out');
const btnToggleZoom    = $('#btn-toggle-zoom');

// In-lane Add (+) buttons
const laneAddVideo = $('#lane-add-video');
const laneAddMp3   = $('#lane-add-mp3');
const laneAddAudio = $('#lane-add-audio');

// Preview Media elements
const editorVideo      = $('#editor-video');
const editorAudio      = $('#editor-audio');        // Tag de áudio MP3
const editorVideoAudio = $('#editor-video-audio');  // Tag de áudio separado
const fadeOverlay      = $('#editor-fade-overlay');

// Track containers
const trackMp3     = $('#track-mp3');
const trackAudio   = $('#track-audio');
const trackFade    = $('#track-fade');
const trackVideo   = $('#track-video');

// Playheads
const playheadMp3   = $('#playhead-mp3');
const playheadAudio = $('#playhead-audio');
const playheadFade  = $('#playhead-fade');
const playheadVideo = $('#playhead-video');

const tracksScroll  = $('#tracks-scroll');
const tracksWrap    = $('#tracks-wrap');
const trackLabels   = $('#track-labels');
const trackTimes    = $('.track-times');
const tlStart       = $('#tl-start');
const tlEnd         = $('#tl-end');
const editorInfo    = $('#editor-info');
const timelineRuler = $('#timeline-ruler');

// Sliders condensados
const previewVol      = $('#preview-vol');
const exportVidVol    = $('#export-vid-vol');
const editorSpeed     = $('#editor-speed');
const speedLbl        = $('#speed-lbl');
const previewVolVal   = $('#preview-vol-val');
const exportVidVal    = $('#export-vid-val');

// Modal export refs
const exportPanel        = $('#export-panel');
const exportPreview      = $('#export-preview');
const exportResolution   = $('#export-resolution');
const exportPath         = $('#export-path');
const exportBrowse       = $('#export-browse');
const exportDuration     = $('#export-duration');
const exportSize         = $('#export-size');
const exportResInfo      = $('#export-res-info');
const exportMode         = $('#export-mode');
const exportCancel       = $('#export-cancel');
const exportSave         = $('#export-save');
const exportClose        = $('#export-close');
const exportProgressWrap = $('#export-progress-wrap');
const exportProgressFill = $('#export-progress-fill');
const exportProgressText = $('#export-progress-text');

// ─── Estado Multi-Clipe Completo ──────────────────────────────────────────────
// Vídeos: [{ id, path, fileUrl, duration, info, trimStart, trimEnd, speed, volume, fade, fadeInDuration, fadeOutDuration, fadeDuration, zoomAnim, timelineStart, trackId }]
let clips = [];
// MP3s: [{ id, path, fileUrl, duration, trimStart, trimEnd, timelineStart, volume }]
let mp3Clips = [];
// Áudios Separados: [{ id, path, fileUrl, duration, trimStart, trimEnd, timelineStart, volume }]
let audioClips = [];

// Faixas de vídeo ordenadas por prioridade (o primeiro no menu tem prioridade mais alta na tela)
let videoTracks = [
  { id: 'v1', name: 'Vídeo 1', badge: 'V1' }
];
let videoTrackCounter = 1;

let selectedClipId = null;
let clipIdCounter  = 0;
let playheadTlTime = 0;

// ─── Estado de Faixas: Mudo & Bloqueado ────────────────────────────────────────
let trackMutes = { video: false, audio: false, mp3: false };
let trackLocks = { video: false, audio: false, mp3: false };

// ─── Estado de Seleção Global ─────────────────────────────────────────────────
// selectedTarget: { type: 'video'|'audio'|'mp3'|'fade', id, extra } | null
let selectedTarget = null;

// ─── Estado Fade (Lados juntos vs separados) ──────────────────────────────────
let fadeSidesLinked = true;

// ─── Clipboard Universal (Ctrl+C e Ctrl+V) ────────────────────────────────────
let clipboardItem = null; // { type: 'video'|'audio'|'mp3', data: {...} }

// ─── Estado preview & zoom ────────────────────────────────────────────────────
let previewActive   = false;
let previewClipIdx  = -1;
let rafId           = null;
let timelineZoom    = 1.0;

// ─── Histórico (Undo) ─────────────────────────────────────────────────────────
let undoStack        = [];
let preDragSnapshot  = null;

// ─── Drag & Async Guards ─────────────────────────────────────────────────────
let dragging  = null;
let dragMoved = false;
let snapGuideEl = null;
let openSessionId = 0;
let isImportingMedia = false;
let livePreviewPending = null;
let livePreviewRaf = null;

// ─── Callbacks ───────────────────────────────────────────────────────────────
let pausePlayerFn = () => {};
let onPlayVideoFn = () => {};

// ═══════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════

function fmt(s) {
  if (!isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

function fmtSize(b) {
  if (!b) return '—';
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

function baseName(p) {
  if (!p) return '';
  const n = p.replace(/\\/g, '/').split('/').pop();
  const d = n.lastIndexOf('.');
  return d > 0 ? n.slice(0, d) : n;
}

function newId() { return ++clipIdCounter; }

function applyTimelineZoom() {
  const baseW = tracksScroll ? tracksScroll.clientWidth || 800 : 800;
  const newW = Math.max(baseW, baseW * timelineZoom);
  if (tracksWrap) tracksWrap.style.width = `${newW}px`;
  if (timelineRuler) timelineRuler.style.width = `${newW}px`;
  if (trackTimes) trackTimes.style.width = `${newW}px`;
  if (zoomLevelText) zoomLevelText.textContent = `${Math.round(timelineZoom * 100)}%`;
  updatePlayheads();
  renderRuler();
}

function setTimelineZoomLevel(newZoom) {
  timelineZoom = Math.max(1.0, Math.min(8.0, newZoom));
  applyTimelineZoom();
}

/** Cria barras de forma de onda (waveform) visual profissional */
function createWaveformBars(barCount = 30) {
  const wrap = document.createElement('div');
  wrap.className = 'clip-waveform-bars';
  const count = Math.max(8, Math.min(120, barCount));
  for (let i = 0; i < count; i++) {
    const bar = document.createElement('span');
    const h = Math.sin(i * 0.4) * 0.35 + Math.cos(i * 0.85) * 0.25 + 0.4;
    bar.style.height = `${Math.max(18, Math.min(95, Math.round(h * 100)))}%`;
    wrap.appendChild(bar);
  }
  return wrap;
}

function updateHeaderTimecodes() {
  const cur = currentPlayheadTl();
  const total = getVideoTotalDuration();
  if (editorTimecodeDisplay) {
    editorTimecodeDisplay.textContent = `${fmt(cur)} / ${fmt(total)}`;
  }
  if (previewCurrentTime) {
    previewCurrentTime.textContent = fmt(cur);
  }
}

// ─── Snapshot & Undo ─────────────────────────────────────────────────────────
function takeSnapshot() {
  return {
    clips: clips.map(c => ({ ...c })),
    mp3Clips: mp3Clips.map(c => ({ ...c })),
    audioClips: audioClips.map(c => ({ ...c })),
    selectedClipId,
    selectedTarget: selectedTarget ? { ...selectedTarget } : null,
    fadeSidesLinked,
    playheadTlTime,
  };
}

function pushUndo() {
  undoStack.push(takeSnapshot());
  if (undoStack.length > 50) undoStack.shift();
}

function undo() {
  if (!undoStack.length) {
    editorInfo.textContent = 'Nada para desfazer.';
    return;
  }
  const snap = undoStack.pop();
  clips            = snap.clips.map(c => ({ ...c }));
  mp3Clips         = snap.mp3Clips.map(c => ({ ...c }));
  audioClips       = snap.audioClips.map(c => ({ ...c }));
  selectedClipId   = snap.selectedClipId;
  selectedTarget   = snap.selectedTarget;
  fadeSidesLinked  = snap.fadeSidesLinked !== false;
  playheadTlTime   = snap.playheadTlTime;

  syncTrackVisibilities();
  updateSpeedDisplay();
  updateFadeLinkButtonUI();
  updateAnimTableUI();
  renderAll();
  applyPreviewVolume();
  updateContextualButtons();
  editorInfo.textContent = 'Desfeito com sucesso.';
}

// ═══════════════════════════════════════════════════════════════════════
// SELEÇÃO EXCLUSIVA POR DUPLO CLIQUE & DESELEÇÃO AO CLICAR FORA
// ═══════════════════════════════════════════════════════════════════════

export function selectTarget(target) {
  selectedTarget = target;
  if (target?.type === 'video') {
    selectedClipId = target.id;
  } else {
    selectedClipId = null;
  }

  // Clipes de vídeo
  (tracksWrap || trackVideo).querySelectorAll('.clip-video').forEach(cEl => {
    cEl.classList.toggle('selected', target?.type === 'video' && cEl.dataset.clipId === String(target.id));
  });

  // Clipes de MP3
  trackMp3.querySelectorAll('.clip-mp3').forEach(cEl => {
    cEl.classList.toggle('selected', target?.type === 'mp3' && cEl.dataset.clipId === String(target.id));
  });

  // Clipes de Áudio
  trackAudio.querySelectorAll('.clip-audio').forEach(cEl => {
    cEl.classList.toggle('selected', target?.type === 'audio' && cEl.dataset.clipId === String(target.id));
  });

  // Blocos de Fade
  trackFade.querySelectorAll('.clip-fade-block').forEach(fEl => {
    const isSel = target?.type === 'fade' &&
                  fEl.dataset.clipId === String(target.clipId) &&
                  fEl.dataset.fadeType === target.fadeType;
    fEl.classList.toggle('selected', isSel);
  });

  // Atualiza o badge do inspector
  if (inspectorClipBadge) {
    if (target?.type === 'video') {
      const clip = getSelectedClip();
      inspectorClipBadge.textContent = clip ? baseName(clip.path) : 'Vídeo';
    } else if (target?.type === 'audio') {
      const clip = getSelectedAudioClip();
      inspectorClipBadge.textContent = clip ? `Áudio: ${baseName(clip.path)}` : 'Áudio';
    } else if (target?.type === 'mp3') {
      const clip = getSelectedMp3Clip();
      inspectorClipBadge.textContent = clip ? `MP3: ${baseName(clip.path)}` : 'MP3';
    } else if (target?.type === 'fade') {
      inspectorClipBadge.textContent = `Fade ${target.fadeType === 'in' ? 'In' : 'Out'}`;
    } else {
      inspectorClipBadge.textContent = 'Nenhum';
    }
  }

  updateSpeedDisplay();
  updateFadeLinkButtonUI();
  updateAnimTableUI();
  updateContextualButtons();
  updateInfo();
  updateHeaderTimecodes();

  if (target?.type === 'video') {
    const clip = getSelectedClip();
    editorInfo.textContent = `Vídeo selecionado: "${baseName(clip?.path)}". Mova, apare as pontas ou aplique animações.`;
    if (animTablePanel) animTablePanel.classList.remove('hidden');
  } else if (target?.type === 'audio') {
    const clip = getSelectedAudioClip();
    editorInfo.textContent = `Áudio selecionado: "${baseName(clip?.path)}". Use Ctrl+C/V para duplicar, mova ou corte.`;
  } else if (target?.type === 'mp3') {
    const clip = getSelectedMp3Clip();
    editorInfo.textContent = `MP3 selecionado: "${baseName(clip?.path)}". Use Ctrl+C/V para duplicar, mova ou corte.`;
  } else if (target?.type === 'fade') {
    editorInfo.textContent = 'Fade selecionado. Arraste a alça para ajustar ou clique em Deletar.';
  }
}

export function clearSelection() {
  selectedTarget = null;
  selectedClipId = null;

  (tracksWrap || trackVideo).querySelectorAll('.clip-video').forEach(cEl => cEl.classList.remove('selected'));
  trackMp3.querySelectorAll('.clip-mp3').forEach(cEl => cEl.classList.remove('selected'));
  trackAudio.querySelectorAll('.clip-audio').forEach(cEl => cEl.classList.remove('selected'));
  trackFade.querySelectorAll('.clip-fade-block').forEach(fEl => fEl.classList.remove('selected'));

  if (inspectorClipBadge) inspectorClipBadge.textContent = 'Nenhum';

  updateSpeedDisplay();
  updateFadeLinkButtonUI();
  updateContextualButtons();
  updateInfo();
  updateHeaderTimecodes();
  editorInfo.textContent = 'Clique em qualquer item da timeline para selecioná-lo e liberar edições.';
}

function updateFadeLinkButtonUI() {
  if (!btnFadeLink) return;
  const sel = getSelectedClip();
  const hasFade = sel && (sel.fade === 'both' || sel.fade === 'in' || sel.fade === 'out');
  if (hasFade && sel.fade === 'both') {
    btnFadeLink.classList.remove('hidden');
    if (fadeSidesLinked) {
      btnFadeLink.className = 'btn btn-sm btn-tool btn-icon-only is-linked';
      btnFadeLink.innerHTML = icon('link', 14);
      btnFadeLink.title = 'Fade: Juntos (ao mover um lado, o outro move junto)';
    } else {
      btnFadeLink.className = 'btn btn-sm btn-tool btn-icon-only is-unlinked';
      btnFadeLink.innerHTML = icon('unlink', 14);
      btnFadeLink.title = 'Fade: Separados (cada lado move de forma independente)';
    }
  } else {
    btnFadeLink.classList.add('hidden');
  }
}

// ═══════════════════════════════════════════════════════════════════════
// CÁLCULOS DE TEMPO DA TIMELINE
// ═══════════════════════════════════════════════════════════════════════

function getClipOutDur(c) {
  if (!c) return 0;
  const spd = c.speed || 1;
  return Math.max(0.01, (c.trimEnd - c.trimStart) / spd);
}

function getClipTlStart(idx) {
  if (idx < 0 || idx >= clips.length) return 0;
  const c = clips[idx];
  if (typeof c.timelineStart === 'number') return c.timelineStart;
  let t = 0;
  for (let i = 0; i < idx; i++) {
    if ((clips[i].trackId || 'v1') === (c.trackId || 'v1')) {
      t += getClipOutDur(clips[i]);
    }
  }
  return t;
}

function getClipTlEnd(idx) {
  if (idx < 0 || idx >= clips.length) return 0;
  return getClipTlStart(idx) + getClipOutDur(clips[idx]);
}

function getVideoTotalDuration() {
  let maxEnd = 0;
  clips.forEach((c, i) => {
    const end = getClipTlEnd(i);
    if (end > maxEnd) maxEnd = end;
  });
  return maxEnd;
}

function getTimelineBaseDuration() {
  let maxEnd = getVideoTotalDuration();
  mp3Clips.forEach(c => {
    const end = (c.timelineStart ?? 0) + getClipOutDur(c);
    if (end > maxEnd) maxEnd = end;
  });
  audioClips.forEach(c => {
    const end = (c.timelineStart ?? 0) + getClipOutDur(c);
    if (end > maxEnd) maxEnd = end;
  });
  return maxEnd > 0 ? Math.max(5, maxEnd * 1.12) : TIMELINE_MIN_DURATION;
}

function currentPlayheadTl() {
  if (!previewActive || previewClipIdx < 0 || previewClipIdx >= clips.length) {
    return playheadTlTime;
  }
  const c = clips[previewClipIdx];
  const localSrc = Math.max(0, editorVideo.currentTime - c.trimStart);
  return getClipTlStart(previewClipIdx) + localSrc / (c.speed || 1);
}

function findClipAt(tlTime) {
  // Percorre as faixas de vídeo na ordem de prioridade (a primeira no menu tem prioridade)
  for (const track of videoTracks) {
    for (let i = 0; i < clips.length; i++) {
      const c = clips[i];
      if ((c.trackId || 'v1') !== track.id) continue;
      const s = getClipTlStart(i);
      const e = getClipTlEnd(i);
      if (tlTime >= s && tlTime < e) {
        return { index: i, localTlTime: tlTime - s, clip: c };
      }
    }
  }
  return null;
}

function getSnapPoints(excludeClipId = null) {
  const pts = [0];
  clips.forEach((c, i) => {
    if (c.id === excludeClipId) return;
    pts.push(getClipTlStart(i));
    pts.push(getClipTlEnd(i));
  });
  mp3Clips.forEach(c => {
    if (c.id === excludeClipId) return;
    const s = c.timelineStart ?? 0;
    pts.push(s);
    pts.push(s + getClipOutDur(c));
  });
  audioClips.forEach(c => {
    if (c.id === excludeClipId) return;
    const s = c.timelineStart ?? 0;
    pts.push(s);
    pts.push(s + getClipOutDur(c));
  });
  return pts;
}

function findSnap(val, threshold, points) {
  for (const pt of points) {
    if (Math.abs(val - pt) <= threshold) {
      showSnapGuide(pt);
      return pt;
    }
  }
  hideSnapGuide();
  return val;
}

function showSnapGuide(tlTime) {
  if (!snapGuideEl) {
    snapGuideEl = document.createElement('div');
    snapGuideEl.className = 'snap-guide';
    tracksWrap.appendChild(snapGuideEl);
  }
  snapGuideEl.style.left = `${pct(tlTime)}%`;
  snapGuideEl.style.display = 'block';
}

function hideSnapGuide() {
  if (snapGuideEl) snapGuideEl.style.display = 'none';
}

function formatRulerTime(seconds, showTenths) {
  if (!showTenths || Math.abs(seconds - Math.round(seconds)) < 0.01) {
    return fmt(seconds);
  }
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

function renderRuler() {
  if (!timelineRuler) return;
  timelineRuler.innerHTML = '';
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return;

  const widthPx = timelineRuler.clientWidth || tracksWrap?.clientWidth || 800;
  const targetTicks = Math.max(4, Math.floor(widthPx / 75));
  const steps = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
  let step = steps[steps.length - 1];
  for (const s of steps) {
    if (baseDur / s <= targetTicks) {
      step = s;
      break;
    }
  }
  const showTenths = step < 1;

  for (let t = 0; t <= baseDur + 0.0001; t += step) {
    const tick = document.createElement('div');
    tick.className = 'ruler-tick';
    tick.style.left = `${(t / baseDur) * 100}%`;
    const label = document.createElement('span');
    label.className = 'ruler-label';
    label.textContent = formatRulerTime(t, showTenths);
    tick.appendChild(label);
    timelineRuler.appendChild(tick);
  }
}

function scheduleLivePreview(clip, srcTime) {
  if (!clip || !editorVideo) return;
  livePreviewPending = { clip, srcTime };
  if (livePreviewRaf) return;
  livePreviewRaf = requestAnimationFrame(() => {
    livePreviewRaf = null;
    const req = livePreviewPending;
    livePreviewPending = null;
    if (!req || previewActive) return;

    const { clip: targetClip, srcTime: rawTime } = req;
    const maxDur = targetClip.duration || editorVideo.duration || 0;
    const clamped = Math.max(0, Math.min(Math.max(0, maxDur - 0.01), rawTime));
    const localSrc = Math.max(0, clamped - (targetClip.trimStart || 0));

    if (editorVideo.getAttribute('data-clip-path') !== targetClip.path) {
      editorVideo.src = targetClip.fileUrl;
      editorVideo.setAttribute('data-clip-path', targetClip.path);
      editorVideo.addEventListener('loadedmetadata', () => {
        editorVideo.currentTime = clamped;
        updateEffectsPreview(targetClip, localSrc);
      }, { once: true });
      editorVideo.load();
    } else if (editorVideo.readyState >= 1) {
      editorVideo.currentTime = clamped;
      updateEffectsPreview(targetClip, localSrc);
    }
  });
}

function syncTimelineRealtime() {
  renderRuler();
  updateTimelabels();
  updateHeaderTimecodes();
  updatePlayheads();
  renderClips();
  renderMp3Track();
  renderAudioTrack();
  renderFadeTrack();
}

// ═══════════════════════════════════════════════════════════════════════
// VISIBILIDADE DAS FAIXAS & CABEÇALHOS (ANIMAÇÕES SUAVES)
// ═══════════════════════════════════════════════════════════════════════

function showTrack(trackEl, labelSelector) {
  if (!trackEl) return;
  trackEl.classList.remove('track-hidden', 'track-removing');
  const lbls = document.querySelectorAll(labelSelector);
  lbls.forEach(lbl => lbl.classList.remove('hidden'));
}

function hideTrackAnimated(trackEl, labelSelector, onHidden = null) {
  if (!trackEl || trackEl.classList.contains('track-hidden')) return;
  trackEl.classList.add('track-removing');
  trackEl.addEventListener('transitionend', () => {
    trackEl.classList.add('track-hidden');
    trackEl.classList.remove('track-removing');
    const lbls = document.querySelectorAll(labelSelector);
    lbls.forEach(lbl => lbl.classList.add('hidden'));
    if (onHidden) onHidden();
  }, { once: true });
}

function syncTrackVisibilities() {
  // Faixa MP3 visível sempre que há vídeo na timeline (botão + fica acessível antes do 1º MP3)
  if (clips.length > 0 || mp3Clips.length > 0) {
    showTrack(trackMp3, '.track-label-mp3, .track-header-mp3');
  } else {
    hideTrackAnimated(trackMp3, '.track-label-mp3, .track-header-mp3');
  }

  if (audioClips.length > 0) {
    showTrack(trackAudio, '.track-label-audio, .track-header-audio');
  } else {
    hideTrackAnimated(trackAudio, '.track-label-audio, .track-header-audio');
  }

  const hasFade = clips.some(c => c.fade && c.fade !== 'none');
  if (hasFade) {
    showTrack(trackFade, '.track-label-fade, .track-header-fade');
  } else {
    hideTrackAnimated(trackFade, '.track-label-fade, .track-header-fade', () => renderFadeTrack());
  }
}

// ═══════════════════════════════════════════════════════════════════════
// RENDERIZAÇÃO DA BIBLIOTECA DE MÍDIAS (PAINEL ESQUERDO)
// ═══════════════════════════════════════════════════════════════════════

export function renderMediaLibrary() {
  const mediaList = getFlatList() || [];
  if (editorMediaCount) editorMediaCount.textContent = String(mediaList.length);
  if (!editorMediaList) return;
  editorMediaList.innerHTML = '';

  if (mediaList.length === 0) {
    if (editorMediaEmpty) editorMediaEmpty.classList.remove('hidden');
    return;
  }
  if (editorMediaEmpty) editorMediaEmpty.classList.add('hidden');

  mediaList.forEach(item => {
    const card = document.createElement('div');
    card.className = 'editor-media-card';
    const isAudio = /\.(mp3|wav|m4a|aac|ogg)$/i.test(item.path);

    card.innerHTML = `
      <div class="media-card-thumb">${icon(isAudio ? 'music' : 'video', 15)}</div>
      <div class="media-card-info">
        <span class="media-card-name" title="${item.name}">${item.name}</span>
        <span class="media-card-meta">${isAudio ? 'Áudio / MP3' : 'Vídeo'}</span>
      </div>
      <button class="media-card-add-btn" title="Adicionar à timeline" aria-label="Adicionar à timeline">${icon('plus', 13)}</button>
    `;

    const importItem = async () => {
      if (isImportingMedia) return;
      isImportingMedia = true;
      try {
        pushUndo();
        if (isAudio) {
          await addMp3FromPath(item.path);
        } else {
          await addClipFromPath(item.path);
        }
      } finally {
        isImportingMedia = false;
      }
    };

    const addBtn = card.querySelector('.media-card-add-btn');
    addBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await importItem();
    });

    card.addEventListener('click', async (e) => {
      if (e.detail > 1) return;
      await importItem();
    });

    editorMediaList.appendChild(card);
  });
}

// ═══════════════════════════════════════════════════════════════════════
// GETTERS & SETTERS DE CLIPES
// ═══════════════════════════════════════════════════════════════════════

function getSelectedClip()      { return clips.find(c => c.id === selectedClipId) || null; }
function getSelectedIndex()     { return clips.findIndex(c => c.id === selectedClipId); }
function getSelectedMp3Clip()   { return mp3Clips.find(c => c.id === selectedTarget?.id) || null; }
function getSelectedAudioClip() { return audioClips.find(c => c.id === selectedTarget?.id) || null; }

function pct(time) {
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return 0;
  return (time / baseDur) * 100;
}

// ═══════════════════════════════════════════════════════════════════════
// TABELA DE ANIMAÇÕES & EFEITOS
// ═══════════════════════════════════════════════════════════════════════

function updateAnimTableUI() {
  const sel = getSelectedClip();
  if (!sel) return;

  const hasIn  = sel.fade === 'in'  || sel.fade === 'both';
  const hasOut = sel.fade === 'out' || sel.fade === 'both';
  const hasZoom = !!sel.zoomAnim;

  if (rowFadeIn) {
    rowFadeIn.classList.toggle('is-active', hasIn);
    if (btnToggleFadeIn) btnToggleFadeIn.textContent = hasIn ? 'Remover' : 'Adicionar';
  }
  if (rowFadeOut) {
    rowFadeOut.classList.toggle('is-active', hasOut);
    if (btnToggleFadeOut) btnToggleFadeOut.textContent = hasOut ? 'Remover' : 'Adicionar';
  }
  if (rowZoomAnim) {
    rowZoomAnim.classList.toggle('is-active', hasZoom);
    if (btnToggleZoom) btnToggleZoom.textContent = hasZoom ? 'Remover' : 'Aplicar';
  }
}

function toggleFadeIn() {
  const sel = getSelectedClip();
  if (!sel) return;
  pushUndo();
  const hasIn = sel.fade === 'in' || sel.fade === 'both';
  if (hasIn) {
    sel.fade = sel.fade === 'both' ? 'out' : 'none';
  } else {
    sel.fade = sel.fade === 'out' ? 'both' : 'in';
  }
  if (!sel.fadeInDuration) sel.fadeInDuration = FADE_DUR_DEFAULT;
  renderAll();
  updateAnimTableUI();
  updateFadeLinkButtonUI();
  editorInfo.textContent = `Fade In ${!hasIn ? 'adicionado' : 'removido'}.`;
}

function toggleFadeOut() {
  const sel = getSelectedClip();
  if (!sel) return;
  pushUndo();
  const hasOut = sel.fade === 'out' || sel.fade === 'both';
  if (hasOut) {
    sel.fade = sel.fade === 'both' ? 'in' : 'none';
  } else {
    sel.fade = sel.fade === 'in' ? 'both' : 'out';
  }
  if (!sel.fadeOutDuration) sel.fadeOutDuration = FADE_DUR_DEFAULT;
  renderAll();
  updateAnimTableUI();
  updateFadeLinkButtonUI();
  editorInfo.textContent = `Fade Out ${!hasOut ? 'adicionado' : 'removido'}.`;
}

function toggleZoomAnim() {
  const sel = getSelectedClip();
  if (!sel) return;
  pushUndo();
  sel.zoomAnim = !sel.zoomAnim;
  renderAll();
  updateAnimTableUI();
  editorInfo.textContent = `Zoom Rápido (+ e -) ${sel.zoomAnim ? 'aplicado' : 'removido'}.`;
}

// ═══════════════════════════════════════════════════════════════════════
// RENDERIZAÇÃO DAS TRILHAS E BOTÕES (+) INLINE
// ═══════════════════════════════════════════════════════════════════════

function renderTrackHeaders() {
  if (!trackLabels) return;
  // Remove cabeçalhos de vídeo anteriores para recriar na ordem de prioridade atual
  trackLabels.querySelectorAll('.track-header-video').forEach(el => el.remove());

  videoTracks.forEach((track, idx) => {
    const box = document.createElement('div');
    box.className = 'track-header-box track-header-video';
    box.dataset.track = track.id;

    const isMuted = !!trackMutes[track.id];
    const isLocked = !!trackLocks[track.id];

    box.innerHTML = `
      <div class="track-header-info">
        <span class="track-badge badge-video">${track.badge}</span>
        <span class="track-name">${track.name}</span>
      </div>
      <div class="track-header-actions">
        <div class="th-reorder-wrap">
          <button class="th-reorder-btn th-move-up" title="Mover para cima (maior prioridade visual)" ${idx === 0 ? 'disabled style="opacity:0.25;cursor:default;"' : ''}>${icon('chevronUp', 10)}</button>
          <button class="th-reorder-btn th-move-down" title="Mover para baixo (menor prioridade visual)" ${idx === videoTracks.length - 1 ? 'disabled style="opacity:0.25;cursor:default;"' : ''}>${icon('chevronDown', 10)}</button>
        </div>
        <button class="th-btn th-mute" title="Mudo / Ativar som do vídeo">${icon(isMuted ? 'volumeMute' : 'volumeHigh', 13)}</button>
        <button class="th-btn th-lock" title="Bloquear / Desbloquear">${icon(isLocked ? 'lock' : 'unlock', 13)}</button>
      </div>
    `;

    box.querySelector('.th-move-up')?.addEventListener('click', (e) => {
      e.stopPropagation();
      moveVideoTrack(track.id, -1);
    });
    box.querySelector('.th-move-down')?.addEventListener('click', (e) => {
      e.stopPropagation();
      moveVideoTrack(track.id, 1);
    });
    box.querySelector('.th-mute')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleVideoTrackMute(track.id);
    });
    box.querySelector('.th-lock')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleVideoTrackLock(track.id);
    });

    trackLabels.appendChild(box);
  });
}

function moveVideoTrack(trackId, direction) {
  const idx = videoTracks.findIndex(t => t.id === trackId);
  if (idx < 0) return;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= videoTracks.length) return;
  pushUndo();
  const [removed] = videoTracks.splice(idx, 1);
  videoTracks.splice(targetIdx, 0, removed);
  renderAll();
  editorInfo.textContent = `Prioridade da faixa "${removed.name}" atualizada (vídeos em primeiro no menu ficam por cima).`;
}

function toggleVideoTrackMute(trackId) {
  trackMutes[trackId] = !trackMutes[trackId];
  renderAll();
  applyPreviewVolume();
}

function toggleVideoTrackLock(trackId) {
  trackLocks[trackId] = !trackLocks[trackId];
  renderAll();
}

// Timeline click (posicionado em escopo global para acesso por renderClips e setupDrag)
function onTimelineClick(e) {
  if (dragMoved) return;

  if (!e.target.closest('.clip') && !e.target.closest('.clip-fade-block') && !e.target.closest('.clip-handle') && !e.target.closest('.lane-add-btn')) {
    clearSelection();
  }

  const rect = (tracksWrap || tracksScroll).getBoundingClientRect();
  const baseDur = getTimelineBaseDuration();
  if (!rect.width || !baseDur) return;

  const tlT = Math.max(0, ((e.clientX - rect.left) / rect.width) * baseDur);
  playheadTlTime = tlT;

  const result = findClipAt(tlT);
  if (result && tlT >= getClipTlStart(result.index) && tlT <= getClipTlEnd(result.index)) {
    seekToClipIdx(result.index, result.localTlTime, tlT);
  } else {
    syncAudiosAtTime(tlT);
    updatePlayheads();
    updateContextualButtons();
  }
}

function renderClips() {
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return;

  // Remove lanes de vídeo anteriores em tracksWrap para recriar na ordem exata de prioridade
  const existingVideoLanes = tracksWrap.querySelectorAll('.lane-video');
  existingVideoLanes.forEach(lane => lane.remove());

  // Renderiza cada faixa de vídeo de acordo com videoTracks
  videoTracks.forEach((track) => {
    const lane = document.createElement('div');
    lane.className = 'track lane-video';
    lane.id = `track-video-${track.id}`;
    lane.dataset.lane = 'video';
    lane.dataset.trackId = track.id;

    // Playhead para esta faixa
    const ph = document.createElement('div');
    ph.className = 'playhead';
    ph.id = `playhead-video-${track.id}`;
    ph.style.left = `${pct(playheadTlTime)}%`;
    lane.appendChild(ph);

    // Botão (+) inline para adicionar clipe a ESTA faixa
    const addBtn = document.createElement('button');
    addBtn.className = 'lane-add-btn';
    addBtn.id = `lane-add-video-${track.id}`;
    addBtn.title = `Adicionar vídeo à faixa ${track.name}`;
    addBtn.innerHTML = icon('plus', 14);
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      addMediaToTrack(track.id);
    });
    lane.appendChild(addBtn);

    let lastEnd = 0;
    const trackClips = clips.filter(c => (c.trackId || 'v1') === track.id);

    trackClips.forEach((clip) => {
      const i = clips.indexOf(clip);
      const tlS = getClipTlStart(i);
      const tlD = getClipOutDur(clip);
      const end = tlS + tlD;
      if (end > lastEnd) lastEnd = end;

      const left = pct(tlS);
      const width = pct(tlD);
      const sel = selectedTarget?.type === 'video' && clip.id === selectedClipId;
      const isDraggingThis = dragging && dragging.clipId === clip.id;

      const el = document.createElement('div');
      el.className = `clip clip-video${sel ? ' selected' : ''}${isDraggingThis ? ' dragging' : ''}`;
      el.dataset.clipId = String(clip.id);
      el.style.cssText = `left:${left}%;width:${width}%;top:2px;height:30px;position:absolute;overflow:hidden;`;

      // Mousedown para selecionar e arrastar imediatamente
      el.addEventListener('mousedown', (e) => {
        if (e.target.closest('.clip-handle')) return;
        if (trackLocks[track.id] || trackLocks.video) {
          editorInfo.textContent = 'Faixa de vídeo bloqueada. Desbloqueie no cabeçalho esquerdo para mover.';
          return;
        }

        // Seleciona com clique único imediatamente
        selectTarget({ type: 'video', id: clip.id });

        preDragSnapshot = takeSnapshot();
        dragging = {
          type: 'v-move',
          clipId: clip.id,
          startX: e.clientX,
          origTimelineStart: clip.timelineStart ?? tlS,
          origBaseDur: getTimelineBaseDuration(),
        };
        dragMoved = false;
        el.classList.add('dragging');
        e.preventDefault();
      });

      // Handle esquerdo (trim)
      const hL = document.createElement('div');
      hL.className = 'clip-handle clip-handle-l';
      hL.title = 'Arrastar para cortar início';
      hL.addEventListener('mousedown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (trackLocks[track.id] || trackLocks.video) return;
        selectTarget({ type: 'video', id: clip.id });
        preDragSnapshot = takeSnapshot();
        dragging = {
          type: 'trim-l', clipId: clip.id, startX: e.clientX,
          origTrimStart: clip.trimStart,
          origTimelineStart: clip.timelineStart ?? tlS,
          origBaseDur: getTimelineBaseDuration(),
        };
        dragMoved = false;
      });
      hL.addEventListener('click', e => e.stopPropagation());

      // Label
      const lbl = document.createElement('span');
      lbl.className = 'clip-name';
      let extraTxt = '';
      if (clip.fade === 'in') extraTxt += ' [Fade In]';
      else if (clip.fade === 'out') extraTxt += ' [Fade Out]';
      else if (clip.fade === 'both') extraTxt += ' [Fade In+Out]';
      if (clip.zoomAnim) extraTxt += ' [Zoom]';
      const volTxt = typeof clip.volume === 'number' && clip.volume !== 100 ? ` (${clip.volume}%)` : '';
      lbl.textContent = baseName(clip.path) + (clip.speed !== 1 ? ` ×${clip.speed.toFixed(2)}` : '') + volTxt + extraTxt;

      // Handle direito (trim)
      const hR = document.createElement('div');
      hR.className = 'clip-handle clip-handle-r';
      hR.title = 'Arrastar para cortar fim';
      hR.addEventListener('mousedown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (trackLocks[track.id] || trackLocks.video) return;
        selectTarget({ type: 'video', id: clip.id });
        preDragSnapshot = takeSnapshot();
        dragging = {
          type: 'trim-r', clipId: clip.id, startX: e.clientX,
          origVal: clip.trimEnd, origTimelineStart: clip.timelineStart ?? tlS,
          origBaseDur: getTimelineBaseDuration(),
        };
        dragMoved = false;
      });
      hR.addEventListener('click', e => e.stopPropagation());

      el.appendChild(hL);
      el.appendChild(lbl);
      el.appendChild(hR);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectTarget({ type: 'video', id: clip.id });
      });

      lane.insertBefore(el, ph);
    });

    const leftPct = pct(lastEnd);
    addBtn.style.left = `calc(${leftPct}% + 4px)`;

    lane.addEventListener('click', onTimelineClick);
    tracksWrap.appendChild(lane);
  });
}

function renderMp3Track() {
  if (!trackMp3) return;
  trackMp3.querySelectorAll('.clip-mp3').forEach(el => el.remove());
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return;

  let lastEnd = 0;
  mp3Clips.forEach((c) => {
    const tlS = c.timelineStart ?? 0;
    const dur = getClipOutDur(c);
    const end = tlS + dur;
    if (end > lastEnd) lastEnd = end;

    const sel = selectedTarget?.type === 'mp3' && c.id === selectedTarget?.id;
    const el = document.createElement('div');
    el.className = `clip clip-mp3${sel ? ' selected' : ''}`;
    el.dataset.clipId = String(c.id);
    el.style.cssText = `left:${pct(tlS)}%;width:${pct(dur)}%;top:2px;height:30px;position:absolute;overflow:hidden;`;

    // Onda Sonora visual
    const waveform = createWaveformBars(Math.max(8, Math.floor(dur * 5)));
    el.appendChild(waveform);

    // Handle L
    const hL = document.createElement('div');
    hL.className = 'clip-handle clip-handle-l';
    hL.title = 'Aparar início';
    hL.addEventListener('mousedown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (trackLocks.mp3) return;
      selectTarget({ type: 'mp3', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'mp3-clip-l', clipId: c.id, startX: e.clientX,
                   origStart: c.timelineStart ?? 0, origTrim: c.trimStart, origBaseDur: baseDur };
      dragMoved = false;
    });

    const lbl = document.createElement('span');
    lbl.className = 'clip-name';
    const volTxt = typeof c.volume === 'number' && c.volume !== 100 ? ` (${c.volume}%)` : '';
    lbl.textContent = `${baseName(c.path)}${volTxt}`;

    // Handle R
    const hR = document.createElement('div');
    hR.className = 'clip-handle clip-handle-r';
    hR.title = 'Aparar fim';
    hR.addEventListener('mousedown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (trackLocks.mp3) return;
      selectTarget({ type: 'mp3', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'mp3-clip-r', clipId: c.id, startX: e.clientX,
                   origEnd: c.trimEnd, origBaseDur: baseDur };
      dragMoved = false;
    });

    el.appendChild(hL);
    el.appendChild(lbl);
    el.appendChild(hR);

    // Mover clipe com clique único
    el.addEventListener('mousedown', (e) => {
      if (e.target.closest('.clip-handle')) return;
      if (trackLocks.mp3) return;
      selectTarget({ type: 'mp3', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'mp3-clip-move', clipId: c.id, startX: e.clientX,
                   origStart: c.timelineStart ?? 0, origBaseDur: baseDur };
      dragMoved = false;
      el.classList.add('dragging');
      e.preventDefault();
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectTarget({ type: 'mp3', id: c.id });
    });

    trackMp3.insertBefore(el, playheadMp3);
  });

  if (laneAddMp3) {
    const leftPct = pct(lastEnd);
    laneAddMp3.style.left = `calc(${leftPct}% + 4px)`;
  }
}

function renderAudioTrack() {
  trackAudio.querySelectorAll('.clip-audio').forEach(el => el.remove());
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return;

  let lastEnd = 0;
  audioClips.forEach((c) => {
    const tlS = c.timelineStart ?? 0;
    const dur = getClipOutDur(c);
    const end = tlS + dur;
    if (end > lastEnd) lastEnd = end;

    const sel = selectedTarget?.type === 'audio' && c.id === selectedTarget?.id;
    const el = document.createElement('div');
    el.className = `clip clip-audio${sel ? ' selected' : ''}`;
    el.dataset.clipId = String(c.id);
    el.style.cssText = `left:${pct(tlS)}%;width:${pct(dur)}%;top:2px;height:30px;position:absolute;overflow:hidden;`;

    // Onda Sonora visual
    const waveform = createWaveformBars(Math.max(8, Math.floor(dur * 5)));
    el.appendChild(waveform);

    // Handle L
    const hL = document.createElement('div');
    hL.className = 'clip-handle clip-handle-l';
    hL.title = 'Aparar início';
    hL.addEventListener('mousedown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (trackLocks.audio) return;
      selectTarget({ type: 'audio', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'audio-clip-l', clipId: c.id, startX: e.clientX,
                   origStart: c.timelineStart ?? 0, origTrim: c.trimStart, origBaseDur: baseDur };
      dragMoved = false;
    });

    const lbl = document.createElement('span');
    lbl.className = 'clip-name';
    const volTxt = typeof c.volume === 'number' && c.volume !== 100 ? ` (${c.volume}%)` : '';
    lbl.textContent = `${baseName(c.path)}${volTxt}`;

    // Handle R
    const hR = document.createElement('div');
    hR.className = 'clip-handle clip-handle-r';
    hR.title = 'Aparar fim';
    hR.addEventListener('mousedown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (trackLocks.audio) return;
      selectTarget({ type: 'audio', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'audio-clip-r', clipId: c.id, startX: e.clientX,
                   origEnd: c.trimEnd, origBaseDur: baseDur };
      dragMoved = false;
    });

    el.appendChild(hL);
    el.appendChild(lbl);
    el.appendChild(hR);

    // Mover clipe com clique único
    el.addEventListener('mousedown', (e) => {
      if (e.target.closest('.clip-handle')) return;
      if (trackLocks.audio) return;
      selectTarget({ type: 'audio', id: c.id });
      preDragSnapshot = takeSnapshot();
      dragging = { type: 'audio-clip-move', clipId: c.id, startX: e.clientX,
                   origStart: c.timelineStart ?? 0, origBaseDur: baseDur };
      dragMoved = false;
      el.classList.add('dragging');
      e.preventDefault();
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectTarget({ type: 'audio', id: c.id });
    });

    trackAudio.insertBefore(el, playheadAudio);
  });

  if (laneAddAudio) {
    const leftPct = pct(lastEnd);
    laneAddAudio.style.left = `calc(${leftPct}% + 4px)`;
  }
}

function renderFadeTrack() {
  trackFade.querySelectorAll('.clip-fade-block').forEach(el => el.remove());
  const baseDur = getTimelineBaseDuration();
  if (!baseDur) return;

  clips.forEach((clip, i) => {
    if (!clip.fade || clip.fade === 'none') return;
    const tlS = getClipTlStart(i);
    const maxFade = getClipOutDur(clip) / 2;

    const hasIn  = clip.fade === 'in'  || clip.fade === 'both';
    const hasOut = clip.fade === 'out' || clip.fade === 'both';

    if (hasIn) {
      const durIn = Math.min(clip.fadeInDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT, maxFade);
      const block = createFadeBlock('in', tlS, durIn, clip, i);
      trackFade.insertBefore(block, playheadFade);
    }
    if (hasOut) {
      const durOut = Math.min(clip.fadeOutDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT, maxFade);
      const outStart = getClipTlEnd(i) - durOut;
      const block = createFadeBlock('out', outStart, durOut, clip, i);
      trackFade.insertBefore(block, playheadFade);
    }
  });
}

function createFadeBlock(type, tlStart, dur, clip, clipIdx) {
  const block = document.createElement('div');
  const isSel = selectedTarget?.type === 'fade' &&
                selectedTarget?.clipId === clip.id &&
                selectedTarget?.fadeType === type;
  block.className = `clip-fade-block clip-fade-${type}${isSel ? ' selected' : ''}`;
  block.dataset.clipId = String(clip.id);
  block.dataset.fadeType = type;
  block.style.cssText = `left:${pct(tlStart)}%;width:${pct(dur)}%;top:2px;height:30px;position:absolute;`;
  block.title = `Fade ${type === 'in' ? 'Entrada' : 'Saída'} — ${dur.toFixed(2)}s (Dê 2 cliques para selecionar)`;

  const iconSpan = document.createElement('span');
  iconSpan.textContent = type === 'in' ? `In ${dur.toFixed(1)}s` : `Out ${dur.toFixed(1)}s`;
  block.appendChild(iconSpan);

  // Alça de ajuste
  const hSide = type === 'in' ? 'r' : 'l';
  const handle = document.createElement('div');
  handle.className = `clip-handle clip-handle-${hSide}`;
  handle.title = 'Arrastar para ajustar duração';
  handle.style.cssText = hSide === 'r' ? 'position:absolute;right:0;top:0;height:100%;' : 'position:absolute;left:0;top:0;height:100%;';

  handle.addEventListener('mousedown', (e) => {
    e.stopPropagation(); e.preventDefault();
    if (selectedTarget?.type !== 'fade' || selectedTarget?.clipId !== clip.id) {
      selectTarget({ type: 'fade', clipId: clip.id, fadeType: type });
    }
    preDragSnapshot = takeSnapshot();
    const curDur = type === 'in'
      ? (clip.fadeInDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT)
      : (clip.fadeOutDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT);
    dragging = {
      type: `fade-resize-${type}`,
      clipId: clip.id, clipIdx,
      startX: e.clientX,
      origFadeDur: curDur,
      origBaseDur: getTimelineBaseDuration(),
    };
    dragMoved = false;
  });
  handle.addEventListener('click', e => e.stopPropagation());
  block.appendChild(handle);

  block.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    selectTarget({ type: 'fade', clipId: clip.id, fadeType: type });
  });
  block.addEventListener('click', e => e.stopPropagation());

  return block;
}

function renderAll() {
  renderTrackHeaders();
  renderClips();
  renderMp3Track();
  renderAudioTrack();
  renderFadeTrack();
  syncTrackVisibilities();
  renderMediaLibrary();
  updateTimelabels();
  updateInfo();
  updateSpeedDisplay();
  updateFadeLinkButtonUI();
  updateAnimTableUI();
  updatePlayheads();
  updateHeaderTimecodes();
  renderRuler();
}

function updateTimelabels() {
  const maxEnd = getVideoTotalDuration();
  if (tlStart) tlStart.textContent = '0:00';
  if (tlEnd)   tlEnd.textContent   = fmt(maxEnd);
}

function updateInfo() {
  if (!editorInfo) return;
  if (!clips.length) {
    editorInfo.textContent = 'Nenhum vídeo carregado.';
    return;
  }
  const total = getVideoTotalDuration();
  const sel   = getSelectedClip();
  const si    = sel ? ` · Vídeo: ${fmt(sel.trimStart)}–${fmt(sel.trimEnd)} (${fmt(getClipOutDur(sel))})` : '';
  const mi    = mp3Clips.length > 0 ? ` · MP3: ${mp3Clips.length} faixa${mp3Clips.length > 1 ? 's' : ''}` : '';
  const ai    = audioClips.length > 0 ? ` · Áudio: ${audioClips.length} faixa${audioClips.length > 1 ? 's' : ''}` : '';
  editorInfo.textContent = `Total: ${fmt(total)} (${clips.length} vídeo${clips.length > 1 ? 's' : ''})${si}${mi}${ai}`;
}

function updateClipMixAndSpeedDisplays() {
  const selVideo = getSelectedClip();
  const selAudio = getSelectedAudioClip();
  const selMp3   = getSelectedMp3Clip();

  if (selVideo) {
    editorSpeed.disabled = false;
    const spd = selVideo.speed || 1.0;
    editorSpeed.value = Math.round(spd * 100);
    if (speedLbl) speedLbl.textContent = `${spd.toFixed(2)}×`;

    exportVidVol.disabled = false;
    const vol = typeof selVideo.volume === 'number' ? selVideo.volume : 100;
    exportVidVol.value = vol;
    if (exportVidVal) exportVidVal.textContent = `${vol}%`;
  } else if (selAudio || selMp3) {
    const item = selAudio || selMp3;
    editorSpeed.disabled = true;
    editorSpeed.value = 100;
    if (speedLbl) speedLbl.textContent = '1.0×';

    exportVidVol.disabled = false;
    const vol = typeof item.volume === 'number' ? item.volume : 100;
    exportVidVol.value = vol;
    if (exportVidVal) exportVidVal.textContent = `${vol}%`;
  } else {
    editorSpeed.disabled = true;
    editorSpeed.value = 100;
    if (speedLbl) speedLbl.textContent = '1.0×';

    exportVidVol.disabled = true;
    exportVidVol.value = 100;
    if (exportVidVal) exportVidVal.textContent = '100%';
  }
}

function updateSpeedDisplay() {
  updateClipMixAndSpeedDisplays();
}

function updatePlayheads() {
  const pctStr = `${pct(playheadTlTime)}%`;
  [playheadVideo, playheadAudio, playheadMp3, playheadFade].forEach(ph => {
    if (ph) ph.style.left = pctStr;
  });
  tracksWrap?.querySelectorAll('.lane-video .playhead').forEach(ph => {
    ph.style.left = pctStr;
  });
}

function updateContextualButtons() {
  const tlT = previewActive ? currentPlayheadTl() : playheadTlTime;

  if (selectedTarget?.type === 'video') {
    const selClip = getSelectedClip();
    const idx = getSelectedIndex();
    const overSelectedVideo = selClip &&
      tlT >= getClipTlStart(idx) &&
      tlT <= getClipTlEnd(idx);
    setCtxBtn(btnCut, overSelectedVideo);
    setCtxBtn(btnDeleteClip, !!selClip);
    setCtxBtn(btnSplitAudio, !!selClip?.info?.hasAudio);
    setCtxBtn(btnAnimTable, true);
    setCtxBtn(btnFadeLink, selClip?.fade === 'both');
  } else if (selectedTarget?.type === 'audio') {
    const selAudio = getSelectedAudioClip();
    const s = selAudio?.timelineStart ?? 0;
    const e = s + getClipOutDur(selAudio);
    const overAudio = selAudio && tlT >= s && tlT <= e;
    setCtxBtn(btnCut, overAudio);
    setCtxBtn(btnDeleteClip, !!selAudio);
    setCtxBtn(btnSplitAudio, false);
    setCtxBtn(btnAnimTable, false);
    setCtxBtn(btnFadeLink, false);
  } else if (selectedTarget?.type === 'mp3') {
    const selMp3 = getSelectedMp3Clip();
    const s = selMp3?.timelineStart ?? 0;
    const e = s + getClipOutDur(selMp3);
    const overMp3 = selMp3 && tlT >= s && tlT <= e;
    setCtxBtn(btnCut, overMp3);
    setCtxBtn(btnDeleteClip, !!selMp3);
    setCtxBtn(btnSplitAudio, false);
    setCtxBtn(btnAnimTable, false);
    setCtxBtn(btnFadeLink, false);
  } else if (selectedTarget?.type === 'fade') {
    setCtxBtn(btnCut, false);
    setCtxBtn(btnDeleteClip, true);
    setCtxBtn(btnSplitAudio, false);
    setCtxBtn(btnAnimTable, false);
    setCtxBtn(btnFadeLink, false);
  } else {
    setCtxBtn(btnCut, false);
    setCtxBtn(btnDeleteClip, false);
    setCtxBtn(btnSplitAudio, false);
    setCtxBtn(btnAnimTable, false);
    setCtxBtn(btnFadeLink, false);
  }
}

function setCtxBtn(btn, visible) {
  if (!btn) return;
  if (visible) {
    btn.classList.remove('hidden');
  } else {
    btn.classList.add('hidden');
  }
}

// ═══════════════════════════════════════════════════════════════════════
// PREVIEW E SINCRONIZAÇÃO DE ÁUDIO
// ═══════════════════════════════════════════════════════════════════════

function updateVolDisplays() {
  if (previewVolVal) previewVolVal.textContent = `${previewVol.value}%`;
  if (exportVidVal)  exportVidVal.textContent  = `${exportVidVol.value}%`;
}

function toggleTrackMute(trackType) {
  trackMutes[trackType] = !trackMutes[trackType];
  const btn = $(`#th-mute-${trackType}`);
  if (btn) {
    btn.innerHTML = icon(trackMutes[trackType] ? 'volumeMute' : 'volumeHigh', 13);
    btn.style.opacity = trackMutes[trackType] ? '1' : '0.7';
  }
  applyPreviewVolume();
  editorInfo.textContent = trackMutes[trackType]
    ? `Faixa ${trackType.toUpperCase()} mutada no preview.`
    : `Faixa ${trackType.toUpperCase()} ativada com som.`;
}

function toggleTrackLock(trackType) {
  trackLocks[trackType] = !trackLocks[trackType];
  const btn = $(`#th-lock-${trackType}`);
  if (btn) {
    btn.innerHTML = icon(trackLocks[trackType] ? 'lock' : 'unlock', 13);
    btn.style.color = trackLocks[trackType] ? '#00FFAB' : '';
    btn.style.opacity = trackLocks[trackType] ? '1' : '0.7';
  }
  editorInfo.textContent = trackLocks[trackType]
    ? `Faixa ${trackType.toUpperCase()} bloqueada contra edições.`
    : `Faixa ${trackType.toUpperCase()} desbloqueada.`;
}

function applyPreviewVolume() {
  const vidVol = parseInt(previewVol.value, 10) / 100;

  if (editorVideo) {
    if (trackMutes.video || audioClips.length > 0) {
      editorVideo.muted = true;
      editorVideo.volume = 0;
    } else {
      editorVideo.muted = false;
      editorVideo.volume = Math.max(0, Math.min(1, vidVol));
    }
  }

  if (editorVideoAudio) {
    if (trackMutes.audio) {
      editorVideoAudio.muted = true;
      editorVideoAudio.volume = 0;
    } else {
      editorVideoAudio.muted = false;
      editorVideoAudio.volume = Math.max(0, Math.min(1, vidVol));
    }
  }

  if (editorAudio) {
    if (trackMutes.mp3) {
      editorAudio.muted = true;
      editorAudio.volume = 0;
    } else {
      editorAudio.muted = false;
      editorAudio.volume = Math.max(0, Math.min(1, vidVol));
    }
  }
  updateVolDisplays();
}

/** Posiciona o vídeo sem reproduzir (seek estático) */
function seekToClipIdx(clipIndex, localTlTime, forcedTlTime = null) {
  if (clipIndex < 0 || clipIndex >= clips.length) return;
  stopPreview();
  const clip = clips[clipIndex];
  previewClipIdx = clipIndex;

  const srcTime = Math.min(
    clip.trimEnd - 0.01,
    Math.max(clip.trimStart, clip.trimStart + localTlTime * (clip.speed || 1)),
  );

  if (editorVideo.getAttribute('data-clip-path') !== clip.path) {
    editorVideo.src = clip.fileUrl;
    editorVideo.load();
    editorVideo.setAttribute('data-clip-path', clip.path);
  }
  editorVideo.currentTime  = srcTime;
  editorVideo.playbackRate = clip.speed || 1;
  applyPreviewVolume();

  playheadTlTime = forcedTlTime !== null ? forcedTlTime : (getClipTlStart(clipIndex) + localTlTime);

  syncAudiosAtTime(playheadTlTime);
  updatePlayheads();
  updateHeaderTimecodes();
  updateContextualButtons();
  setCurrentPath(clip.path);
}

function syncAudiosAtTime(tlTime) {
  // Sincroniza áudio separado ativo
  const activeAudio = audioClips.find(c => {
    const s = c.timelineStart ?? 0;
    const e = s + getClipOutDur(c);
    return tlTime >= s && tlTime < e;
  });
  if (activeAudio && editorVideoAudio) {
    const rel = tlTime - (activeAudio.timelineStart ?? 0);
    const targetSrc = activeAudio.trimStart + rel;
    if (editorVideoAudio.getAttribute('data-clip-id') !== String(activeAudio.id)) {
      editorVideoAudio.src = activeAudio.fileUrl;
      editorVideoAudio.setAttribute('data-clip-id', String(activeAudio.id));
      editorVideoAudio.load();
    }
    editorVideoAudio.currentTime = targetSrc;
  }

  // Sincroniza MP3 ativo
  const activeMp3 = mp3Clips.find(c => {
    const s = c.timelineStart ?? 0;
    const e = s + getClipOutDur(c);
    return tlTime >= s && tlTime < e;
  });
  if (activeMp3 && editorAudio) {
    const rel = tlTime - (activeMp3.timelineStart ?? 0);
    const targetSrc = activeMp3.trimStart + rel;
    if (editorAudio.getAttribute('data-clip-id') !== String(activeMp3.id)) {
      editorAudio.src = activeMp3.fileUrl;
      editorAudio.setAttribute('data-clip-id', String(activeMp3.id));
      editorAudio.load();
    }
    editorAudio.currentTime = targetSrc;
  }
}

async function playFromStart() {
  stopPreview();
  if (!clips.length) return;
  playheadTlTime = getClipTlStart(0);
  seekToClipIdx(0, 0);
  previewActive = true;
  await loadAndPlayClip(0, 0);
}

async function startPreview() {
  if (!clips.length) return;
  stopPreview();
  const result = findClipAt(playheadTlTime) || { index: 0, localTlTime: 0 };
  previewActive = true;
  await loadAndPlayClip(result.index, result.localTlTime);
}

function pausePreview() { stopPreview(); }

async function loadAndPlayClip(clipIndex, localTlTime = 0) {
  if (!previewActive || clipIndex < 0 || clipIndex >= clips.length) {
    stopPreview(); return;
  }
  const clip = clips[clipIndex];
  previewClipIdx = clipIndex;

  const spd = clip.speed || 1;
  const srcTime = Math.min(
    clip.trimEnd - 0.01,
    Math.max(clip.trimStart, clip.trimStart + localTlTime * spd),
  );

  const isSameFile = editorVideo.getAttribute('data-clip-path') === clip.path;

  if (!isSameFile) {
    editorVideo.src = clip.fileUrl;
    editorVideo.load();
    editorVideo.setAttribute('data-clip-path', clip.path);
    await new Promise((r) => editorVideo.addEventListener('loadedmetadata', r, { once: true }));
  }

  if (!previewActive) return;

  if (!isSameFile || Math.abs(editorVideo.currentTime - srcTime) > 0.12) {
    editorVideo.currentTime = srcTime;
  }
  editorVideo.playbackRate = spd;
  applyPreviewVolume();

  const tlStartPos = getClipTlStart(clipIndex) + localTlTime;
  syncAudiosAtTime(tlStartPos);

  if (editorVideo.paused) {
    await editorVideo.play().catch(() => {});
  }

  if (!previewActive) return;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(rafLoop);
}

function rafLoop() {
  if (!previewActive) return;

  const clip = clips[previewClipIdx];
  if (!clip) { stopPreview(); return; }

  const spd = clip.speed || 1;
  const srcTime  = editorVideo.currentTime;
  const localSrc = Math.max(0, srcTime - clip.trimStart);
  const localTl  = localSrc / spd;

  if (Math.abs(editorVideo.playbackRate - spd) > 0.01) {
    editorVideo.playbackRate = spd;
  }

  playheadTlTime = getClipTlStart(previewClipIdx) + localTl;
  updatePlayheads();
  updateHeaderTimecodes();
  updateContextualButtons();
  updateEffectsPreview(clip, localSrc);
  loopSyncAudios(playheadTlTime);

  if (srcTime >= clip.trimEnd - 0.06 || editorVideo.ended) {
    const next = previewClipIdx + 1;
    if (next < clips.length) { loadAndPlayClip(next, 0); }
    else                     { stopPreview(); }
    return;
  }

  rafId = requestAnimationFrame(rafLoop);
}

function stopPreview() {
  previewActive = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  editorVideo.pause();
  if (editorAudio) editorAudio.pause();
  if (editorVideoAudio) editorVideoAudio.pause();
  fadeOverlay.style.opacity  = '0';
  editorVideo.style.filter   = 'none';
  editorVideo.style.transform = 'none';
  updatePlayheads();
  updateContextualButtons();
}

function updateEffectsPreview(clip, localSrcTime) {
  // Fade
  const fadeMode = clip?.fade || 'none';
  const len = clip.trimEnd - clip.trimStart;
  const inDur  = clip.fadeInDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT;
  const outDur = clip.fadeOutDuration ?? clip.fadeDuration ?? FADE_DUR_DEFAULT;
  let op = 0;

  const hasIn  = fadeMode === 'in'  || fadeMode === 'both';
  const hasOut = fadeMode === 'out' || fadeMode === 'both';

  if (hasIn && localSrcTime < inDur) {
    op = (1 - localSrcTime / inDur);
  } else if (hasOut && len > outDur && localSrcTime > len - outDur) {
    op = ((localSrcTime - (len - outDur)) / outDur);
  }

  const blur = op * 8;
  fadeOverlay.style.opacity = String(Math.max(0, Math.min(1, op)));
  editorVideo.style.filter  = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none';

  // Zoom Dinâmico Rápido (Punch Zoom no início do clipe por 0.6s)
  if (clip?.zoomAnim) {
    const zoomPeriod = 0.6;
    if (localSrcTime <= zoomPeriod) {
      const punch = Math.sin((localSrcTime / zoomPeriod) * Math.PI);
      const scale = 1.0 + 0.28 * punch;
      editorVideo.style.transform = `scale(${scale.toFixed(3)})`;
    } else {
      editorVideo.style.transform = 'none';
    }
  } else {
    editorVideo.style.transform = 'none';
  }
}

function loopSyncAudios(tlTime) {
  const vidVol = parseInt(previewVol.value, 10) / 100;

  // MP3 Loop Sync
  const activeMp3 = mp3Clips.find(c => {
    const s = c.timelineStart ?? 0;
    const e = s + getClipOutDur(c);
    return tlTime >= s && tlTime < e;
  });

  if (activeMp3 && editorAudio) {
    const rel = tlTime - (activeMp3.timelineStart ?? 0);
    const targetSrc = activeMp3.trimStart + rel;
    if (editorAudio.getAttribute('data-clip-id') !== String(activeMp3.id)) {
      editorAudio.src = activeMp3.fileUrl;
      editorAudio.setAttribute('data-clip-id', String(activeMp3.id));
      editorAudio.load();
    }
    editorAudio.volume = Math.max(0, Math.min(1, vidVol));
    if (editorAudio.paused && !editorVideo.paused) {
      editorAudio.currentTime = targetSrc;
      editorAudio.play().catch(() => {});
    } else if (Math.abs(editorAudio.currentTime - targetSrc) > 0.15) {
      editorAudio.currentTime = targetSrc;
    }
  } else if (editorAudio && !editorAudio.paused) {
    editorAudio.pause();
  }

  // Áudio Separado Loop Sync
  const activeAudio = audioClips.find(c => {
    const s = c.timelineStart ?? 0;
    const e = s + getClipOutDur(c);
    return tlTime >= s && tlTime < e;
  });

  if (activeAudio && editorVideoAudio) {
    const rel = tlTime - (activeAudio.timelineStart ?? 0);
    const targetSrc = activeAudio.trimStart + rel;
    if (editorVideoAudio.getAttribute('data-clip-id') !== String(activeAudio.id)) {
      editorVideoAudio.src = activeAudio.fileUrl;
      editorVideoAudio.setAttribute('data-clip-id', String(activeAudio.id));
      editorVideoAudio.load();
    }
    editorVideoAudio.volume = Math.max(0, Math.min(1, vidVol));
    if (editorVideoAudio.paused && !editorVideo.paused) {
      editorVideoAudio.currentTime = targetSrc;
      editorVideoAudio.play().catch(() => {});
    } else if (Math.abs(editorVideoAudio.currentTime - targetSrc) > 0.15) {
      editorVideoAudio.currentTime = targetSrc;
    }
  } else if (editorVideoAudio && !editorVideoAudio.paused) {
    editorVideoAudio.pause();
  }
}

// ═══════════════════════════════════════════════════════════════════════
// CORTE E DELEÇÃO — QUALQUER FAIXA SELECIONADA
// ═══════════════════════════════════════════════════════════════════════

function executeCut() {
  if (selectedTarget?.type === 'video') {
    cutVideoAtPlayhead();
  } else if (selectedTarget?.type === 'mp3') {
    cutMp3AtPlayhead();
  } else if (selectedTarget?.type === 'audio') {
    cutAudioAtPlayhead();
  } else {
    editorInfo.textContent = 'Selecione um item da timeline antes de cortar.';
  }
}

function executeDelete() {
  if (selectedTarget?.type === 'video') {
    deleteSelectedVideo();
  } else if (selectedTarget?.type === 'mp3') {
    deleteSelectedMp3();
  } else if (selectedTarget?.type === 'audio') {
    deleteSelectedAudio();
  } else if (selectedTarget?.type === 'fade') {
    deleteSelectedFade();
  } else {
    editorInfo.textContent = 'Selecione um item antes de deletar.';
  }
}

function cutVideoAtPlayhead() {
  const idx = getSelectedIndex();
  if (idx < 0) return;
  const clip = clips[idx];
  const tlS = getClipTlStart(idx);
  const tlE = getClipTlEnd(idx);
  if (playheadTlTime <= tlS + 0.2 || playheadTlTime >= tlE - 0.2) {
    editorInfo.textContent = 'Posicione a agulha dentro do vídeo selecionado para cortar.';
    return;
  }
  const spd = clip.speed || 1;
  const cutSrcTime = clip.trimStart + (playheadTlTime - tlS) * spd;

  pushUndo();
  const clipTlStart = clip.timelineStart ?? tlS;
  const clip1 = { ...clip, id: newId(), trimEnd: cutSrcTime, timelineStart: clipTlStart };
  const clip2 = { ...clip, id: newId(), trimStart: cutSrcTime, timelineStart: clipTlStart + (cutSrcTime - clip.trimStart) / spd };

  if (clip.fade === 'both')      { clip1.fade = 'in'; clip2.fade = 'out'; }
  else if (clip.fade === 'in')   { clip1.fade = 'in'; clip2.fade = 'none'; }
  else if (clip.fade === 'out')  { clip1.fade = 'none'; clip2.fade = 'out'; }
  else                           { clip1.fade = 'none'; clip2.fade = 'none'; }

  clips.splice(idx, 1, clip1, clip2);
  selectTarget({ type: 'video', id: clip1.id });
  renderAll();
  editorInfo.textContent = `Vídeo dividido em dois clipes em ${fmt(playheadTlTime)}`;
}

function cutMp3AtPlayhead() {
  const c = getSelectedMp3Clip();
  if (!c) return;
  const s = c.timelineStart ?? 0;
  const e = s + getClipOutDur(c);
  if (playheadTlTime <= s + 0.2 || playheadTlTime >= e - 0.2) {
    editorInfo.textContent = 'Posicione a agulha dentro do clipe MP3 para cortar.';
    return;
  }
  pushUndo();
  const cutSrc = c.trimStart + (playheadTlTime - s);
  const idx = mp3Clips.findIndex(cl => cl.id === c.id);
  const c1 = { ...c, id: newId(), trimEnd: cutSrc };
  const c2 = { ...c, id: newId(), trimStart: cutSrc, timelineStart: playheadTlTime };
  mp3Clips.splice(idx, 1, c1, c2);
  selectTarget({ type: 'mp3', id: c1.id });
  renderAll();
  editorInfo.textContent = `MP3 dividido em dois clipes em ${fmt(playheadTlTime)}`;
}

function cutAudioAtPlayhead() {
  const c = getSelectedAudioClip();
  if (!c) return;
  const s = c.timelineStart ?? 0;
  const e = s + getClipOutDur(c);
  if (playheadTlTime <= s + 0.2 || playheadTlTime >= e - 0.2) {
    editorInfo.textContent = 'Posicione a agulha dentro do áudio para cortar.';
    return;
  }
  pushUndo();
  const cutSrc = c.trimStart + (playheadTlTime - s);
  const idx = audioClips.findIndex(cl => cl.id === c.id);
  const c1 = { ...c, id: newId(), trimEnd: cutSrc };
  const c2 = { ...c, id: newId(), trimStart: cutSrc, timelineStart: playheadTlTime };
  audioClips.splice(idx, 1, c1, c2);
  selectTarget({ type: 'audio', id: c1.id });
  renderAll();
  editorInfo.textContent = `Áudio dividido em dois clipes em ${fmt(playheadTlTime)}`;
}

function deleteSelectedVideo() {
  const idx = getSelectedIndex();
  if (idx < 0) return;
  pushUndo();
  stopPreview();
  clips.splice(idx, 1);

  if (clips.length > 0) {
    const ni = Math.min(idx, clips.length - 1);
    selectTarget({ type: 'video', id: clips[ni].id });
    seekToClipIdx(ni, 0);
  } else {
    clearSelection();
    editorVideo.removeAttribute('src');
    editorVideo.removeAttribute('data-clip-path');
    playheadTlTime = 0;
    previewClipIdx = -1;
  }
  renderAll();
  editorInfo.textContent = 'Clipe de vídeo excluído.';
}

function deleteSelectedMp3() {
  const c = getSelectedMp3Clip();
  if (!c) return;
  pushUndo();
  const idx = mp3Clips.findIndex(cl => cl.id === c.id);
  mp3Clips.splice(idx, 1);
  if (editorAudio) {
    editorAudio.pause();
    editorAudio.removeAttribute('src');
    editorAudio.removeAttribute('data-clip-id');
  }
  clearSelection();
  renderAll();
  editorInfo.textContent = 'Clipe de MP3 excluído.';
}

function deleteSelectedAudio() {
  const c = getSelectedAudioClip();
  if (!c) return;
  pushUndo();
  const idx = audioClips.findIndex(cl => cl.id === c.id);
  audioClips.splice(idx, 1);
  if (editorVideoAudio) {
    editorVideoAudio.pause();
    editorVideoAudio.removeAttribute('src');
    editorVideoAudio.removeAttribute('data-clip-id');
  }
  if (audioClips.length === 0) {
    editorVideo.muted = false;
  }
  applyPreviewVolume();
  clearSelection();
  renderAll();
  editorInfo.textContent = 'Clipe de áudio excluído.';
}

function deleteSelectedFade() {
  if (selectedTarget?.type !== 'fade') return;
  const clip = clips.find(c => c.id === selectedTarget.clipId);
  if (!clip) return;
  pushUndo();
  const type = selectedTarget.fadeType;
  if (type === 'in' && clip.fade === 'both') clip.fade = 'out';
  else if (type === 'out' && clip.fade === 'both') clip.fade = 'in';
  else clip.fade = 'none';
  clearSelection();
  renderAll();
  editorInfo.textContent = 'Fade removido.';
}

// ═══════════════════════════════════════════════════════════════════════
// CLIPBOARD UNIVERSAL (CTRL+C / CTRL+V PARA VÍDEO, MP3 E ÁUDIO)
// ═══════════════════════════════════════════════════════════════════════

function copySelected() {
  if (selectedTarget?.type === 'video') {
    const c = getSelectedClip();
    if (c) {
      clipboardItem = { type: 'video', data: { ...c } };
      editorInfo.textContent = `Vídeo "${baseName(c.path)}" copiado. Pressione Ctrl+V para colar.`;
    }
  } else if (selectedTarget?.type === 'mp3') {
    const c = getSelectedMp3Clip();
    if (c) {
      clipboardItem = { type: 'mp3', data: { ...c } };
      editorInfo.textContent = `MP3 "${baseName(c.path)}" copiado. Pressione Ctrl+V para colar.`;
    }
  } else if (selectedTarget?.type === 'audio') {
    const c = getSelectedAudioClip();
    if (c) {
      clipboardItem = { type: 'audio', data: { ...c } };
      editorInfo.textContent = `Áudio "${baseName(c.path)}" copiado. Pressione Ctrl+V para colar.`;
    }
  }
}

function pasteClipboard() {
  if (!clipboardItem) {
    editorInfo.textContent = 'Nenhum item copiado. Selecione um clipe e use Ctrl+C para copiar.';
    return;
  }

  pushUndo();
  const pasteStart = playheadTlTime;

  if (clipboardItem.type === 'video') {
    const newClip = {
      ...clipboardItem.data,
      id: newId(),
      timelineStart: pasteStart,
    };
    clips.push(newClip);
    clips.sort((a, b) => (a.timelineStart ?? 0) - (b.timelineStart ?? 0));
    selectTarget({ type: 'video', id: newClip.id });
    renderAll();
    editorInfo.textContent = `Vídeo colado em ${fmt(pasteStart)} na timeline.`;
  } else if (clipboardItem.type === 'mp3') {
    const newMp3 = {
      ...clipboardItem.data,
      id: newId(),
      timelineStart: pasteStart,
    };
    mp3Clips.push(newMp3);
    mp3Clips.sort((a, b) => (a.timelineStart ?? 0) - (b.timelineStart ?? 0));
    selectTarget({ type: 'mp3', id: newMp3.id });
    renderAll();
    editorInfo.textContent = `MP3 colado em ${fmt(pasteStart)} na faixa de MP3.`;
  } else if (clipboardItem.type === 'audio') {
    const newAudio = {
      ...clipboardItem.data,
      id: newId(),
      timelineStart: pasteStart,
    };
    audioClips.push(newAudio);
    audioClips.sort((a, b) => (a.timelineStart ?? 0) - (b.timelineStart ?? 0));
    selectTarget({ type: 'audio', id: newAudio.id });
    renderAll();
    editorInfo.textContent = `Áudio colado em ${fmt(pasteStart)} na faixa de Áudio.`;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// ADIÇÃO DE MÍDIAS (VÍDEO, MP3, ÁUDIO)
// ═══════════════════════════════════════════════════════════════════════

async function addClipFromPath(filePath, targetTrackId = null) {
  const info    = await window.midiaPlayer.probeVideo(filePath);
  const fileUrl = await window.midiaPlayer.toFileUrl(filePath);
  const dur     = info.duration;

  const trackId = targetTrackId || (videoTracks.length > 0 ? videoTracks[0].id : 'v1');
  const trackClips = clips.filter(c => (c.trackId || 'v1') === trackId);
  let nextTlStart = 0;
  if (trackClips.length > 0) {
    const last = trackClips[trackClips.length - 1];
    nextTlStart = (last.timelineStart ?? 0) + getClipOutDur(last);
  } else if (clips.length > 0) {
    nextTlStart = 0;
  }

  const clip = {
    id:            newId(),
    path:          filePath,
    fileUrl,
    duration:      dur,
    info,
    trimStart:     0,
    trimEnd:       dur,
    speed:         1.0,
    volume:        100,
    fade:          'none',
    fadeInDuration: FADE_DUR_DEFAULT,
    fadeOutDuration: FADE_DUR_DEFAULT,
    fadeDuration:  FADE_DUR_DEFAULT,
    zoomAnim:      false,
    timelineStart: nextTlStart,
    trackId:       trackId,
  };

  clips.push(clip);
  if (selectedClipId === null) {
    selectTarget({ type: 'video', id: clip.id });
  }
  renderAll();
  return clip;
}

async function addMediaToTrack(trackId) {
  if (isImportingMedia) return;
  isImportingMedia = true;
  try {
    const paths = [...new Set((await window.midiaPlayer.openFiles()) || [])];
    if (!paths.length) return;
    pushUndo();
    for (const p of paths) {
      await addClipFromPath(p, trackId);
    }
    updateContextualButtons();
    editorInfo.textContent = `Adicionado ${paths.length} vídeo(s) à faixa.`;
  } finally {
    isImportingMedia = false;
  }
}

async function createNewVideoTrackAndAddMedia() {
  if (isImportingMedia) return;
  isImportingMedia = true;
  try {
    const paths = [...new Set((await window.midiaPlayer.openFiles()) || [])];
    if (!paths.length) return;
    pushUndo();

    let targetTrackId;
    let infoMsg;
    if (clips.length === 0 && videoTracks.length >= 1) {
      targetTrackId = videoTracks[0].id;
      infoMsg = `Adicionado ${paths.length} vídeo(s) à faixa "${videoTracks[0].name}".`;
    } else {
      videoTrackCounter++;
      targetTrackId = `v${videoTrackCounter}`;
      const newTrack = {
        id: targetTrackId,
        name: `Vídeo ${videoTrackCounter}`,
        badge: `V${videoTrackCounter}`,
      };
      videoTracks.push(newTrack);
      infoMsg = `Nova faixa criada: "${newTrack.name}" com ${paths.length} vídeo(s).`;
    }

    for (const p of paths) {
      await addClipFromPath(p, targetTrackId);
    }
    if (clips.length > 0 && previewClipIdx < 0) {
      seekToClipIdx(0, 0);
    }
    updateContextualButtons();
    editorInfo.textContent = infoMsg;
  } finally {
    isImportingMedia = false;
  }
}

async function addMedia() {
  await createNewVideoTrackAndAddMedia();
}

async function addMp3() {
  if (isImportingMedia) return;
  isImportingMedia = true;
  try {
    const p = await window.midiaPlayer.openAudio();
    if (!p) return;
    await addMp3FromPath(p);
  } finally {
    isImportingMedia = false;
  }
}

async function addMp3FromPath(filePath) {
  const info = await window.midiaPlayer.probeAudio(filePath);
  const fileUrl = await window.midiaPlayer.toFileUrl(filePath);
  pushUndo();

  let nextTlStart = 0;
  if (mp3Clips.length > 0) {
    const last = mp3Clips[mp3Clips.length - 1];
    nextTlStart = (last.timelineStart ?? 0) + getClipOutDur(last);
  }

  const newMp3 = {
    id: newId(),
    path: filePath,
    fileUrl,
    duration: info.duration,
    trimStart: 0,
    trimEnd: info.duration,
    timelineStart: nextTlStart,
    volume: 100,
  };

  mp3Clips.push(newMp3);
  syncTrackVisibilities();
  renderAll();
  selectTarget({ type: 'mp3', id: newMp3.id });
  editorInfo.textContent = `MP3 adicionado: "${baseName(filePath)}"`;
}

async function splitAudioFromVideo() {
  const sel = getSelectedClip();
  if (!sel) {
    editorInfo.textContent = 'Selecione um clipe de vídeo primeiro.';
    return;
  }
  const info = sel.info;
  if (!info?.hasAudio) {
    editorInfo.textContent = 'Este vídeo não possui trilha de áudio.';
    return;
  }

  pushUndo();
  const fileUrl = await window.midiaPlayer.toFileUrl(sel.path);
  const newAudio = {
    id: newId(),
    path: sel.path,
    fileUrl,
    duration: info.duration,
    trimStart: sel.trimStart,
    trimEnd: sel.trimEnd,
    timelineStart: sel.timelineStart ?? 0,
    volume: 100,
  };

  audioClips.push(newAudio);

  // Silencia o elemento de vídeo no preview
  editorVideo.muted = true;

  syncTrackVisibilities();
  applyPreviewVolume();
  renderAll();
  selectTarget({ type: 'audio', id: newAudio.id });
  editorInfo.textContent = `Áudio de "${baseName(sel.path)}" separado na faixa de Áudio. O vídeo foi mutado.`;
}

// ═══════════════════════════════════════════════════════════════════════
// DRAG & RESIZE DE CLIPES
// ═══════════════════════════════════════════════════════════════════════

function setupDrag() {
  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - dragging.startX) > 3) dragMoved = true;

    const rect    = (tracksWrap || tracksScroll).getBoundingClientRect();
    const baseDur = dragging.origBaseDur || getTimelineBaseDuration();
    if (!rect.width || !baseDur) return;

    // ── Scrubbing na régua em tempo real ─────────────────────────────
    if (dragging.type === 'scrub-playhead') {
      const liveDur = getTimelineBaseDuration();
      const tlT = Math.max(0, Math.min(liveDur, ((e.clientX - rect.left) / rect.width) * liveDur));
      playheadTlTime = tlT;
      updatePlayheads();
      updateHeaderTimecodes();
      updateContextualButtons();
      const res = findClipAt(tlT);
      if (res) {
        const srcT = res.clip.trimStart + res.localTlTime * (res.clip.speed || 1);
        scheduleLivePreview(res.clip, srcT);
      }
      return;
    }

    const dt = ((e.clientX - dragging.startX) / rect.width) * baseDur;
    const snapThreshold = Math.max(0.12, (10 / rect.width) * baseDur);

    // ── Video move ───────────────────────────────────────────────────
    if (dragging.type === 'v-move') {
      const clip = clips.find(c => c.id === dragging.clipId);
      if (!clip) return;
      const outDur = getClipOutDur(clip);
      const rawStart = dragging.origTimelineStart + dt;
      const points = getSnapPoints(clip.id);
      let snappedStart = findSnap(rawStart, snapThreshold, points);
      if (snappedStart === rawStart) {
        const snappedEnd = findSnap(rawStart + outDur, snapThreshold, points);
        if (snappedEnd !== rawStart + outDur) snappedStart = snappedEnd - outDur;
      }
      clip.timelineStart = Math.max(0, snappedStart);
      editorInfo.textContent = `Vídeo: ${fmt(clip.timelineStart)}–${fmt(clip.timelineStart + outDur)}`;
      syncTimelineRealtime();
      const res = findClipAt(playheadTlTime);
      if (res) {
        scheduleLivePreview(res.clip, res.clip.trimStart + res.localTlTime * (res.clip.speed || 1));
      }

    // ── Video trim left ──────────────────────────────────────────────
    } else if (dragging.type === 'trim-l') {
      const clip = clips.find(c => c.id === dragging.clipId);
      if (!clip) return;
      const spd = clip.speed || 1;
      const rawTlStart = dragging.origTimelineStart + dt;
      const points = getSnapPoints(clip.id);
      const snappedTlStart = findSnap(rawTlStart, snapThreshold, points);
      const dtSnapped = snappedTlStart - dragging.origTimelineStart;
      const maxShift = (clip.trimEnd - 0.2) / spd - dragging.origTrimStart / spd;
      const clampedShift = Math.max(-dragging.origTrimStart / spd, Math.min(maxShift, dtSnapped));
      const newTrimStart = Math.max(0, Math.min(clip.trimEnd - 0.2, dragging.origTrimStart + clampedShift * spd));
      clip.trimStart = newTrimStart;
      clip.timelineStart = Math.max(0, dragging.origTimelineStart + (newTrimStart - dragging.origTrimStart) / spd);
      playheadTlTime = clip.timelineStart;
      editorInfo.textContent = `Início: ${fmt(clip.trimStart)} · Duração: ${fmt(getClipOutDur(clip))}`;
      syncTimelineRealtime();
      scheduleLivePreview(clip, clip.trimStart);

    // ── Video trim right ─────────────────────────────────────────────
    } else if (dragging.type === 'trim-r') {
      const clip = clips.find(c => c.id === dragging.clipId);
      if (!clip) return;
      const spd = clip.speed || 1;
      const origTlStart = clip.timelineStart ?? dragging.origTimelineStart ?? 0;
      const origOutDur = (dragging.origVal - clip.trimStart) / spd;
      const rawTlEnd = origTlStart + origOutDur + dt;
      const points = getSnapPoints(clip.id);
      const snappedTlEnd = findSnap(rawTlEnd, snapThreshold, points);
      const newOutDur = Math.max(0.2, snappedTlEnd - origTlStart);
      clip.trimEnd = Math.max(clip.trimStart + 0.2, Math.min(clip.duration, clip.trimStart + newOutDur * spd));
      playheadTlTime = origTlStart + getClipOutDur(clip);
      editorInfo.textContent = `Fim: ${fmt(clip.trimEnd)} · Duração: ${fmt(getClipOutDur(clip))}`;
      syncTimelineRealtime();
      scheduleLivePreview(clip, Math.max(clip.trimStart, clip.trimEnd - 0.02));

    // ── MP3 clipe move ────────────────────────────────────────────────
    } else if (dragging.type === 'mp3-clip-move') {
      const c = mp3Clips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const outDur = getClipOutDur(c);
      const rawStart = dragging.origStart + dt;
      const points = getSnapPoints(c.id);
      let snapped = findSnap(rawStart, snapThreshold, points);
      if (snapped === rawStart) {
        const snappedEnd = findSnap(rawStart + outDur, snapThreshold, points);
        if (snappedEnd !== rawStart + outDur) snapped = snappedEnd - outDur;
      }
      c.timelineStart = Math.max(0, snapped);
      editorInfo.textContent = `MP3: ${fmt(c.timelineStart)}–${fmt(c.timelineStart + outDur)}`;
      syncTimelineRealtime();

    // ── MP3 trim L ───────────────────────────────────────────────────
    } else if (dragging.type === 'mp3-clip-l') {
      const c = mp3Clips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const rawTlStart = dragging.origStart + dt;
      const points = getSnapPoints(c.id);
      const snappedTlStart = findSnap(rawTlStart, snapThreshold, points);
      const dtSnapped = snappedTlStart - dragging.origStart;
      const maxShift = (c.trimEnd - 0.5) - dragging.origTrim;
      const clampedShift = Math.max(-dragging.origTrim, Math.min(maxShift, dtSnapped));
      const newTrimStart = Math.max(0, Math.min(c.trimEnd - 0.5, dragging.origTrim + clampedShift));
      c.trimStart = newTrimStart;
      c.timelineStart = Math.max(0, dragging.origStart + (newTrimStart - dragging.origTrim));
      syncTimelineRealtime();

    // ── MP3 trim R ───────────────────────────────────────────────────
    } else if (dragging.type === 'mp3-clip-r') {
      const c = mp3Clips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const origOutDur = dragging.origEnd - c.trimStart;
      const rawTlEnd = (c.timelineStart ?? dragging.origStart) + origOutDur + dt;
      const points = getSnapPoints(c.id);
      const snappedTlEnd = findSnap(rawTlEnd, snapThreshold, points);
      const newOutDur = Math.max(0.5, snappedTlEnd - (c.timelineStart ?? dragging.origStart));
      c.trimEnd = Math.max(c.trimStart + 0.5, Math.min(c.duration, c.trimStart + newOutDur));
      syncTimelineRealtime();

    // ── Audio clipe move ─────────────────────────────────────────────
    } else if (dragging.type === 'audio-clip-move') {
      const c = audioClips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const outDur = getClipOutDur(c);
      const rawStart = dragging.origStart + dt;
      const points = getSnapPoints(c.id);
      let snapped = findSnap(rawStart, snapThreshold, points);
      if (snapped === rawStart) {
        const snappedEnd = findSnap(rawStart + outDur, snapThreshold, points);
        if (snappedEnd !== rawStart + outDur) snapped = snappedEnd - outDur;
      }
      c.timelineStart = Math.max(0, snapped);
      editorInfo.textContent = `Áudio: ${fmt(c.timelineStart)}–${fmt(c.timelineStart + outDur)}`;
      syncTimelineRealtime();

    // ── Audio trim L ─────────────────────────────────────────────────
    } else if (dragging.type === 'audio-clip-l') {
      const c = audioClips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const rawTlStart = dragging.origStart + dt;
      const points = getSnapPoints(c.id);
      const snappedTlStart = findSnap(rawTlStart, snapThreshold, points);
      const dtSnapped = snappedTlStart - dragging.origStart;
      const maxShift = (c.trimEnd - 0.5) - dragging.origTrim;
      const clampedShift = Math.max(-dragging.origTrim, Math.min(maxShift, dtSnapped));
      const newTrimStart = Math.max(0, Math.min(c.trimEnd - 0.5, dragging.origTrim + clampedShift));
      c.trimStart = newTrimStart;
      c.timelineStart = Math.max(0, dragging.origStart + (newTrimStart - dragging.origTrim));
      syncTimelineRealtime();

    // ── Audio trim R ─────────────────────────────────────────────────
    } else if (dragging.type === 'audio-clip-r') {
      const c = audioClips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const origOutDur = dragging.origEnd - c.trimStart;
      const rawTlEnd = (c.timelineStart ?? dragging.origStart) + origOutDur + dt;
      const points = getSnapPoints(c.id);
      const snappedTlEnd = findSnap(rawTlEnd, snapThreshold, points);
      const newOutDur = Math.max(0.5, snappedTlEnd - (c.timelineStart ?? dragging.origStart));
      c.trimEnd = Math.max(c.trimStart + 0.5, Math.min(c.duration, c.trimStart + newOutDur));
      syncTimelineRealtime();

    // ── Fade resize ──────────────────────────────────────────────────
    } else if (dragging.type === 'fade-resize-in' || dragging.type === 'fade-resize-out') {
      const c = clips.find(cl => cl.id === dragging.clipId);
      if (!c) return;
      const maxFade = getClipOutDur(c) / 2;
      const sign = dragging.type === 'fade-resize-in' ? 1 : -1;
      const newDur = Math.max(0.1, Math.min(maxFade, dragging.origFadeDur + sign * dt));

      if (fadeSidesLinked) {
        c.fadeInDuration  = newDur;
        c.fadeOutDuration = newDur;
        c.fadeDuration    = newDur;
        editorInfo.textContent = `Fade In & Out: ${newDur.toFixed(2)}s (lados juntos)`;
      } else {
        if (dragging.type === 'fade-resize-in') {
          c.fadeInDuration = newDur;
          editorInfo.textContent = `Fade In: ${newDur.toFixed(2)}s (lado individual)`;
        } else {
          c.fadeOutDuration = newDur;
          editorInfo.textContent = `Fade Out: ${newDur.toFixed(2)}s (lado individual)`;
        }
      }
      renderFadeTrack();
      updateHeaderTimecodes();
      const previewSrc = dragging.type === 'fade-resize-in'
        ? c.trimStart + newDur * 0.45
        : Math.max(c.trimStart, c.trimEnd - newDur * 0.45);
      scheduleLivePreview(c, previewSrc);
    }
  });

  document.addEventListener('mouseup', () => {
    if (dragging) {
      if (dragging.type !== 'scrub-playhead' && dragMoved && preDragSnapshot) {
        undoStack.push(preDragSnapshot);
        if (undoStack.length > 50) undoStack.shift();
      }
      preDragSnapshot = null;
      (tracksWrap || trackVideo).querySelectorAll('.clip-video.dragging').forEach(el => el.classList.remove('dragging'));
      trackMp3.querySelectorAll('.clip-mp3.dragging').forEach(el => el.classList.remove('dragging'));
      trackAudio.querySelectorAll('.clip-audio.dragging').forEach(el => el.classList.remove('dragging'));

      if (dragging.type === 'v-move') {
        clips.sort((a, b) => (a.timelineStart ?? 0) - (b.timelineStart ?? 0));
      }
      if (dragging.type !== 'scrub-playhead') {
        renderAll();
      }
      hideSnapGuide();
      updateInfo();
      updateContextualButtons();
      refreshExportInfo();
    }
    setTimeout(() => { dragMoved = false; }, 10);
    dragging = null;
  });

  timelineRuler?.addEventListener('mousedown', (e) => {
    e.preventDefault();
    stopPreview();
    const rect = (tracksWrap || tracksScroll).getBoundingClientRect();
    const baseDur = getTimelineBaseDuration();
    if (rect.width && baseDur) {
      const tlT = Math.max(0, Math.min(baseDur, ((e.clientX - rect.left) / rect.width) * baseDur));
      playheadTlTime = tlT;
      updatePlayheads();
      updateHeaderTimecodes();
      updateContextualButtons();
      const res = findClipAt(tlT);
      if (res) {
        scheduleLivePreview(res.clip, res.clip.trimStart + res.localTlTime * (res.clip.speed || 1));
      }
    }
    dragging = { type: 'scrub-playhead', startX: e.clientX, origBaseDur: baseDur };
    dragMoved = false;
  });

  trackAudio?.addEventListener('click', onTimelineClick);
  trackMp3?.addEventListener('click', onTimelineClick);
  trackFade?.addEventListener('click', onTimelineClick);
  tracksWrap?.addEventListener('click', onTimelineClick);
  timelineRuler?.addEventListener('click', onTimelineClick);
}

// ═══════════════════════════════════════════════════════════════════════
// EXPORTAÇÃO
// ═══════════════════════════════════════════════════════════════════════

function getEffects(clip) {
  const fadeMode = clip?.fade || 'none';
  const hasSeparatedAudio = audioClips.length > 0;
  return {
    speed: clip.speed || 1,
    fadeIn:  fadeMode === 'in'  || fadeMode === 'both',
    fadeOut: fadeMode === 'out' || fadeMode === 'both',
    fadeInDuration: clip.fadeInDuration,
    fadeOutDuration: clip.fadeOutDuration,
    fadeDuration: clip.fadeDuration ?? FADE_DUR_DEFAULT,
    zoomAnim: !!clip.zoomAnim,
    audioVolume: hasSeparatedAudio ? 0 : parseInt(exportVidVol.value, 10),
  };
}

async function openExportModal() {
  if (!clips.length) return;
  const first = clips[0];
  exportPreview.src       = first.fileUrl;
  exportPreview.currentTime = first.trimStart;
  exportPath.value        = '';
  exportProgressWrap.classList.add('hidden');
  await refreshExportInfo();
  exportPanel.classList.remove('hidden');
}

function closeExportModal() {
  exportPanel.classList.add('hidden');
  exportPreview.removeAttribute('src');
}

async function refreshExportInfo() {
  if (!clips.length) return;
  const dur = getVideoTotalDuration();
  exportDuration.textContent = fmt(dur);
  exportResInfo.textContent  = exportResolution.value;

  if (clips.length === 1 && mp3Clips.length === 0 && audioClips.length === 0) {
    const clip = clips[0];
    try {
      const plan = await window.midiaPlayer.getExportPlan({
        inputPath: clip.path, outputPath: 'dummy.mp4',
        startTime: clip.trimStart, endTime: clip.trimEnd,
        resolution: exportResolution.value, effects: getEffects(clip),
      });
      exportSize.textContent = `~${fmtSize(plan.estimatedSize)}`;
      exportMode.textContent = plan.label;
    } catch { exportSize.textContent = '—'; }
  }
}

async function doExport() {
  if (!exportPath.value) { alert('Selecione onde salvar o vídeo.'); return; }
  exportSave.disabled = true;
  exportProgressWrap.classList.remove('hidden');

  window.midiaPlayer.onExportProgress((p) => {
    exportProgressFill.style.width = `${p}%`;
    exportProgressText.textContent = `Exportando ${p}%`;
  });

  try {
    let r;
    const audioOverlays = [];
    for (const c of audioClips) {
      audioOverlays.push({
        path: c.path,
        trimStart: c.trimStart || 0,
        trimEnd: c.trimEnd || c.duration,
        timelineStart: c.timelineStart ?? 0,
        volume: typeof c.volume === 'number' ? c.volume : 100,
      });
    }
    for (const c of mp3Clips) {
      audioOverlays.push({
        path: c.path,
        trimStart: c.trimStart || 0,
        trimEnd: c.trimEnd || c.duration,
        timelineStart: c.timelineStart ?? 0,
        volume: typeof c.volume === 'number' ? c.volume : 100,
      });
    }

    const hasAudioOverlays = audioOverlays.length > 0;

    // Se houver 1 clipe sem áudios extras, faz export direto
    if (clips.length === 1 && !hasAudioOverlays) {
      const clip = clips[0];
      r = await window.midiaPlayer.exportVideo({
        inputPath: clip.path, outputPath: exportPath.value,
        startTime: clip.trimStart, endTime: clip.trimEnd,
        resolution: exportResolution.value, effects: getEffects(clip),
      });
    } else {
      // Exportação multi-clipe com suporte completo a faixas de música e áudio
      r = await window.midiaPlayer.exportMultiClip({
        clips: clips.map(c => ({
          path: c.path,
          trimStart: c.trimStart, trimEnd: c.trimEnd,
          speed: c.speed || 1,
          volume: audioClips.length > 0 ? 0 : (typeof c.volume === 'number' ? c.volume : 100),
          fadeIn:  c.fade === 'in' || c.fade === 'both',
          fadeOut: c.fade === 'out' || c.fade === 'both',
          fadeInDuration: c.fadeInDuration,
          fadeOutDuration: c.fadeOutDuration,
          fadeDuration: c.fadeDuration ?? FADE_DUR_DEFAULT,
          zoomAnim: !!c.zoomAnim,
          timelineStart: c.timelineStart ?? 0,
        })),
        outputPath: exportPath.value,
        resolution: exportResolution.value,
        audioOverlays,
      });
    }

    if (clips.length > 0) {
      const mainClip = clips[0];
      const projTitle = `${baseName(mainClip.path)} – ${new Date().toLocaleDateString('pt-BR')}`;
      saveEditProject({
        mainPath: mainClip.path,
        title: projTitle,
        outputPath: r.outputPath,
        clips: clips.map(c => ({ ...c })),
        mp3Clips: mp3Clips.map(c => ({ ...c })),
        audioClips: audioClips.map(c => ({ ...c })),
        videoTracks: videoTracks.map(t => ({ ...t })),
        vidVol: parseInt(exportVidVol.value, 10),
      });
    }

    alert(`Salvo com sucesso!\n${r.outputPath}\n${fmtSize(r.size)}`);
    closeExportModal();
  } catch (e) {
    alert(`Erro ao exportar: ${e.message}`);
  } finally {
    exportSave.disabled = false;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// ABRIR / FECHAR EDITOR
// ═══════════════════════════════════════════════════════════════════════

export async function openEditor(filePath, savedProject = null) {
  const session = ++openSessionId;
  pausePlayerFn();

  const prepareEditorState = async () => {
    stopPreview();
    timelineZoom = 1.0;
    if (tracksScroll) tracksScroll.scrollLeft = 0;
    clips          = [];
    mp3Clips       = [];
    audioClips     = [];
    selectedClipId = null;
    selectedTarget = null;
    fadeSidesLinked = true;
    clipboardItem  = null;
    playheadTlTime = 0;
    previewClipIdx = -1;
    undoStack      = [];

    [trackMp3, trackAudio, trackFade].forEach(t => {
      t.classList.add('track-hidden');
      t.classList.remove('track-removing');
    });
    trackLabels.querySelectorAll('.track-label-item').forEach(l => {
      if (!l.classList.contains('track-label-video')) l.classList.add('hidden');
    });

    editorVideo.muted = false;
    applyPreviewVolume();
    if (editorAudio) editorAudio.removeAttribute('src');
    if (editorVideoAudio) editorVideoAudio.removeAttribute('src');
    editorVideo.removeAttribute('src');
    editorVideo.removeAttribute('data-clip-path');
    if (slowmoBadge) slowmoBadge.classList.add('hidden');

    if (savedProject && savedProject.clips && savedProject.clips.length > 0) {
      if (savedProject.videoTracks && Array.isArray(savedProject.videoTracks) && savedProject.videoTracks.length > 0) {
        videoTracks = savedProject.videoTracks.map(t => ({ ...t }));
        videoTrackCounter = Math.max(...videoTracks.map(t => parseInt(t.id.replace(/\D/g, '') || '1', 10)), 1);
      } else {
        videoTracks = [{ id: 'v1', name: 'Vídeo 1', badge: 'V1' }];
        videoTrackCounter = 1;
      }

      for (const c of savedProject.clips) {
        const fileUrl = await window.midiaPlayer.toFileUrl(c.path);
        if (session !== openSessionId) return;
        clips.push({ ...c, fileUrl });
      }
      if (clips.length > 0) {
        selectTarget({ type: 'video', id: clips[0].id });
      }

      if (savedProject.mp3Clips) {
        for (const c of savedProject.mp3Clips) {
          const fileUrl = await window.midiaPlayer.toFileUrl(c.path);
          if (session !== openSessionId) return;
          mp3Clips.push({ ...c, fileUrl });
        }
      }
      if (savedProject.audioClips) {
        for (const c of savedProject.audioClips) {
          const fileUrl = await window.midiaPlayer.toFileUrl(c.path);
          if (session !== openSessionId) return;
          audioClips.push({ ...c, fileUrl });
        }
        if (audioClips.length > 0) editorVideo.muted = true;
      }
      if (savedProject.vidVol && exportVidVol) {
        exportVidVol.value = savedProject.vidVol;
        previewVol.value = Math.min(100, savedProject.vidVol);
      }
      syncTrackVisibilities();
    } else {
      videoTracks = [{ id: 'v1', name: 'Vídeo 1', badge: 'V1' }];
      videoTrackCounter = 1;
      trackMutes = { video: false, audio: false, mp3: false };
      trackLocks = { video: false, audio: false, mp3: false };

      if (filePath) {
        await addClipFromPath(filePath);
        if (session !== openSessionId) return;
        if (clips.length > 0) {
          selectTarget({ type: 'video', id: clips[0].id });
        }
      }
    }

    applyTimelineZoom();
    renderAll();
    renderMediaLibrary();
    applyPreviewVolume();
    updateContextualButtons();

    if (clips.length > 0) {
      seekToClipIdx(0, 0);
    }
  };

  if (editorView.classList.contains('hidden')) {
    await transitionBetweenViews({
      fromEl: playerView,
      toEl: editorView,
      label: savedProject ? 'Carregando projeto...' : 'Abrindo Editor...',
      onPrepare: prepareEditorState,
    });
  } else {
    await prepareEditorState();
  }
}

async function closeEditor() {
  if (document.fullscreenElement === editorPreviewPanel) {
    await document.exitFullscreen().catch(() => {});
  }
  await transitionBetweenViews({
    fromEl: editorView,
    toEl: playerView,
    label: 'Voltando ao Player...',
    onPrepare: () => {
      stopPreview();
      editorVideo.removeAttribute('src');
      editorVideo.removeAttribute('data-clip-path');
      if (editorAudio) editorAudio.removeAttribute('src');
      if (editorVideoAudio) editorVideoAudio.removeAttribute('src');
      clips = [];
      mp3Clips = [];
      audioClips = [];
      selectedClipId = null;
      selectedTarget = null;
      previewClipIdx = -1;
      onPlayVideoFn();
    },
  });
}

// ═══════════════════════════════════════════════════════════════════════
// INICIALIZAÇÃO
// ═══════════════════════════════════════════════════════════════════════

export function initEditor({ onPlayVideo, pausePlayer } = {}) {
  if (onPlayVideo) onPlayVideoFn = onPlayVideo;
  if (pausePlayer) pausePlayerFn = pausePlayer;

  btnBack?.addEventListener('click', closeEditor);
  btnSave?.addEventListener('click', openExportModal);
  btnStart?.addEventListener('click', playFromStart);
  btnPreview?.addEventListener('click', startPreview);
  btnPause?.addEventListener('click', pausePreview);

  // Tela cheia do preview do editor
  btnPreviewFullscreen?.addEventListener('click', () => {
    if (!editorPreviewPanel) return;
    if (document.fullscreenElement === editorPreviewPanel) {
      document.exitFullscreen().catch(() => {});
    } else {
      editorPreviewPanel.requestFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (!btnPreviewFullscreen) return;
    const isFs = document.fullscreenElement === editorPreviewPanel;
    btnPreviewFullscreen.innerHTML = icon(isFs ? 'fullscreenExit' : 'fullscreen', 15);
    btnPreviewFullscreen.title = isFs ? 'Sair da tela cheia do preview' : 'Tela cheia do preview';
  });

  // Botões de Desfazer / Copiar / Colar / Adicionar Vídeo
  btnUndo?.addEventListener('click', undo);
  btnCopyClip?.addEventListener('click', copySelected);
  btnPasteClip?.addEventListener('click', pasteClipboard);
  btnAddVideoTop?.addEventListener('click', addMedia);

  // Botões de Zoom da Timeline
  btnZoomIn?.addEventListener('click', () => setTimelineZoomLevel(timelineZoom + 0.25));
  btnZoomOut?.addEventListener('click', () => setTimelineZoomLevel(timelineZoom - 0.25));

  // Painel de Mídias do Projeto (Abrir Arquivos e Abrir Pasta)
  btnEditorOpenFiles?.addEventListener('click', async () => {
    if (isImportingMedia) return;
    isImportingMedia = true;
    try {
      const rawPaths = await window.midiaPlayer?.openFiles?.();
      const paths = [...new Set(rawPaths || [])];
      if (paths.length > 0) {
        setFromFiles(paths);
        renderMediaLibrary();
        if (!clips.length) {
          await addClipFromPath(paths[0]);
          if (clips.length > 0) {
            selectTarget({ type: 'video', id: clips[0].id });
            seekToClipIdx(0, 0);
          }
        }
      }
    } catch (err) {
      console.error('Erro ao abrir arquivos no editor:', err);
    } finally {
      isImportingMedia = false;
    }
  });

  btnEditorOpenFolder?.addEventListener('click', async () => {
    if (isImportingMedia) return;
    isImportingMedia = true;
    try {
      const tree = await window.midiaPlayer?.openFolder?.();
      if (tree?.children?.length) {
        setFromTree(tree);
        renderMediaLibrary();
        if (!clips.length) {
          const list = getFlatList();
          const firstVid = list.find(f => /\.(mp4|mkv|webm|avi|mov|m4v)$/i.test(f.path));
          if (firstVid) {
            await addClipFromPath(firstVid.path);
            if (clips.length > 0) {
              selectTarget({ type: 'video', id: clips[0].id });
              seekToClipIdx(0, 0);
            }
          }
        }
      }
    } catch (err) {
      console.error('Erro ao abrir pasta no editor:', err);
    } finally {
      isImportingMedia = false;
    }
  });

  // Cabeçalhos de Faixa (Mute e Lock)
  thMuteVideo?.addEventListener('click', () => toggleTrackMute('video'));
  thLockVideo?.addEventListener('click', () => toggleTrackLock('video'));
  thMuteAudio?.addEventListener('click', () => toggleTrackMute('audio'));
  thLockAudio?.addEventListener('click', () => toggleTrackLock('audio'));
  thMuteMp3?.addEventListener('click', () => toggleTrackMute('mp3'));
  thLockMp3?.addEventListener('click', () => toggleTrackLock('mp3'));

  // Ações contextuais
  btnCut?.addEventListener('click', executeCut);
  btnDeleteClip?.addEventListener('click', executeDelete);
  btnSplitAudio?.addEventListener('click', splitAudioFromVideo);
  btnAnimTable?.addEventListener('click', () => {
    if (animTablePanel) animTablePanel.classList.toggle('hidden');
  });

  // Botão vincular/desvincular fade na toolbar
  btnFadeLink?.addEventListener('click', () => {
    fadeSidesLinked = !fadeSidesLinked;
    updateFadeLinkButtonUI();
    editorInfo.textContent = fadeSidesLinked
      ? 'Fade: Lados vinculados (mesma duração nos dois lados).'
      : 'Fade: Lados individuais (durações independentes).';
  });

  // Tabela de animações ações
  animCloseBtn?.addEventListener('click', () => {
    if (animTablePanel) animTablePanel.classList.add('hidden');
  });
  btnToggleFadeIn?.addEventListener('click', toggleFadeIn);
  btnToggleFadeOut?.addEventListener('click', toggleFadeOut);
  btnToggleZoom?.addEventListener('click', toggleZoomAnim);

  // Botões (+) nas faixas da timeline (conforme layout)
  laneAddVideo?.addEventListener('click', (e) => {
    e.stopPropagation();
    addMedia();
  });
  laneAddMp3?.addEventListener('click', (e) => {
    e.stopPropagation();
    addMp3();
  });
  btnAddMp3?.addEventListener('click', () => {
    if (!clips.length) {
      editorInfo.textContent = 'Adicione um vídeo à timeline antes de incluir MP3.';
      return;
    }
    addMp3();
  });
  laneAddAudio?.addEventListener('click', (e) => {
    e.stopPropagation();
    splitAudioFromVideo();
  });

  // Sliders mini-toolbar
  previewVol?.addEventListener('input', () => {
    const pVal = parseInt(previewVol.value, 10);
    const mVal = parseInt(exportVidVol.value, 10);
    if (pVal > mVal) previewVol.value = mVal;
    applyPreviewVolume();
  });

  exportVidVol?.addEventListener('input', () => {
    const mixVal = parseInt(exportVidVol.value, 10);
    if (exportVidVal) exportVidVal.textContent = `${mixVal}%`;
    if (parseInt(previewVol.value, 10) > mixVal) previewVol.value = mixVal;

    if (selectedTarget?.type === 'video') {
      const sel = getSelectedClip();
      if (sel) {
        sel.volume = mixVal;
        renderClips();
      }
    } else if (selectedTarget?.type === 'audio') {
      const sel = getSelectedAudioClip();
      if (sel) {
        sel.volume = mixVal;
        renderAudioTrack();
      }
    } else if (selectedTarget?.type === 'mp3') {
      const sel = getSelectedMp3Clip();
      if (sel) {
        sel.volume = mixVal;
        renderMp3Track();
      }
    }
    applyPreviewVolume();
  });

  exportVidVol?.addEventListener('change', () => {
    pushUndo();
    renderAll();
  });

  editorSpeed?.addEventListener('input', () => {
    const sel = getSelectedClip();
    if (!sel) return;
    const spd = parseInt(editorSpeed.value, 10) / 100;
    sel.speed = spd;
    speedLbl.textContent = `${spd.toFixed(2)}×`;
    editorVideo.playbackRate = spd;
    if (slowmoBadge && slowmoVal) {
      if (spd < 1) {
        slowmoVal.textContent = `${spd.toFixed(2)}×`;
        slowmoBadge.classList.remove('hidden');
      } else {
        slowmoBadge.classList.add('hidden');
      }
    }
    syncTimelineRealtime();
    updateInfo();
  });

  editorSpeed?.addEventListener('change', () => {
    pushUndo();
    renderAll();
  });

  // Modal export & Seletor de Arquivo com caminho correto
  exportClose?.addEventListener('click', closeExportModal);
  exportCancel?.addEventListener('click', closeExportModal);
  exportResolution?.addEventListener('change', refreshExportInfo);

  exportBrowse?.addEventListener('click', async () => {
    const first = clips[0];
    const defaultName = `${baseName(first?.path || 'video')}_editado.mp4`;
    let p = null;
    try {
      if (window.midiaPlayer?.saveVideoDialog) {
        p = await window.midiaPlayer.saveVideoDialog(defaultName);
      } else if (window.midiaPlayer?.saveFile) {
        p = await window.midiaPlayer.saveFile({ defaultName });
      }
    } catch (err) {
      console.error('Erro ao abrir diálogo de salvar:', err);
    }
    if (p) {
      exportPath.value = p;
      refreshExportInfo();
    }
  });

  exportSave?.addEventListener('click', doExport);

  // Teclas de atalho e Clipboard (Ctrl+C / Ctrl+V / Ctrl+Z / S / Delete / Space)
  document.addEventListener('keydown', (e) => {
    if (editorView.classList.contains('hidden')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

    if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      copySelected();
    } else if (e.ctrlKey && (e.key === 'v' || e.key === 'V')) {
      e.preventDefault();
      pasteClipboard();
    } else if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      undo();
    } else if (e.code === 'KeyS' && !e.ctrlKey) {
      e.preventDefault();
      executeCut();
    } else if (e.code === 'Delete' || e.code === 'Backspace') {
      e.preventDefault();
      executeDelete();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (previewActive) pausePreview();
      else startPreview();
    }
  });

  // Zoom da timeline (Ctrl + Scroll)
  tracksScroll?.addEventListener('wheel', (e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const rect   = tracksScroll.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const contentX = tracksScroll.scrollLeft + mouseX;
      const currentW = tracksWrap.offsetWidth || 1;
      const ratio  = contentX / currentW;

      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      timelineZoom = Math.max(1.0, Math.min(10.0, timelineZoom + delta));
      applyTimelineZoom();

      const newW = tracksWrap.offsetWidth;
      tracksScroll.scrollLeft = ratio * newW - mouseX;
    }
  }, { passive: false });

  setupDrag();
}
