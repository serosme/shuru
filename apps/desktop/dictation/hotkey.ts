import koffi from 'koffi'
import * as win from './win32.ts'

const HOLD_MS = 150
const VK_CAPITAL = 0x14
const LLKHF_INJECTED = 0x10

export function startHotkey(begin: () => void, end: () => void) {
  let pressedAt: number | undefined
  let timer = 0
  let stopped = false

  function cancelTimer() {
    if (timer)
      win.killTimer(null, timer)
    timer = 0
  }

  // 钩子同步决定是否拦截，录音、粘贴及界面操作留到回调返回后执行。
  function defer(action: () => void) {
    setImmediate(() => {
      if (!stopped)
        action()
    })
  }

  function onTimer(_window: bigint, _message: number, id: number) {
    if (!timer || Number(id) !== timer)
      return
    cancelTimer()
    defer(begin)
  }

  function toggle() {
    win.tap(VK_CAPITAL)
  }

  const timerCallback = koffi.register(onTimer, koffi.pointer(win.timerProc))
  function onKey(code: number, message: number, data: bigint) {
    // KBDLLHOOKSTRUCT 的 flags 和 time 分别位于偏移 8、12。放行短按补发的模拟键。
    if (code < 0 || stopped || koffi.decode.uint32(data) !== VK_CAPITAL || (koffi.decode(data, 8, 'uint32_t') & LLKHF_INJECTED))
      return win.next(null, code, message, data)

    const time: number = koffi.decode(data, 12, 'uint32_t')
    const down = message === 0x100 || message === 0x104
    if (down) {
      if (pressedAt !== undefined)
        return 1
      // 按系统事件时间补偿消息排队延迟，按无符号 32 位处理计时回绕。
      const elapsed = (win.getTickCount() - time) >>> 0
      timer = Number(win.setTimer(null, 0, Math.max(10, HOLD_MS - elapsed), timerCallback))
      if (!timer)
        return win.next(null, code, message, data)
      pressedAt = time
    }
    else {
      if (pressedAt === undefined)
        return win.next(null, code, message, data)
      if (!timer)
        defer(end)
      else if (((time - pressedAt) >>> 0) < HOLD_MS)
        defer(toggle)
      cancelTimer()
      pressedAt = undefined
    }
    return 1
  }

  const callback = koffi.register(onKey, koffi.pointer(win.hookProc))
  const hook = win.install(13, callback, win.moduleHandle, 0) // WH_KEYBOARD_LL

  function stop() {
    if (stopped)
      return
    stopped = true
    cancelTimer()
    if (hook)
      win.unhook(hook)
    koffi.unregister(callback)
    koffi.unregister(timerCallback)
  }

  if (!hook) {
    stop()
    throw new Error('无法安装 Caps Lock 键盘钩子')
  }

  return {
    stop,
    paste() {
      if (!stopped)
        win.tap(0x11, 0x56) // Ctrl+V
    },
  }
}
