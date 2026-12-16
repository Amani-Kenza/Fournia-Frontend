const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fourniaHardware', {
  printReceipt: (receiptData) => ipcRenderer.invoke('hardware:print-receipt', receiptData),
  kickCashDrawer: (reason) => ipcRenderer.invoke('hardware:kick-cash-drawer', reason),
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
  setAuthToken: (token) => ipcRenderer.invoke('auth:set-token', token),
  getAuthToken: () => ipcRenderer.invoke('auth:get-token'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },
  isDesktop: true,
});
