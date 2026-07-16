<script setup>
defineProps({ item: { type: Object, required: true }, compact: Boolean })
defineEmits(['select'])
const colors = { 관광지: 'green', 레포츠: 'orange', 문화시설: 'purple', 쇼핑: 'pink', 숙박: 'blue', 여행코스: 'teal', 축제: 'red' }
</script>

<template>
  <article :class="['location-card', { compact }]" @click="$emit('select', item)">
    <div class="card-image">
      <img v-if="item.firstimage" :src="item.firstimage.replace('http://', 'https://')" :alt="item.title" loading="lazy" @error="$event.target.style.display='none'" />
      <div class="image-fallback">LOCAL<br />SEOUL</div>
      <span :class="['category-pill', colors[item.category]]">{{ item.category }}</span>
    </div>
    <div class="card-copy"><h3>{{ item.title }}</h3><p>⌖ {{ item.addr1 || '주소 정보 없음' }}</p></div>
  </article>
</template>

