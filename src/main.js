import { initEditor, setEditorEnabled, openEditor } from './editor.js';
import { initSetup } from './setup.js';
import { hydrateIcons, icon } from './icons.js';
import {
  renderTree, setFromFiles, setFromTree, getFlatList,
  findIndexByPath, setCurrentPath,
} from './playlist.js';

const VIDEO_EXT = /\.(mp4|webm|ogg|mkv|avi|mov|m4v|wmv|flv|mpeg|mpg|3gp)$/i;
const $ = (s) => document.querySelector(s);

hydrateIcons();

const playerView = $('#player-view');
const playerTitlebar = $('.player-titlebar');
const video = $('#video');
const dropZone = $('#drop-zone');
const welcome = $('#welcome');
const loading = $('#loading');
const controls = $('#controls');
const sidebar = $('#sidebar');
const playlistEl = $('#playlist');
const playlistCount = $('#playlist-count');
const nowPlaying = $('#now-playing');
const iconPlay = $('#icon-play');
const iconPause = $('#icon-pause');
const progressBar = $('#progress-bar');
const progressFill = $('#progress-fill');
const progressBuffer = $('#progress-buffer');
const progressThumb = $('#progress-thumb');
const progressHoverTime = $('#progress-hover-time');
const timeCurrent = $('#time-current');
const timeDuration = $('#time-duration');
const volumeSlider = $('#volume-slider');
const btnMute = $('#btn-mute');
const btnCloseSidebar = $('#btn-close-sidebar');
const btnFullscreen = $('#btn-fullscreen');
const btnPlayerMenu = $('#btn-player-menu');
const playerMenuPopup = $('#player-menu-popup');
const playerError = $('#player-error');
const playerErrorText = $('#player-error-text');
const btnErrorOpenEditor = $('#btn-error-open-editor');

let currentIndex = -1;
let isSeeking = false;
let lastVolume = 0.8;
let isMouseOverControls = false;

