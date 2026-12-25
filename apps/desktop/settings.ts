import type { Settings } from './schema.ts'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { appName } from './name.ts'
import { defaults, mergeSettings } from './schema.ts'

const directory = join(homedir(), '.config', appName)
const file = join(directory, 'config.json')

export function readSettings(): Settings {
  try {
    return mergeSettings(defaults(), JSON.parse(readFileSync(file, 'utf8')))
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      return defaults()
    throw error
  }
}

// 仅在设置变更后写入，临时文件与配置文件位于同一目录。
export function writeSettings(settings: Settings) {
  mkdirSync(directory, { recursive: true })
  writeFileSync(`${file}.tmp`, `${JSON.stringify(settings, null, 2)}\n`)
  renameSync(`${file}.tmp`, file)
}
