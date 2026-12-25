<script setup lang="ts">
const { appTitle } = useAppConfig()
const api = window.electronAPI
</script>

<template>
  <header class="flex h-16 shrink-0 items-center justify-between px-6 [app-region:drag]">
    <div class="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-highlighted">
      {{ appTitle }}
    </div>
    <div class="flex items-center gap-5 [app-region:no-drag]">
      <slot />
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        aria-label="隐藏窗口"
        title="隐藏窗口"
        @click="api.hideWindow()"
      />
    </div>
  </header>
</template>
