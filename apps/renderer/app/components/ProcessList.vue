<script setup lang="ts">
defineProps<{ items: string[] }>()
defineEmits<{ remove: [index: number] }>()
</script>

<template>
  <ul v-if="items.length" class="grid grid-cols-2 gap-3">
    <li
      v-for="(item, index) in items"
      :key="item"
      class="group/process flex min-w-0 items-center gap-3 rounded-xl border border-default bg-muted/50 px-3.5 py-3"
    >
      <UIcon name="i-lucide-app-window" class="size-4 shrink-0 text-muted" />
      <span class="min-w-0 flex-1 truncate text-sm font-medium" :title="item">{{ item }}</span>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        size="xs"
        class="shrink-0 text-muted opacity-60 group-hover/process:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
        :aria-label="`移除 ${item}`"
        :title="`移除 ${item}`"
        @click="$emit('remove', index)"
      />
    </li>
  </ul>
</template>
