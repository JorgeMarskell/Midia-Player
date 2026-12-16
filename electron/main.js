const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { probeVideo, estimateSize, getExportPlan, exportVideo, exportMultiClip } = require('./ffmpeg-service');
const { loadSetupConfig, applySetupOptions } = require('./windows-setup');
const { buildFolderTree, flattenTree } = require('./folder-tree');

app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const VIDEO_EXTENSIONS = new Set([
  '.mp4', '.webm', '.ogg', '.mkv', '.avi', '.mov', '.m4v', '.wmv', '.flv', '.mpeg', '.mpg', '.3gp',
]);

const isDev = !app.isPackaged;
let mainWindow = null;
let pendingFile = null;

if (process.platform === 'win32') {
  app.setAppUserModelId('com.midiaplayer.app');
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const file = findVideoArg(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (file) mainWindow.webContents.send('file:open', file);
    } else if (file) {
      pendingFile = file;
    }
  });
}

function findVideoArg(argv) {
  return argv.find((arg) => {
    try {
      return fs.existsSync(arg) && VIDEO_EXTENSIONS.has(path.extname(arg).toLowerCase());
    } catch {
      return false;
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 400,
    backgroundColor: '#1E1E1E',
    show: false,
    title: 'MidiaPlayer',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('did-finish-load', () => {
    const file = pendingFile || findVideoArg(process.argv);
    if (file) {
      mainWindow.webContents.send('file:open', file);
      pendingFile = null;
    }

    const config = loadSetupConfig();
    if (!config.setupCompleted) {
      mainWindow.webContents.send('setup:show');
    }
  });
}


ipcMain.handle('dialog:openFiles', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Abrir vídeos',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Vídeos', extensions: ['mp4', 'webm', 'ogg', 'mkv', 'avi', 'mov', 'm4v', 'wmv', 'flv', 'mpeg', 'mpg', '3gp'] },
      { name: 'Todos os arquivos', extensions: ['*'] },
    ],
  });

  if (canceled || !filePaths.length) return [];
  return filePaths;
});

ipcMain.handle('dialog:openFolder', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Abrir pasta de vídeos',
    properties: ['openDirectory'],
  });

  if (canceled || !filePaths.length) return null;
  return buildFolderTree(filePaths[0]);
});

ipcMain.handle('dialog:openAudio', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Selecionar MP3',
    properties: ['openFile'],
    filters: [{ name: 'MP3', extensions: ['mp3'] }],
  });
  if (canceled || !filePaths.length) return null;
  return filePaths[0];
});

ipcMain.handle('audio:probe', async (_e, p) => {
  const { probeMedia } = require('./ffmpeg-service');
  return probeMedia(p);
});

ipcMain.handle('dialog:saveVideo', async (_event, defaultName) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Salvar vídeo editado',
    defaultPath: defaultName || 'video_editado.mp4',
    filters: [{ name: 'MP4', extensions: ['mp4'] }],
  });

  if (canceled || !filePath) return null;
  return filePath.endsWith('.mp4') ? filePath : `${filePath}.mp4`;
});

ipcMain.handle('path:toFileUrl', (_event, filePath) => {
  if (!filePath) return '';
  return pathToFileURL(filePath).href;
});

ipcMain.handle('video:probe', async (_event, inputPath) => probeVideo(inputPath));

ipcMain.handle('video:estimateSize', async (_event, opts) => {
  const plan = await getExportPlan(
    opts.inputPath, opts.outputPath || `${opts.inputPath}.mp4`,
    opts.startTime, opts.endTime, opts.resolution, opts.effects || {},
  );
  return { size: plan.estimatedSize, mode: plan.mode, label: plan.label };
});

ipcMain.handle('video:getExportPlan', (_event, opts) =>
  getExportPlan(
    opts.inputPath, opts.outputPath || `${opts.inputPath}.mp4`,
    opts.startTime, opts.endTime, opts.resolution, opts.effects || {},
  ),
);

ipcMain.handle('video:export', async (event, opts) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return exportVideo({
    ...opts,
    onProgress: (pct) => win?.webContents.send('export:progress', pct),
  });
});

ipcMain.handle('setup:getConfig', () => loadSetupConfig());

ipcMain.handle('setup:apply', (_event, options) => applySetupOptions(options));

ipcMain.handle('file:rename', async (_event, oldPath, newName) => {
  if (!oldPath || !newName) throw new Error('Caminho ou nome inválido');
  const dir = path.dirname(oldPath);
  const ext = path.extname(oldPath);
  let cleanName = newName.trim();
  if (!cleanName.toLowerCase().endsWith(ext.toLowerCase())) {
    cleanName += ext;
  }
  const newPath = path.join(dir, cleanName);
  if (newPath !== oldPath) {
    if (fs.existsSync(newPath)) throw new Error('Já existe um arquivo com esse nome');
    fs.renameSync(oldPath, newPath);
  }
  return { ok: true, newPath, newName: cleanName };
});

ipcMain.handle('video:exportMulti', async (event, opts) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return exportMultiClip({
    ...opts,
    onProgress: (pct) => win?.webContents.send('export:progress', pct),
  });
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
