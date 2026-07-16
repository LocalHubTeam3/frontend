<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, qs } from '../api'
import LocationCard from '../components/LocationCard.vue'
import LocationReviewPanel from '../components/LocationReviewPanel.vue'

const route = useRoute(), router = useRouter()
const categories = ['전체', '관광지', '레포츠', '문화시설', '쇼핑', '숙박', '축제']
const selected = ref(route.query.category || '전체')
const query = ref(''), submittedQuery = ref(''), page = ref(1), total = ref(0), pages = ref(1), items = ref([]), loading = ref(false), error = ref('')
const modal = ref(null)
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(page.value - 2, pages.value - 4))
  return Array.from({ length: Math.min(5, pages.value) }, (_, i) => Math.max(1, start) + i)
})

async function load() {
  loading.value = true; error.value = ''
  try {
    const result = await api(`/locations${qs({ category: selected.value, q: submittedQuery.value, page: page.value, size: 20 })}`)
    items.value = result.items; total.value = result.total; pages.value = result.pages
  } catch (e) { error.value = e.message }
  loading.value = false
}
function choose(category) { selected.value = category; page.value = 1; router.replace({ query: category === '전체' ? {} : { category } }) }
function search() { submittedQuery.value = query.value; page.value = 1; load() }
watch([selected, page], load)
onMounted(load)
</script>

<template>
  <section class="page-banner locations-banner"><div class="section-shell"><p class="eyebrow">SEOUL DIRECTORY</p><h1>서울의 모든 장소</h1><p>공공데이터로 만나는 {{ total.toLocaleString() }}개의 서울</p></div></section>
  <section class="section-shell directory">
    <div class="directory-toolbar"><div class="category-tabs"><button v-for="category in categories" :key="category" :class="{ active: selected === category }" @click="choose(category)">{{ category }}</button></div><form class="search-box" @submit.prevent="search"><input v-model="query" placeholder="장소명 또는 주소 검색" /><button>검색</button></form></div>
    <div class="result-line"><p><b>{{ selected }}</b>에서 <strong>{{ total.toLocaleString() }}</strong>개의 장소를 찾았어요</p><small>한 페이지에 20개씩 표시합니다</small></div>
    <div v-if="loading" class="loading-box">서울의 장소를 찾고 있어요...</div><div v-else-if="error" class="empty-box"><h3>데이터를 불러오지 못했습니다.</h3><p>{{ error }}</p></div>
    <div v-else class="location-grid"><LocationCard v-for="item in items" :key="`${item.category}-${item.contentid}`" :item="item" @select="modal = item" /></div>
    <div v-if="pages > 1" class="pagination"><button :disabled="page === 1" @click="page--">‹</button><button v-for="number in pageNumbers" :key="number" :class="{ active: page === number }" @click="page = number">{{ number }}</button><button :disabled="page === pages" @click="page++">›</button></div>
  </section>
  <div v-if="modal" class="modal-backdrop" @click.self="modal = null"><article class="detail-modal"><button class="modal-close" @click="modal = null">×</button><div class="detail-image"><img v-if="modal.firstimage" :src="modal.firstimage.replace('http://','https://')" :alt="modal.title" /><span>{{ modal.category }}</span></div><div class="detail-copy"><p class="eyebrow dark">LOCAL PLACE</p><h2>{{ modal.title }}</h2><p>⌖ {{ modal.addr1 }} {{ modal.addr2 }}</p><p v-if="modal.tel">☎ {{ modal.tel }}</p><LocationReviewPanel :content-id="modal.contentid" /><RouterLink class="button primary" to="/planner">코스에 담으러 가기 →</RouterLink></div></article></div>
</template>
