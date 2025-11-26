const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stoicAPI', {
  getDailyLogs: () => ipcRenderer.invoke('get-daily-logs'),
  getTemplate: (name) => ipcRenderer.invoke('get-template', name),
  getTemplates: () => ipcRenderer.invoke('get-templates'),
  getWeeklyLogs: () => ipcRenderer.invoke('get-weekly-logs'),
  saveLog: (data) => ipcRenderer.invoke('save-log', data),
});
