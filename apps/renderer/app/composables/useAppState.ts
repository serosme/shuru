import type { SettingsPatch } from '#settings'
import type { State } from '#shared/ipc'

export function useAppState() {
  return useState<State>('app')
}

export function useSaveSettings() {
  const toast = useToast()
  return async (changes?: SettingsPatch) => {
    try {
      await window.electronAPI.saveSettings(changes)
      return true
    }
    catch {
      toast.add({ title: '设置保存失败', color: 'error' })
      return false
    }
  }
}
