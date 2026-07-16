<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, qs } from '../api'

const categories = ['전체', '관광지', '레포츠', '문화시설', '쇼핑', '숙박', '축제']
const posts = ref([]), selectedCategory = ref('전체'), query = ref(''), submittedQuery = ref(''), page = ref(1), pages = ref(1), total = ref(0), loading = ref(false), error = ref('')
const router = useRouter()
const pageNumbers = computed(() => Array.from({ length: Math.min(pages.value, 5) }, (_, i) => i + 1))

async function load() {
  loading.value = true
  try { const result = await api(`/posts${qs({ q: submittedQuery.value, category: selectedCategory.value, page: page.value, size: 10 })}`); posts.value = result.items; total.value = result.total; pages.value = result.pages } catch (e) { error.value = e.message }
  loading.value = false
}
function search() { submittedQuery.value = query.value; page.value = 1; load() }
function choose(category) { selectedCategory.value = category; page.value = 1; load() }
function openDetail(id) { router.push(`/community/${id}`) }
function shortDate(value) { return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value)) }
onMounted(load)
</script>

<template>
  <section class="page-banner community-banner"><div class="section-shell"><p class="eyebrow">SHARE YOUR SEOUL</p><h1>로컬 이야기</h1><p>서로의 서울을 나누면 새로운 여행이 시작됩니다.</p></div></section>
  <section class="section-shell board-page"><div class="board-top"><div class="category-tabs"><button v-for="category in categories" :key="category" :class="{ active: selectedCategory === category }" @click="choose(category)">{{ category }}</button></div><RouterLink class="button primary" to="/community/write">이야기 쓰기 ＋</RouterLink></div>
    <form class="board-search" @submit.prevent="search"><span>⌕</span><input v-model="query" placeholder="궁금한 이야기나 장소를 검색해 보세요" /><button>검색</button></form>
    <div class="board-meta"><p><b>{{ selectedCategory }}</b> 이야기 {{ total }}개</p><small>최신순</small></div>
    <div v-if="loading" class="loading-box">이야기를 불러오는 중...</div><div v-else-if="error" class="empty-box"><h3>커뮤니티를 불러오지 못했습니다.</h3><p>{{ error }}</p></div>
    <div v-else class="board-list"><article v-for="post in posts" :key="post.id" @click="openDetail(post.id)"><span class="post-category">{{ post.category }}</span><div><h3>{{ post.title }}</h3><p>{{ post.content }}</p><small>익명 여행자 · {{ shortDate(post.created_at) }}</small></div><div class="post-stats"><span>조회</span><b>{{ post.views }}</b></div><button>→</button></article></div>
    <div v-if="pages > 1" class="pagination"><button :disabled="page === 1" @click="page--; load()">‹</button><button v-for="number in pageNumbers" :key="number" :class="{ active: page === number }" @click="page = number; load()">{{ number }}</button><button :disabled="page === pages" @click="page++; load()">›</button></div>
  </section>
</template>
