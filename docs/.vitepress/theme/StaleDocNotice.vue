<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'

const DEFAULT_STALE_DAYS = 30
const MS_PER_DAY = 24 * 60 * 60 * 1000

const { page, frontmatter } = useData()

// 仅在客户端挂载后读取当前时间，避免静态构建（SSR）与浏览器水合不一致，
// 同时保证即使长期未重新部署，文档超过 30 天也会自动实时触发过时提示。
const now = ref<number>(0)

onMounted(() => {
  now.value = Date.now()
})

watch(
  () => page.value.relativePath,
  () => {
    if (typeof window !== 'undefined') {
      now.value = Date.now()
    }
  }
)

const staleThresholdDays = computed<number>(() => {
  const custom = Number(frontmatter.value?.staleDays)
  if (Number.isFinite(custom) && custom > 0) {
    return custom
  }
  return DEFAULT_STALE_DAYS
})

const lastUpdatedMs = computed<number | null>(() => {
  const ts = page.value.lastUpdated
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) {
    return null
  }
  return ts
})

const diffMs = computed<number>(() => {
  if (!now.value || !lastUpdatedMs.value) return 0
  return now.value - lastUpdatedMs.value
})

const daysAgo = computed<number>(() => Math.floor(diffMs.value / MS_PER_DAY))

const isStale = computed<boolean>(() => {
  if (!now.value || !lastUpdatedMs.value) return false
  if (frontmatter.value?.layout === 'home') return false
  if (frontmatter.value?.staleCheck === false) return false
  if (frontmatter.value?.lastUpdated === false) return false
  return diffMs.value > staleThresholdDays.value * MS_PER_DAY
})

const formattedDate = computed<string>(() => {
  if (!lastUpdatedMs.value) return ''
  const d = new Date(lastUpdatedMs.value)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
})

const elapsedLabel = computed<string>(() => {
  const days = daysAgo.value
  if (days >= 365) {
    return `超过 ${Math.floor(days / 365)} 年（${days} 天）`
  }
  if (days >= 30) {
    return `超过 ${Math.floor(days / 30)} 个月（${days} 天）`
  }
  return `已 ${days} 天`
})

const editUrl = computed<string>(() => {
  const rel = page.value.relativePath
  if (!rel) return 'https://github.com/Lycosthenes/lycosthenes.github.io'
  return `https://github.com/Lycosthenes/lycosthenes.github.io/edit/main/docs/${rel}`
})
</script>

<template>
  <div v-if="isStale" class="stale-doc-notice" role="status" aria-live="polite">
    <div class="stale-doc-header">
      <span class="stale-doc-badge">
        <svg
          class="stale-doc-icon"
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        已过时
      </span>
      <span class="stale-doc-title">本文档超过 {{ staleThresholdDays }} 天未更新</span>
    </div>
    <p class="stale-doc-body">
      本页最后更新于 <strong>{{ formattedDate }}</strong>（距今{{ elapsedLabel }}），部分配置项或操作步骤可能已随版本迭代发生变化。建议结合
      <a
        href="https://github.com/Lycosthenes/lycosthenes"
        target="_blank"
        rel="noreferrer"
      >主仓库最新代码</a>
      核对，或
      <a :href="editUrl" target="_blank" rel="noreferrer">在 GitHub 上协助更新此页</a>。
    </p>
  </div>
</template>

<style scoped>
.stale-doc-notice {
  margin: 0 0 20px;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid var(--vp-custom-block-warning-border);
  background-color: var(--vp-custom-block-warning-bg);
  color: var(--vp-custom-block-warning-text);
  font-size: 14px;
  line-height: 1.6;
}

.stale-doc-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
}

.stale-doc-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-badge-warning-text);
  background-color: var(--vp-badge-warning-bg);
  border: 1px solid var(--vp-badge-warning-border);
}

.stale-doc-icon {
  flex-shrink: 0;
}

.stale-doc-title {
  font-weight: 600;
  color: var(--vp-custom-block-warning-text);
}

.stale-doc-body {
  margin: 0;
  color: var(--vp-custom-block-warning-text);
  opacity: 0.92;
}

.stale-doc-body a {
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.stale-doc-body a:hover {
  opacity: 0.8;
}
</style>
