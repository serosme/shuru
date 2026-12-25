import type { OpenWindowPayload, State } from '../renderer/shared/ipc.ts'
import type { SettingsPatch } from './schema.ts'
import { BrowserWindow, ipcMain } from 'electron'
import { defaults, mergeSettings } from './schema.ts'
import { writeSettings } from './settings.ts'
import { getWindows, openWindow } from './windows.ts'

export function publishState(changes: Partial<State>) {
  for (const { win } of getWindows()) {
    if (win.isDestroyed() || win.webContents.isDestroyed())
      continue
    win.webContents.send('state', changes)
  }
}

export function registerIpcHandlers(state: State) {
  ipcMain.handle('window:hide', event =>
    BrowserWindow.fromWebContents(event.sender)?.hide())

  ipcMain.handle('window:open', (_, payload: OpenWindowPayload) =>
    openWindow(payload.name, payload.path))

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