function fmt(s) {
  if (!isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export function pausePlayer() {
  if (video && !video.paused) {
    video.pause();
    iconPlay?.classList.remove('hidden');
    iconPause?.classList.add('hidden');
  }
}

function renderPlaylist() {
  renderTree(
    playlistEl,
    playlistCount,
    (path) => {
      const i = findIndexByPath(path);
      if (i >= 0) playIndex(i);
    },
    (project) => {
      if (project?.mainPath) {
        openEditor(project.mainPath, project);
      }
    }
  );
}

async function pathToUrl(p) {
  return window.midiaPlayer?.toFileUrl ? window.midiaPlayer.toFileUrl(p) : `file:///${encodeURI(p.replace(/\\/g, '/'))}`;
}

async function playIndex(index, startPaused = false) {
  const list = getFlatList();
  if (index < 0 || index >= list.length) return;
  currentIndex = index;
  const item = list[index];
  setCurrentPath(item.path);
  welcome.classList.add('hidden');
  playerError?.classList.add('hidden');
  controls.classList.remove('hidden');
  controls.classList.remove('controls-hidden');
  playerTitlebar?.classList.remove('titlebar-hidden');
  loading.classList.remove('hidden');
  nowPlaying.textContent = item.name;
  setEditorEnabled(true);
  renderPlaylist();

  try {
    const url = await pathToUrl(item.path);
    video.src = url;
    if (startPaused) {
      iconPlay.classList.remove('hidden');
      iconPause.classList.add('hidden');
      loading.classList.add('hidden');
    } else {
      await video.play();
      iconPlay.classList.add('hidden');
      iconPause.classList.remove('hidden');
    }
  } catch (e) {
    loading.classList.add('hidden');
  }
}

function playByPath(path) {
  const i = findIndexByPath(path);
  if (i >= 0) playIndex(i);
}

function addFiles(paths) {
  setFromFiles(paths);
  renderPlaylist();
  if (getFlatList().length) playIndex(0);
}

async function openFiles() {
  pausePlayer();
  const paths = await window.midiaPlayer.openFiles();
  if (paths?.length) addFiles(paths);
}

async function openFolder() {
  pausePlayer();
  const tree = await window.midiaPlayer.openFolder();
  if (tree?.children?.length) {
    setFromTree(tree);
    currentIndex = -1;
    renderPlaylist();
    playIndex(0, true);
  }
}

function togglePlay() {
  if (!video.src) return;
  if (video.paused) {
    video.play();
    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
  } else {
    video.pause();
    iconPlay.classList.remove('hidden');
    iconPause.classList.add('hidden');
  }
}

function playNext() {
  if (currentIndex < getFlatList().length - 1) playIndex(currentIndex + 1);
}

function playPrev() {
  if (video.currentTime > 3) video.currentTime = 0;
  else if (currentIndex > 0) playIndex(currentIndex - 1);
}

function seekTo(x) {
  const r = progressBar.getBoundingClientRect();
  if (!r.width || !video.duration) return;
  video.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * video.duration;
}

function updateMuteIcon(muted) {
  if (!btnMute) return;
  btnMute.innerHTML = icon(muted ? 'volumeMute' : 'volumeHigh', 18);
}

// ─── Video Event Listeners ────────────────────────────────────────────────
video.addEventListener('loadedmetadata', () => {
  loading.classList.add('hidden');
  playerError?.classList.add('hidden');
  timeDuration.textContent = fmt(video.duration);
});

video.addEventListener('canplay', () => {
  loading.classList.add('hidden');
});

video.addEventListener('error', () => {
  loading.classList.add('hidden');
  if (playerError) {
    playerError.classList.remove('hidden');
    playerErrorText.textContent = 'Formato ou codec de vídeo não suportado diretamente pelo player nativo. Você pode abri-lo e exportá-lo pelo Editor.';
  }
});

video.addEventListener('timeupdate', () => {
  if (!video.duration) return;
  const p = (video.currentTime / video.duration) * 100;
  progressFill.style.width = `${p}%`;
  progressThumb.style.left = `${p}%`;
  timeCurrent.textContent = fmt(video.currentTime);
});

video.addEventListener('progress', () => {
  if (video.duration && video.buffered.length) {
    progressBuffer.style.width = `${(video.buffered.end(video.buffered.length - 1) / video.duration) * 100}%`;
  }
});

video.addEventListener('ended', playNext);

// ─── Scrubber & Hover Time ───────────────────────────────────────────────
progressBar.addEventListener('mousedown', (e) => {
  isSeeking = true;
  seekTo(e.clientX);
});

progressBar.addEventListener('mousemove', (e) => {
  if (!video.duration) return;
  const r = progressBar.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const hoverSec = ratio * video.duration;
  if (progressHoverTime) {
    progressHoverTime.textContent = fmt(hoverSec);
    progressHoverTime.style.left = `${ratio * 100}%`;
    progressHoverTime.classList.remove('hidden');
  }
  if (isSeeking) seekTo(e.clientX);
});

progressBar.addEventListener('mouseleave', () => {
  if (progressHoverTime) progressHoverTime.classList.add('hidden');
});

document.addEventListener('mousemove', (e) => {
  if (isSeeking) seekTo(e.clientX);
});

document.addEventListener('mouseup', () => {
  isSeeking = false;
});

// ─── Auto-Hide Controls & Titlebar Sync ───────────────────────────────────
function showControls() {
  controls.classList.remove('controls-hidden');
  playerTitlebar?.classList.remove('titlebar-hidden');
}

function hideControls() {
  // Mantém a barra e o menu visíveis na tela inicial antes de carregar vídeo
  if (!video.src) return;
  if (isSeeking || isMouseOverControls) return;
  if (playerMenuPopup && !playerMenuPopup.classList.contains('hidden')) return;
  controls.classList.add('controls-hidden');
  playerTitlebar?.classList.add('titlebar-hidden');
}

controls.addEventListener('mouseenter', () => {
  isMouseOverControls = true;
  showControls();
});

controls.addEventListener('mouseleave', () => {
  isMouseOverControls = false;
  hideControls();
});

document.addEventListener('mousemove', (e) => {
  if (!playerView || playerView.classList.contains('hidden') || !video.src) return;
  const h = window.innerHeight;
  if (e.clientY >= h - 100) {
    showControls();
  } else if (!isMouseOverControls) {
    hideControls();
  }
});

document.addEventListener('mouseleave', () => {
  if (!playerView || playerView.classList.contains('hidden') || !video.src) return;
  isMouseOverControls = false;
  hideControls();
});

// ─── Controls & Bottom-Right Submenu ──────────────────────────────────────
$('#btn-play')?.addEventListener('click', togglePlay);
$('#btn-prev')?.addEventListener('click', playPrev);
$('#btn-next')?.addEventListener('click', playNext);
$('#btn-playlist')?.addEventListener('click', () => sidebar.classList.toggle('hidden'));
btnCloseSidebar?.addEventListener('click', () => sidebar.classList.add('hidden'));

btnErrorOpenEditor?.addEventListener('click', () => {
  const cur = getFlatList()[currentIndex]?.path;
  openEditor(cur);
});

btnFullscreen?.addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    (playerView || document.querySelector('.player-area'))?.requestFullscreen().catch(() => {});
  }
});

