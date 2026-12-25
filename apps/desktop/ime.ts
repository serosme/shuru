import type { State } from '../renderer/shared/ipc.ts'
import { Buffer } from 'node:buffer'
import path from 'node:path'
import process from 'node:process'
import koffi from 'koffi'

const user = koffi.load('user32.dll')
const kernel = koffi.load('kernel32.dll')
const imm = koffi.load('imm32.dll')
const foreground = user.func('uintptr_t GetForegroundWindow()')
const getThread = user.func('uint32_t GetWindowThreadProcessId(uintptr_t, _Out_ uint32_t *)')
const getInfo = user.func('int GetGUIThreadInfo(uint32_t, void *)')
const defaultIme = imm.func('uintptr_t ImmGetDefaultIMEWnd(uintptr_t)')
const send = user.func('intptr_t SendMessageTimeoutW(uintptr_t, uint32_t, uintptr_t, intptr_t, uint32_t, uint32_t, _Out_ uintptr_t *)')
const open = kernel.func('uintptr_t OpenProcess(uint32_t, int, uint32_t)')
const query = kernel.func('int QueryFullProcessImageNameW(uintptr_t, uint32_t, void *, _Inout_ uint32_t *)')
const close = kernel.func('int CloseHandle(uintptr_t)')
const proc = koffi.proto('void __stdcall EventProc(uintptr_t,uint32_t,uintptr_t,int,int,uint32_t,uint32_t)')
const hook = user.func('uintptr_t SetWinEventHook(uint32_t,uint32_t,uintptr_t,EventProc *,uint32_t,uint32_t,uint32_t)')
const unhook = user.func('int UnhookWinEvent(uintptr_t)')

function processName(pid: number) {
  const handle = open(0x1000, 0, pid)
  if (!handle)
    return ''
  try {
    const size = [32768]
    const buffer = Buffer.alloc(size[0] * 2)
    return query(handle, 0, buffer, size)
      ? path.basename(buffer.toString('utf16le', 0, size[0] * 2))
      : ''
  }
  finally {
    close(handle)
  }
}

function focusedIme(thread: number) {
  // x64 下 GUITHREADINFO 的 hwndFocus 位于偏移 16。
  const info = Buffer.alloc(72)
  info.writeUInt32LE(info.length)
  if (!getInfo(thread, info))
    return 0
  const focus = Number(info.readBigUInt64LE(16))
  return focus && defaultIme(focus)
}

const IMC_GETOPENSTATUS = 5
const IMC_GETCONVERSIONMODE = 1
const IMC_SETCONVERSIONMODE = 2
const PINYIN_CHINESE = 1025
const PINYIN_ENGLISH = 0

function useEnglish(hwnd: number, thread: number) {
  const ime = focusedIme(thread)
  if (!ime)
    return
  function control(command: number, value = 0) {
    const result = [0]
    if (foreground() === hwnd && focusedIme(thread) === ime && send(ime, 0x283, command, value, 0x22, 100, result))
      return result[0]
  }
  // 仅处理实测有效的微软拼音中文模式，英文状态为 0，不模拟按键。
  if (control(IMC_GETOPENSTATUS) === 1 && control(IMC_GETCONVERSIONMODE) === PINYIN_CHINESE)
    control(IMC_SETCONVERSIONMODE, PINYIN_ENGLISH)
}

function processNames(names: string[]) {
  return new Set(names.map(name => name.trim().toLowerCase()))
}

export function watchForeground(state: State, publish: (changes: Pick<State, 'recent'>) => void) {
  let names = state.settings.ime.englishProcesses
  let processes = processNames(names)

  function onProcess(name: string) {
    const key = name.toLowerCase()
    const previous = state.recent[0]
    if (previous?.toLowerCase() !== key) {
      state.recent = previous
        ? [name, previous]
        : [name]
      publish({ recent: state.recent })
    }
    if (names !== state.settings.ime.englishProcesses) {
      names = state.settings.ime.englishProcesses
      processes = processNames(names)
    }
    return processes.has(key)
  }

  let timer: ReturnType<typeof setTimeout>
  let active = 0
  function changed() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      // 事件到达时前台窗口可能仍是旧窗口，因此只比较稳定后的窗口，并忽略短暂弹窗。
      const hwnd = foreground()
      if (!hwnd || hwnd === active)
        return
      active = hwnd
      const pid = [0]
      const thread = getThread(hwnd, pid)
      if (!thread || pid[0] === process.pid)
        return
      const name = processName(pid[0])
      if (name && onProcess(name))
        useEnglish(hwnd, thread)
    }, 80)
  }

  // Electron 主线程已有 Windows 消息循环，因此仅监听 EVENT_SYSTEM_FOREGROUND。
  const callback = koffi.register(changed, koffi.pointer(proc))
  const handle = hook(3, 3, 0, callback, 0, 0, 0)
  if (!handle) {
    koffi.unregister(callback)
    throw new Error('无法监听前台窗口')
  }
  changed()
  return () => {
    clearTimeout(timer)
    unhook(handle)
    koffi.unregister(callback)
  }
}
