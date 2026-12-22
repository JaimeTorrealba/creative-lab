<script setup>
import { computed } from 'vue'
import RRSS from './RRSS.vue'

const props = defineProps({
  resultCount: { type: Number, required: true },
  totalCount: { type: Number, required: true }
})

const demoCountLabel = computed(() =>
  props.resultCount === props.totalCount
    ? `${props.totalCount} demos`
    : `${props.resultCount} / ${props.totalCount} demos`
)
</script>
<template>
  <footer class="footer-bar px-4">
    <span class="has-text-weight-semibold has-text-light">{{ demoCountLabel }}</span>
    <RRSS :img-size="28" />
  </footer>
</template>
<style scoped>
.footer-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  background: #111;
  border-top: 1px solid #222;
}
</style>
