import { Buffer } from 'node:buffer'
import koffi from 'koffi'

const user32 = koffi.load('user32.dll')
const kernel32 = koffi.load('kernel32.dll')
export const hookProc = koffi.proto('intptr_t __stdcall HookProc(int, uintptr_t, void *)')
export const timerProc = koffi.proto('void __stdcall TimerProc(void *, uint32_t, uintptr_t, uint32_t)')
export const moduleHandle = kernel32.func('void * __stdcall GetModuleHandleW(void *)')(null)
export const getTickCount = kernel32.func('uint32_t __stdcall GetTickCount()')
export const install = user32.func('void * __stdcall SetWindowsHookExW(int, HookProc *, void *, uint32_t)')
export const unhook = user32.func('int __stdcall UnhookWindowsHookEx(void *)')
export const next = user32.func('intptr_t __stdcall CallNextHookEx(void *, int, uintptr_t, void *)')
export const setTimer = user32.func('uintptr_t __stdcall SetTimer(void *, uintptr_t, uint32_t, TimerProc *)')
export const killTimer = user32.func('int __stdcall KillTimer(void *, uintptr_t)')
const sendInput = user32.func('uint32_t __stdcall SendInput(uint32_t, void *, int)')

// INPUT 联合体在 64 位 Windows 上按 8 字节对齐，32 位上按 4 字节对齐。
const offset = koffi.sizeof('void *')
const size = offset === 8
  ? 40
  : 28

const KEYEVENTF_KEYUP = 0x02
const KEYEVENTF_UNICODE = 0x04

function sendKeys(value: number | string) {
  const unicode = typeof value === 'string'
  const length = unicode ? value.length : 1
  const count = length * 2
  const inputs = Buffer.alloc(size * count)
  for (let i = 0; i < count; i++) {
    const base = size * i
    inputs.writeUInt32LE(1, base) // INPUT_KEYBOARD
    // Unicode 输入按 UTF-16 码元依次发送按下和释放事件，wVk 保持为零。
    if (unicode)
      inputs.writeUInt16LE(value.charCodeAt(i >> 1), base + offset + 2)
    else
      inputs.writeUInt16LE(value, base + offset)
    const flags = (unicode ? KEYEVENTF_UNICODE : 0) | (i % 2
      ? KEYEVENTF_KEYUP
      : 0)
    inputs.writeUInt32LE(flags, base + offset + 4)
  }
  if (sendInput(count, inputs, size) !== count)
    console.error('未能发送全部键盘输入事件')
}

export function tap(key: number) {
  sendKeys(key)
}

export function typeText(text: string) {
  sendKeys(text)
}
