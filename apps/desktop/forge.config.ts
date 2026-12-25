import type { ForgeConfig } from '@electron-forge/shared-types'
import { cp } from 'node:fs/promises'
import path from 'node:path'
import MakerZIP from '@electron-forge/maker-zip'

export default {
  hooks: {
    // hoisted 依赖位于桌面端包目录之外，Forge 不会自动复制。
    async packageAfterPrune(_config, buildPath, _version, platform, arch) {
      const modules = [
        'koffi',
        `@koromix/koffi-${platform}-${arch}`,
        'decibri',
        `@decibri/decibri-${platform}-${arch}-msvc`,
      ]
      for (const name of modules) {
        await cp(
          path.resolve(import.meta.dirname, '../../node_modules', name),
          path.join(buildPath, 'node_modules', name),
          { recursive: true },
        )
      }
    },
  },

  rebuildConfig: {
    ignoreModules: ['decibri', 'koffi'],
  },

  packagerConfig: {
    icon: path.resolve(import.meta.dirname, 'assets/icon.ico'),
    // 仅打包 Nuxt 生成的静态页面。
    extraResource: [
      path.resolve(import.meta.dirname, '../renderer/.output/public'),
    ],
  },

  makers: [
    new MakerZIP({}, ['win32']),
  ],
} satisfies ForgeConfig
