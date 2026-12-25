import type { BrowserWindow, MenuItemConstructorOptions } from 'electron'
import path from 'node:path'
import { app, Menu, Tray } from 'electron'
import { appTitle } from './name.ts'
import { closeWindow, getHomeWindow, openHomeWindow, showDevTools } from './windows.ts'

let tray: Tray | undefined

/** 常驻托盘，负责打开窗口、管理窗口、重启和退出。 */
export function createTray() {
  // 图标尺寸为 32×32，Electron 会根据 DPI 缩放到 16。
  tray = new Tray(path.join(import.meta.dirname, 'assets/tray.png'))
  tray.setToolTip(appTitle)
  refresh()

  // 单击托盘图标显示主页。
  tray.on('click', () => void openHomeWindow())

  app.on('browser-window-created', (_event, win) => {
    win.on('closed', () => setImmediate(refresh))
    setImmediate(refresh)
  })

  app.on('will-quit', () => tray?.destroy())
}

function windowMenu(win: BrowserWindow): MenuItemConstructorOptions[] {
  return [
    {
      label: '显示',
      click: () => {
        win.show()
        win.focus()
      },
    },
    {
      label: '隐藏',
      click: () => win.hide(),
    },
    {
      label: '开发者工具',
      click: () => showDevTools(win),
    },
    { type: 'separator' },
    {
      label: '关闭',
      click: () => closeWindow(win),
    },
  ]
}

/** 为每个窗口生成子菜单，并添加进程级操作。 */
function refresh() {
  if (!tray || tray.isDestroyed())
    return

  const homeWindow = getHomeWindow()
  const template: MenuItemConstructorOptions[] = homeWindow
    ? [
        {
          label: '主页',
          submenu: windowMenu(homeWindow),
        },
        { type: 'separator' },
      ]
    : []

  template.push(
    {
      label: '重启',
      click: () => {
        app.relaunch()
        app.quit()
      },
    },
    {
      label: '退出',
      click: () => app.quit(),
    },
  )

  tray.setContextMenu(Menu.buildFromTemplate(template))
}
