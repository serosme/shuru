import type { BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { app, BrowserWindow } from 'electron'

const closing = new WeakSet<BrowserWindow>()
let quitting = false
let homeWindow: BrowserWindow | undefined

const devUrl = 'http://localhost:3000'

const options: BrowserWindowConstructorOptions = {
  width: 1440,
  height: 900,
  titleBarStyle: 'hidden',
  icon: join(import.meta.dirname, 'assets/icon.ico'),
  webPreferences: {
    preload: join(import.meta.dirname, 'preload.cjs'),
    contextIsolation: true,
    nodeIntegration: false,
    backgroundThrottling: false,
  },
}

app.on('before-quit', () => {
  quitting = true
})

// 关闭所有窗口不会退出应用，应用继续驻留托盘。
app.on('window-all-closed', () => {})

// 通过托盘关闭窗口时走正常关闭流程，让页面在卸载前保存未提交的设置。
export function closeWindow(win: BrowserWindow) {
  closing.add(win)
  win.close()
}

// Nuxt 与 Electron 并行启动，开发环境需要等待首页不再返回 503 启动页。
export async function waitForDevServer() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    const response = await fetch(devUrl, { method: 'HEAD' }).catch(() => undefined)
    if (response?.ok)
      return
    await delay(200)
  }
  throw new Error('Nuxt 开发服务未能启动')
}

/** 打开主页窗口，已有窗口时聚焦。 */
export async function openHomeWindow(show = true): Promise<void> {
  if (homeWindow) {
    if (show) {
      homeWindow.show()
      homeWindow.focus()
    }
    return
  }

  const win = new BrowserWindow({ ...options, title: '主页', show })

  win.on('close', (event) => {
    if (quitting || closing.delete(win))
      return
    event.preventDefault()
    win.hide()
  })
  win.once('closed', () => {
    homeWindow = undefined
  })
  homeWindow = win

  try {
    if (app.isPackaged)
      await win.loadFile(join(process.resourcesPath, 'public/index.html'), { hash: '/' })
    else
      await win.loadURL(`${devUrl}/#/`)
  }
  catch (error) {
    if (win.isDestroyed())
      return
    win.destroy()
    throw error
  }
}

/** 返回主页窗口。 */
export function getHomeWindow() {
  return homeWindow
}

export function showDevTools(win: BrowserWindow) {
  const { webContents } = win

  if (webContents.isDevToolsOpened()) {
    webContents.devToolsWebContents?.focus()
    return
  }

  webContents.openDevTools({ mode: 'detach' })
}
