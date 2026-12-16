const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('midiaPlayer', {
  openFiles: () => ipcRenderer.invoke('dialog:openFiles'),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  openAudio: () => ipcRenderer.invoke('dialog:openAudio'),
  probeAudio: (p) => ipcRenderer.invoke('audio:probe', p),
  saveVideoDialog: (defaultName) => ipcRenderer.invoke('dialog:saveVideo', defaultName),
  saveFile: (opts) => ipcRenderer.invoke('dialog:saveVideo', typeof opts === 'string' ? opts : opts?.defaultName),
  toFileUrl: (filePath) => ipcRenderer.invoke('path:toFileUrl', filePath),
  probeVideo: (inputPath) => ipcRenderer.invoke('video:probe', inputPath),
  estimateSize: (opts) => ipcRenderer.invoke('video:estimateSize', opts),
  getExportPlan: (opts) => ipcRenderer.invoke('video:getExportPlan', opts),
  exportVideo: (opts) => ipcRenderer.invoke('video:export', opts),
  exportMultiClip: (opts) => ipcRenderer.invoke('video:exportMulti', opts),
  getSetupConfig: () => ipcRenderer.invoke('setup:getConfig'),
  applySetup: (options) => ipcRenderer.invoke('setup:apply', options),
  renameFile: (oldPath, newName) => ipcRenderer.invoke('file:rename', oldPath, newName),
  onOpenFile: (cb) => ipcRenderer.on('file:open', (_e, path) => cb(path)),
  onSetupShow: (cb) => ipcRenderer.on('setup:show', () => cb()),
  onExportProgress: (cb) => ipcRenderer.on('export:progress', (_e, pct) => cb(pct)),
});
