<script setup>
import { ref, watch } from 'vue'
import { plannerStore } from '../plannerStore'

const props = defineProps({ place: { type: Object, required: true } })
const emit = defineEmits(['select', 'drag-start', 'place-context'])
const imageFailed = ref(!props.place.firstimage)
const symbols = { 관광지: '⌂', 문화시설: '▣', 레포츠: '↗', 쇼핑: '◇', 숙박: '☾', 축제: '✦' }

watch(() => props.place.firstimage, (value) => { imageFailed.value = !value })
</script>

<template>
  <article class="route-place-card" @click="emit('select', place)" @pointerdown="emit('drag-start', place, $event)" @contextmenu.prevent.stop="emit('place-context', place, $event)">
    <div class="route-place-image">
      <img v-if="!imageFailed" :src="place.firstimage.replace('http://', 'https://')" :alt="place.title" loading="lazy" @error="imageFailed = true" />
      <span v-else>{{ symbols[place.category] || '•' }}</span>
    </div>
    <div class="route-place-body">
      <small>{{ place.category }}</small>
      <h3>{{ place.title }}</h3>
      <p>{{ place.addr1 || '주소 정보 없음' }}</p>
      <button type="button" @click.stop="plannerStore.add(place)"><span>＋</span> 코스에 담기</button>
    </div>
  </article>
</template>
