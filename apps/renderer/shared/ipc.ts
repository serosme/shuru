import type { Settings, SettingsPatch } from '../../desktop/schema.ts'

export interface State {
  settings: Settings
  recent: string[]
}

export interface OpenWindowPayload {
  name: string
  path: string
}

export interface ElectronAPI {
  openWindow: (payload: OpenWindowPayload) => Promise<void>
  hideWindow: () => Promise<void>
  getState: () => Promise<State>
  onState: (listener: (changes: Partial<State>) => void) => () => void
  saveSettings: (changes?: SettingsPatch) => Promise<void>
}
