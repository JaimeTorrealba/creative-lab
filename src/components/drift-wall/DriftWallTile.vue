<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  item: { type: Object, required: true },
  isActive: { type: Boolean, default: false }
})

const mediaRef = ref(null)
const mediaSrc = ref(undefined)
const isVideo = computed(() => props.item.image?.endsWith('.mp4'))
let visibilityObserver

const playVideoSafely = (video) => video.play()?.catch(() => {})

let isOnScreen = false

const onVisibilityChange = async (entries) => {
  isOnScreen = entries.some((entry) => entry.isIntersecting)
  if (isOnScreen && !mediaSrc.value) {
    mediaSrc.value = props.item.image
    await nextTick()
  }
  const media = mediaRef.value
  if (!media || !isVideo.value) return
  if (isOnScreen) playVideoSafely(media)
  else media.pause()
}

onMounted(() => {
  visibilityObserver = new IntersectionObserver(onVisibilityChange, { rootMargin: '120px' })
  if (mediaRef.value) visibilityObserver.observe(mediaRef.value)
})

onBeforeUnmount(() => visibilityObserver?.disconnect())
</script>

<template>
  <router-link :to="item.to" class="drift-tile" :class="{ 'is-active': isActive }">
    <span class="drift-tile__inner">
      <video
        v-if="isVideo"
        ref="mediaRef"
        class="drift-tile__media"
        :src="mediaSrc"
        loop
        muted
        playsinline
        preload="none"
        :aria-label="item.title"
      />
      <img
        v-else
        ref="mediaRef"
        class="drift-tile__media"
        :src="mediaSrc"
        :alt="item.title"
        decoding="async"
        :draggable="false"
      />
      <span class="drift-tile__overlay" aria-hidden="true" />
      <span class="drift-tile__caption">{{ item.title }}</span>
    </span>
  </router-link>
</template>

<style scoped>
.drift-tile {
  position: relative;
  display: block;
  flex: none;
  width: 100%;
  height: calc(var(--dw-tile-h) + var(--dw-gap));
  cursor: pointer;
  outline: none;
  transform-style: preserve-3d;
}

.drift-tile__inner {
  --dw-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: absolute;
  inset: calc(var(--dw-gap) / 2);
  display: block;
  overflow: hidden;
  pointer-events: none;
  background: #0b0b12;
  border-radius: var(--dw-radius);
  opacity: var(--dw-dim);
  transform: translateZ(0);
  transition: transform 420ms var(--dw-ease), opacity 420ms var(--dw-ease),
    box-shadow 420ms var(--dw-ease);
}

.drift-tile__media {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  filter: grayscale(var(--dw-gray));
  transition: filter 420ms var(--dw-ease);
}

.drift-tile__overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--dw-overlay);
  opacity: var(--dw-overlay-opacity);
  transition: opacity 420ms var(--dw-ease);
}

.drift-tile__caption {
  position: absolute;
  inset: auto 0 0 0;
  padding: 0.35rem 0.6rem;
  font-size: 0.85rem;
  font-weight: 500;
  color: #f7f7f7;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 420ms var(--dw-ease), transform 420ms var(--dw-ease);
}

.drift-tile.is-active .drift-tile__inner,
.drift-tile:focus-visible .drift-tile__inner {
  opacity: 1;
  transform: translateZ(var(--dw-lift));
  box-shadow: 0 24px 60px -18px rgba(0, 0, 0, 0.7);
}

.drift-tile:focus-visible .drift-tile__inner {
  box-shadow: 0 24px 60px -18px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(255, 255, 255, 0.9);
}

.drift-tile.is-active .drift-tile__media,
.drift-tile:focus-visible .drift-tile__media {
  filter: grayscale(0) saturate(1.05);
}

.drift-tile.is-active .drift-tile__overlay,
.drift-tile:focus-visible .drift-tile__overlay {
  opacity: 0;
}

.drift-tile.is-active .drift-tile__caption,
.drift-tile:focus-visible .drift-tile__caption {
  opacity: 1;
  transform: translateY(0);
}
</style>
