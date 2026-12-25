import type { BrowserWindowConstructorOptions } from 'electron'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { app, BrowserWindow } from 'electron'

const windows = new Map<string, BrowserWindow>()
const closing = new WeakSet<BrowserWindow>()
let quitting = false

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

/** 同名窗口已存在时聚焦，否则新建。name 同时作为托盘菜单中的显示名称。 */
export async function openWindow(name: string, path: string, show = true): Promise<void> {
  const existing = windows.get(name)
  if (existing) {
    if (show) {
      existing.show()
      existing.focus()
    }
    return
  }

  const win = new BrowserWindow({ ...options, title: name, show })

  win.on('close', (event) => {
    if (quitting || closing.delete(win))
      return
    event.preventDefault()
    win.hide()
  })
  win.once('closed', () => windows.delete(name))
  windows.set(name, win)

  try {
    if (app.isPackaged)
      await win.loadFile(join(process.resourcesPath, 'public/index.html'), { hash: path })
    else
      await win.loadURL(`${devUrl}/#${path}`)
  }
  catch (error) {
    if (win.isDestroyed())
      return
    win.destroy()
    throw error
  }
}

/** 打开主页窗口，名称同时作为托盘菜单中的显示名称。 */
export function openHomeWindow(show = true): Promise<void> {
  return openWindow('主页', '/', show)
}

/** 返回存活窗口，顺序与创建顺序一致。 */
export function getWindows() {
  return [...windows].map(([name, win]) => ({ name, win }))
}

export function showDevTools(win: BrowserWindow) {
  const { webContents } = win

  if (webContents.isDevToolsOpened()) {
    webContents.devToolsWebContents?.focus()
    return
  }

  webContents.openDevTools({ mode: 'detach' })
}
