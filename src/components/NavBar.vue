<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BLACK_LIST_PATHS } from '../utils'

const emit = defineEmits(['searchResult'])

const router = useRouter()
const search = ref('')
const activeTags = ref(new Set())
const showUntagged = ref(false)
const showFilters = ref(false)

const activeFilterCount = computed(() => (showUntagged.value ? 1 : activeTags.value.size))

const allRoutes = computed(() => router.options.routes)
const filteredRoutes = allRoutes.value.filter((route) => !BLACK_LIST_PATHS.includes(route.path))

const availableTags = computed(() => {
  const tags = new Set()
  filteredRoutes.forEach((r) => {
    r.meta?.tags?.forEach((t) => tags.add(t))
  })
  return new Set([...tags].sort())
})

const applyFilters = () => {
  let result = filteredRoutes
  if (showUntagged.value) {
    result = result.filter((r) => !r.meta?.tags?.length)
  } else if (activeTags.value.size > 0) {
    result = result.filter((r) => r.meta?.tags?.some((t) => activeTags.value.has(t)))
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    result = result.filter((r) => r.name.toLowerCase().includes(q))
  }
  emit('searchResult', result)
}

const toggleTag = (tag) => {
  const next = new Set(activeTags.value)
  if (next.has(tag)) next.delete(tag)
  else next.add(tag)
  activeTags.value = next
  applyFilters()
}

const toggleUntagged = () => {
  showUntagged.value = !showUntagged.value
  if (showUntagged.value) activeTags.value = new Set()
  applyFilters()
}

watch(search, () => applyFilters())

onMounted(() => {
  applyFilters()
})
</script>
<template>
  <nav class="top-bar" role="navigation" aria-label="main navigation">
    <div class="bar-inner px-4">
      <div class="search-row">
        <input
          class="input search-input"
          type="text"
          id="search"
          name="search"
          placeholder="Search"
          v-model="search"
        />
        <button
          class="button filters-toggle"
          :class="activeFilterCount > 0 ? 'is-info' : ''"
          type="button"
          aria-controls="tag-filters"
          :aria-expanded="showFilters"
          @click="showFilters = !showFilters"
        >
          <span>Filters</span>
          <span v-if="activeFilterCount > 0" class="tag is-light is-rounded ml-2">
            {{ activeFilterCount }}
          </span>
        </button>
      </div>
    </div>
    <div
      id="tag-filters"
      class="tags-row px-4"
      v-if="showFilters && availableTags.size > 0"
    >
      <span
        v-for="(tag, index) in availableTags"
        :key="tag"
        class="tag is-medium is-clickable tag-badge"
        :style="{ '--tag-index': index }"
        :class="activeTags.has(tag) ? 'is-info' : 'is-dark'"
        @click="toggleTag(tag)"
      >
        {{ tag }}
      </span>
      <span
        class="tag is-medium is-clickable tag-badge"
        :class="showUntagged ? 'is-warning' : 'is-dark'"
        :style="{ '--tag-index': availableTags.size }"
        @click="toggleUntagged"
      >
        Untagged
      </span>
    </div>
  </nav>
</template>
<style scoped>
.top-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: linear-gradient(to bottom, rgba(10, 10, 14, 0.92), rgba(10, 10, 14, 0.55));
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.bar-inner {
  display: flex;
  justify-content: center;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.search-input {
  width: 260px;
}

.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  max-height: 50vh;
  overflow-y: auto;
  padding-bottom: 0.75rem;
}

.tag-badge {
  transition: background-color 0.15s, color 0.15s;
  user-select: none;
}

@media (prefers-reduced-motion: no-preference) {
  .tags-row {
    animation: tags-row-open 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .tag-badge {
    animation: tag-badge-open 320ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    animation-delay: calc(min(var(--tag-index, 0), 24) * 12ms + 60ms);
  }
}

@keyframes tags-row-open {
  from {
    clip-path: inset(0 0 100% 0);
  }
  to {
    clip-path: inset(0 0 0 0);
  }
}

@keyframes tag-badge-open {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
}

@media screen and (max-width: 768px) {
  .search-row {
    width: 100%;
  }
  .search-input {
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
  }
}
</style>
