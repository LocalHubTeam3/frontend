<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../api'

const summary = ref({ total: 6518, categories: {} })
const posts = ref([])
const popular = ref([])
const loading = ref(true)
const categories = [
  ['관광지', '◉', '서울의 명소와 자연을 만나요'], ['문화시설', '▣', '미술관과 박물관을 둘러봐요'],
  ['레포츠', '♢', '도심 속 액티비티를 즐겨요'], ['쇼핑', '▱', '시장과 쇼핑 명소를 찾아요'],
  ['숙박', '⌂', '여행에 맞는 숙소를 골라요'], ['축제', '✦', '지금 열리는 행사를 확인해요'],
]

onMounted(async () => {
  try {
    const [s, p, c] = await Promise.all([api('/locations/summary'), api('/posts?size=4'), api('/courses')])
    summary.value = s; posts.value = p.items; popular.value = c.slice(0, 3)
  } catch { /* API 안내 상태는 기본 콘텐츠로 유지 */ }
  loading.value = false
})

function shortDate(value) {
  return new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric' }).format(new Date(value))
}
</script>

<template>
  <section class="hero">
    <div class="hero-orb one"></div><div class="hero-orb two"></div>
    <div class="hero-content">
      <p class="eyebrow">DISCOVER · CONNECT · SHARE</p>
      <h1>오늘, 서울의<br /><em>어디로 향할까요?</em></h1>
      <p>흩어진 서울의 장소를 한눈에 발견하고<br />나만의 여행 순서로 이어보세요.</p>
      <div class="hero-actions"><RouterLink class="button primary" to="/planner">코스 만들기 <span>→</span></RouterLink><RouterLink class="button ghost" to="/locations">서울 둘러보기</RouterLink></div>
      <div class="hero-proof"><b>{{ summary.total.toLocaleString() }}+</b><span>서울의 장소 데이터</span><i></i><b>7</b><span>가지 로컬 카테고리</span></div>
    </div>
    <div class="hero-visual">
      <div class="seoul-card"><span class="live-dot">서울 NOW</span><h2>SEOUL</h2><p>37.5665° N<br />126.9780° E</p><div class="route-line"><i></i><i></i><i></i></div></div>
      <div class="floating-note top"><b>북촌한옥마을</b><small>전통과 오늘이 만나는 곳</small></div>
      <div class="floating-note bottom"><b>나만의 코스</b><small>장소를 담아 순서대로 연결해요</small></div>
    </div>
  </section>

  <section class="section-shell quick-section">
    <div class="section-heading"><div><p class="eyebrow dark">EXPLORE SEOUL</p><h2>취향대로 만나는 서울</h2></div><RouterLink to="/locations">전체 지역정보 보기 →</RouterLink></div>
    <div class="category-grid">
      <RouterLink v-for="(item, i) in categories" :key="item[0]" :to="`/locations?category=${item[0]}`" :class="`category-tile tile-${i}`">
        <span>{{ item[1] }}</span><div><h3>{{ item[0] }}</h3><p>{{ item[2] }}</p><small>{{ (summary.categories[item[0]] || 0).toLocaleString() }}곳</small></div>
      </RouterLink>
    </div>
  </section>

  <section class="how-section">
    <div class="section-shell"><div class="section-heading light"><div><p class="eyebrow">PLAN YOUR DAY</p><h2>세 번의 선택으로<br />완성하는 서울 여행</h2></div></div>
      <div class="steps"><article><b>01</b><span>⌖</span><h3>장소를 발견해요</h3><p>지도와 카테고리에서<br />가고 싶은 곳을 찾아보세요.</p></article><i>→</i><article><b>02</b><span>☷</span><h3>순서를 정해요</h3><p>카드를 드래그해<br />나만의 동선을 만들어요.</p></article><i>→</i><article><b>03</b><span>✦</span><h3>코스를 공유해요</h3><p>AI의 간단한 평가와 함께<br />여행 코스를 저장해요.</p></article></div>
    </div>
  </section>

  <section class="section-shell community-preview">
    <div class="section-heading"><div><p class="eyebrow dark">LOCAL STORIES</p><h2>서울을 다녀온 사람들의 이야기</h2></div><RouterLink to="/community">커뮤니티 가기 →</RouterLink></div>
    <div v-if="loading" class="loading-box">콘텐츠를 불러오는 중...</div>
    <div v-else-if="posts.length" class="post-preview-grid"><article v-for="post in posts" :key="post.id"><span>{{ post.category }}</span><h3>{{ post.title }}</h3><p>{{ post.content }}</p><footer><small>{{ shortDate(post.created_at) }}</small><small>조회 {{ post.views }}</small></footer></article></div>
    <div v-else class="empty-box"><h3>백엔드와 연결하면 최근 이야기가 표시됩니다.</h3><p>README의 실행 방법을 따라 API 서버를 시작해 주세요.</p></div>
  </section>
</template>

