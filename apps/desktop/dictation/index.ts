import type { Settings } from '../schema.ts'
import { app, clipboard } from 'electron'
import { record, transcribe } from './asr.ts'
import { startHotkey } from './hotkey.ts'

const MAX_RECORDING_MS = 120_000

export function startDictation(getSettings: () => Settings) {
  let session: ReturnType<typeof record> | undefined
  let limit: NodeJS.Timeout | undefined
  let phase: 'idle' | 'recording' | 'working' = 'idle'
  let quitting = false

  function begin() {
    if (phase !== 'idle')
      return
    phase = 'recording'
    session = record()
    limit = setTimeout(cancel, MAX_RECORDING_MS)
    // 松键时统一处理录音错误，包括麦克风尚未打开就已松键的情况。
    session.catch(error => console.error(error))
  }

  function stopRecording() {
    clearTimeout(limit)
    const current = session
    session = undefined
    return current?.then(mic => mic.stop())
  }

  function cancel() {
    const pending = stopRecording()
    if (!pending) {
      phase = 'idle'
      return
    }
    void pending.catch(error => console.error(error)).finally(() => {
      phase = 'idle'
    })
  }

  const hotkey = startHotkey(begin, end)

  async function end() {
    const pending = stopRecording()
    if (!pending)
      return
    phase = 'working'
    try {
      const pcm = await pending
      if (quitting)
        return
      const text = await transcribe(pcm, getSettings().asr)
      if (text && !quitting) {
        clipboard.writeText(text)
        hotkey.paste()
      }
    }
    catch (error) {
      console.error(error)
    }
    finally {
      phase = 'idle'
    }
  }

  app.once('before-quit', () => {
    quitting = true
    hotkey.stop()
    cancel()
  })
}
