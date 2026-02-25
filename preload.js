const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  scanFolder: (path) => ipcRenderer.invoke('scan-folder', path),
  getFolderTree: (path, depth) => ipcRenderer.invoke('get-folder-tree', path, depth),
  getFolderFiles: (path, options) => ipcRenderer.invoke('get-folder-files', path, options),
  analyzeFile: (fileInfo) => ipcRenderer.invoke('analyze-file', fileInfo),
  analyzeFolder: (folderPath) => ipcRenderer.invoke('analyze-folder', folderPath),
  deleteFiles: (files) => ipcRenderer.invoke('delete-files', files),
  getInstalledApps: () => ipcRenderer.invoke('get-installed-apps'),
  getAppDetails: (app) => ipcRenderer.invoke('get-app-details', app),
  watchFolder: (path) => ipcRenderer.invoke('watch-folder', path),
  chat: (data) => ipcRenderer.invoke('chat', data),
  
  onNavigate: (callback) => ipcRenderer.on('navigate', (event, page) => callback(page)),
  onToggleTheme: (callback) => ipcRenderer.on('toggle-theme', () => callback()),
  onShowAbout: (callback) => ipcRenderer.on('show-about', () => callback()),
  onFileAdded: (callback) => ipcRenderer.on('file-added', (event, file) => callback(file)),
  
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
