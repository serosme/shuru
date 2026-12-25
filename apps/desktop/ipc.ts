import type { State } from '../renderer/shared/ipc.ts'
import type { SettingsPatch } from './schema.ts'
import { BrowserWindow, ipcMain } from 'electron'
import { defaults, mergeSettings } from './schema.ts'
import { writeSettings } from './settings.ts'
import { getHomeWindow } from './windows.ts'

export function publishState(changes: Partial<State>) {
  const win = getHomeWindow()
  if (!win || win.isDestroyed() || win.webContents.isDestroyed())
    return
  win.webContents.send('state', changes)
}

export function registerIpcHandlers(state: State) {
  ipcMain.handle('window:hide', event =>
    BrowserWindow.fromWebContents(event.sender)?.hide())

  ipcMain.handle('state:get', () => state)

  ipcMain.handle('settings:save', (_, changes?: SettingsPatch) => {
    const settings = changes
      ? mergeSettings(state.settings, changes)
      : defaults()
    writeSettings(settings)
    state.settings = settings
    publishState({ settings })
  })
}
