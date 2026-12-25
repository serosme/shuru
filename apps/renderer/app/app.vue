<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'

const state = useAppState()
const api = window.electronAPI

// 每个窗口只订阅一次，页面切换时复用状态。
state.value = await api.getState()
onScopeDispose(api.onState(changes => Object.assign(state.value, changes)))
</script>

<template>
  <UApp :locale="zh_cn">
    <NuxtPage />
  </UApp>
</template>
