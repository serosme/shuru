import type { Settings, SettingsPatch } from '../../desktop/schema.ts'

export interface State {
  settings: Settings
  recent: string[]
}

export interface ElectronAPI {
  hideWindow: () => Promise<void>
  getState: () => Promise<State>
  onState: (listener: (changes: Partial<State>) => void) => () => void
  saveSettings: (changes?: SettingsPatch) => Promise<void>
}