document.addEventListener('fullscreenchange', () => {
  if (!btnFullscreen) return;
  const isFs = document.fullscreenElement === playerView || document.fullscreenElement === document.querySelector('.player-area');
  btnFullscreen.innerHTML = icon(isFs ? 'fullscreenExit' : 'fullscreen', 18);
  btnFullscreen.title = isFs ? 'Sair da Tela Cheia (F11)' : 'Tela Cheia (F11)';
});

// Volume & Mute
volumeSlider?.addEventListener('input', () => {
  const val = volumeSlider.value / 100;
  video.volume = val;
  video.muted = (val === 0);
  updateMuteIcon(val === 0);
  if (val > 0) lastVolume = val;
});

btnMute?.addEventListener('click', () => {
  if (video.muted || video.volume === 0) {
    video.muted = false;
    const restore = lastVolume || 0.8;
    video.volume = restore;
    volumeSlider.value = restore * 100;
    updateMuteIcon(false);
  } else {
    lastVolume = video.volume;
    video.muted = true;
    volumeSlider.value = 0;
    updateMuteIcon(true);
  }
});
video.volume = 0.8;

// ─── Bottom-Right Submenu Popup ───────────────────────────────────────────
btnPlayerMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  playerMenuPopup?.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (
    playerMenuPopup &&
    !playerMenuPopup.contains(e.target) &&
    !btnPlayerMenu?.contains(e.target)
  ) {
    playerMenuPopup.classList.add('hidden');
  }
});

$('#menu-opt-open-video')?.addEventListener('click', () => {
  playerMenuPopup.classList.add('hidden');
  openFiles();
});

$('#menu-opt-open-folder')?.addEventListener('click', () => {
  playerMenuPopup.classList.add('hidden');
  openFolder();
});

$('#menu-opt-editor')?.addEventListener('click', async () => {
  playerMenuPopup.classList.add('hidden');
  pausePlayer();
  const cur = getFlatList()[currentIndex]?.path;
  if (cur) {
    await openEditor(cur);
  } else {
    const files = await window.midiaPlayer?.openFiles?.();
    if (files?.length) {
      await openEditor(files[0]);
    }
  }
});

$('#menu-opt-setup')?.addEventListener('click', () => {
  playerMenuPopup.classList.add('hidden');
  $('#setup-panel')?.classList.remove('hidden');
});

// Drag and drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const paths = [...e.dataTransfer.files].filter((f) => VIDEO_EXT.test(f.name)).map((f) => f.path || f.name);
  if (paths.length) addFiles(paths);
});

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || playerView.classList.contains('hidden')) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.code === 'ArrowLeft') { e.preventDefault(); video.currentTime = Math.max(0, video.currentTime - 5); }
  if (e.code === 'ArrowRight') { e.preventDefault(); video.currentTime = Math.min(video.duration || 0, video.currentTime + 5); }
});

initEditor({ pausePlayer, getCurrentVideoPath: () => getFlatList()[currentIndex]?.path, onPlayVideo: playByPath });
initSetup();

window.midiaPlayer?.onOpenFile?.((p) => { currentIndex = -1; addFiles([p]); });
