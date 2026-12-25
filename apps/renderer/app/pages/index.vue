<script setup lang="ts">
const state = useAppState()
const save = useSaveSettings()
const list = computed(() => state.value.settings.ime.englishProcesses)
const hotwords = computed(() => state.value.settings.asr.hotwords)
const apiKey = ref(state.value.settings.asr.sk)
const hotword = ref('')
let apiKeyTimer: ReturnType<typeof setTimeout> | undefined

watch(() => state.value.settings.asr.sk, (value) => {
  if (apiKey.value !== value)
    apiKey.value = value
})

onScopeDispose(() => clearTimeout(apiKeyTimer))

const recent = computed(() => ['上一个', '上上个'].map((label, index) => {
  const name = state.value.recent[index] ?? ''
  const added = list.value.some(item => item.trim().toLowerCase() === name.toLowerCase())
  return { label, name, added }
}))

async function reset() {
  await save()
}

function saveApiKey() {
  clearTimeout(apiKeyTimer)
  if (apiKey.value !== state.value.settings.asr.sk) {
    void save({
      asr: { sk: apiKey.value },
    })
  }
}

function onApiKeyInput(value: string) {
  apiKey.value = value
  clearTimeout(apiKeyTimer)
  apiKeyTimer = setTimeout(saveApiKey, 500)
}

function saveProcesses(englishProcesses: string[]) {
  void save({
    ime: { englishProcesses },
  })
}

function remove(index: number) {
  saveProcesses(list.value.filter((_, i) => i !== index))
}

async function addHotword() {
  const value = hotword.value.trim()
  if (!value)
    return
  await save({
    asr: {
      hotwords: [...hotwords.value, value],
    },
  })
  hotword.value = ''
}

function removeHotword(index: number) {
  void save({
    asr: {
      hotwords: hotwords.value.filter((_, i) => i !== index),
    },
  })
}
</script>

<template>
  <div class="flex h-dvh flex-col bg-muted">
    <AppTitleBar>
      <UButton
        icon="i-lucide-rotate-ccw"
        color="neutral"
        variant="ghost"
        aria-label="恢复默认设置"
        title="恢复默认设置"
        @click="void reset()"
      />
      <USwitch
        :model-value="state.settings.general.silentStart"
        label="静默启动"
        @update:model-value="save({ general: { silentStart: $event } })"
      />
    </AppTitleBar>
    <main class="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-6 pb-16">
      <div class="grid h-[74vh] max-h-[1024px] w-[84vw] max-w-[2048px] grid-cols-2 gap-4">
        <div class="flex min-h-0 min-w-0 flex-col gap-4">
          <UCard class="shrink-0 rounded-2xl" :ui="{ body: 'p-0 sm:p-0' }">
            <div class="flex items-center gap-4 px-5 py-4">
              <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-elevated text-primary">
                <UIcon name="i-lucide-arrow-left-right" class="size-4" />
              </span>
              <div class="min-w-0">
                <h2 class="font-semibold text-highlighted">
                  自动切换为英文
                </h2>
                <p class="mt-1 text-sm text-muted">
                  聚焦到以下应用时切换中英文
                </p>
              </div>
              <span class="ml-auto shrink-0 text-xs text-muted">{{ list.length }} 个应用</span>
            </div>

            <div class="shrink-0 divide-y divide-default border-t border-default">
              <div
                v-for="({ label, name, added }) in recent"
                :key="label"
                class="flex h-16 min-w-0 items-center gap-5 px-5"
              >
                <span class="w-14 shrink-0 text-sm text-muted">
                  {{ label }}
                </span>
                <span v-if="name" class="min-w-0 flex-1 truncate text-sm font-medium text-highlighted" :title="name">
                  {{ name }}
                </span>
                <span v-else class="min-w-0 flex-1 truncate text-sm text-muted">
                  暂无
                </span>
                <UButton
                  v-if="name"
                  class="w-24 shrink-0 justify-center rounded-lg"
                  :icon="added ? 'i-lucide-check' : 'i-lucide-plus'"
                  :disabled="added"
                  :aria-label="added ? `${name} 已加` : `添加 ${name}`"
                  @click="saveProcesses([...list, name])"
                >
                  {{ added ? '已加' : '添加' }}
                </UButton>
              </div>
            </div>
          </UCard>

          <UCard
            class="flex min-h-0 flex-1 flex-col rounded-2xl"
            :ui="{ body: 'flex min-h-0 flex-1 flex-col p-5 sm:p-5' }"
          >
            <UScrollArea
              v-if="list.length"
              class="-m-1 min-h-0 flex-1 overscroll-contain scrollbar-thin"
              :ui="{ viewport: 'p-1' }"
            >
              <ProcessList :items="list" @remove="remove" />
            </UScrollArea>
            <p v-else class="flex min-h-0 flex-1 items-center justify-center text-sm text-muted">
              暂无应用
            </p>
          </UCard>
        </div>

        <div class="flex min-h-0 min-w-0 flex-col gap-4">
          <UCard class="shrink-0 rounded-2xl" :ui="{ body: 'p-0 sm:p-0' }">
            <div class="flex items-center gap-4 px-5 py-4">
              <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-elevated text-primary">
                <UIcon name="i-lucide-mic" class="size-4" />
              </span>
              <div class="min-w-0">
                <h2 class="font-semibold text-highlighted">
                  语音输入
                </h2>
                <p class="mt-1 text-sm text-muted">
                  按住 CapsLock 说话，松开后自动粘贴
                </p>
              </div>
              <span class="ml-auto shrink-0 text-xs text-muted">{{ hotwords.length }} 个热词</span>
            </div>

            <div class="shrink-0 divide-y divide-default border-t border-default">
              <div class="flex h-16 min-w-0 items-center gap-5 px-5">
                <span class="w-14 shrink-0 text-sm text-muted">密钥</span>
                <UInput
                  :model-value="apiKey"
                  type="password"
                  placeholder="输入语音识别密钥"
                  autocomplete="off"
                  class="min-w-0 flex-1"
                  @update:model-value="onApiKeyInput"
                  @blur="saveApiKey"
                />
              </div>
              <div class="flex h-16 min-w-0 items-center gap-5 px-5">
                <span class="w-14 shrink-0 text-sm text-muted">热词</span>
                <UInput
                  v-model="hotword"
                  placeholder="输入热词后按回车添加"
                  class="min-w-0 flex-1"
                  @keydown.enter.prevent="addHotword"
                />
                <UButton
                  icon="i-lucide-plus"
                  class="w-24 shrink-0 justify-center rounded-lg"
                  :disabled="!hotword.trim()"
                  @click="addHotword"
                >
                  添加
                </UButton>
              </div>
            </div>
          </UCard>

          <UCard
            class="flex min-h-0 flex-1 flex-col rounded-2xl"
            :ui="{ body: 'flex min-h-0 flex-1 flex-col p-5 sm:p-5' }"
          >
            <UScrollArea
              v-if="hotwords.length"
              class="-m-1 min-h-0 flex-1 overscroll-contain scrollbar-thin"
              :ui="{ viewport: 'p-1' }"
            >
              <HotwordList :items="hotwords" @remove="removeHotword" />
            </UScrollArea>
            <p v-else class="flex min-h-0 flex-1 items-center justify-center text-sm text-muted">
              暂无热词
            </p>
          </UCard>
        </div>
      </div>
    </main>
  </div>
</template>
