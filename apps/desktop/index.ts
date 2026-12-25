import { app } from 'electron'
import { startDictation } from './dictation/index.ts'
import { watchForeground } from './ime.ts'
import { publishState, registerIpcHandlers } from './ipc.ts'
import { readSettings } from './settings.ts'
import { createTray } from './tray.ts'
import { openHomeWindow, waitForDevServer } from './windows.ts'

app.commandLine.appendSwitch('lang', 'zh-CN')

if (!app.requestSingleInstanceLock()) {
  app.quit()
}
else {
  let ready = false
  let showRequested = false
  app.on('second-instance', () => {
    if (ready)
      void openHomeWindow()
    else
      showRequested = true
  })

  app.whenReady()
    .then(async () => {
      if (!app.isPackaged)
        await waitForDevServer()

      const state = {
        settings: readSettings(),
        recent: [],
      }
      registerIpcHandlers(state)
      app.once('will-quit', watchForeground(state, publishState))
      startDictation(() => state.settings)
      createTray()

      ready = true
      await openHomeWindow(showRequested || !state.settings.general.silentStart || !state.settings.asr.sk)
    })
    .catch((error) => {
      console.error(error)
      app.quit()
    })
}
