// @ts-check
const { contextBridge, ipcRenderer } = require('electron')

/** @type {import('../renderer/shared/ipc.ts').ElectronAPI} */
const api = {
  openWindow: payload => ipcRenderer.invoke('window:open', payload),
  hideWindow: () => ipcRenderer.invoke('window:hide'),
  getState: () => ipcRenderer.invoke('state:get'),
  saveSettings: changes => ipcRenderer.invoke('settings:save', changes),
  onState(listener) {
    /** @param {Electron.IpcRendererEvent} _event @param {Partial<import('../renderer/shared/ipc.ts').State>} changes */
    const receive = (_event, changes) => listener(changes)
    ipcRenderer.on('state', receive)
    return () => ipcRenderer.off('state', receive)
  },
}

contextBridge.exposeInMainWorld('electronAPI', api)
