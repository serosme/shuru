import type { SettingsPatch } from '#settings'
import type { State } from '#shared/ipc'

export function useAppState() {
  return useState<State>('app')
}

export function useSaveSettings() {
  return (changes?: SettingsPatch) => window.electronAPI.saveSettings(changes)
}
