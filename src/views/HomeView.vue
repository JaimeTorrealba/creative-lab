<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import DriftWall from '@/components/drift-wall/DriftWall.vue'
import NavBar from '../components/NavBar.vue'
import FooterBar from '../components/FooterBar.vue'
import { BLACK_LIST_PATHS } from '../utils'

const router = useRouter()
const totalDemoCount = router.options.routes.filter(
  (route) => !BLACK_LIST_PATHS.includes(route.path)
).length

const filteredRoutes = ref([])

const updateSearch = (value) => {
  filteredRoutes.value = value
}

const toWallItem = (route) => ({
  id: route.path,
  to: route.path,
  title: route.name,
  image: route.meta.img
})

const wallItems = computed(() => filteredRoutes.value.map(toWallItem))
</script>
<template>
  <NavBar @searchResult="updateSearch" />
  <div class="dot-background" aria-hidden="true" />
  <main class="wall">
    <DriftWall
      v-if="wallItems.length"
      :items="wallItems"
      :tile-width="320"
      :tile-height="213"
      :max-columns="5"
      :vertical-inset="110"
      :speed="22"
      :parallax="0.2"
      :dim="1"
    />
    <p v-else class="empty-message has-text-centered is-size-5">No demos match your search</p>
  </main>
  <FooterBar :result-count="filteredRoutes.length" :total-count="totalDemoCount" />
</template>
<style scoped>
.dot-background {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-color: #0a0a0e;
  background-image: radial-gradient(circle, #34364a 1.2px, transparent 1.2px);
  background-size: 15px 15px;
  opacity: 0.8;
}

.wall {
  position: fixed;
  inset: 0;
  padding-inline: clamp(0.75rem, 2.5vw, 2.5rem);
}

.empty-message {
  padding-top: 40vh;
  color: #f7f7f7;
}
</style>
