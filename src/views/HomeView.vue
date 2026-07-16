<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '../api'
import mainVideo from '../assets/mainvideo.mp4'
import stepOneImage from '../assets/1.png'
import stepTwoImage from '../assets/2.png'
import stepThreeImage from '../assets/3.png'

const summary = ref({ total: 6518, categories: {} })
const posts = ref([])
const popular = ref([])
const loading = ref(true)
const homeView = ref(null)
const interactionReady = ref(false)
const activeStep = ref(1)
const stepImages = [stepOneImage, stepTwoImage, stepThreeImage]
let revealObserver
const categories = [
  ['관광지', '◉', '서울의 명소와 자연을 만나요'], ['문화시설', '▣', '미술관과 박물관을 둘러봐요'],
  ['레포츠', '♢', '도심 속 액티비티를 즐겨요'], ['쇼핑', '▱', '시장과 쇼핑 명소를 찾아요'],
  ['숙박', '⌂', '여행에 맞는 숙소를 골라요'], ['축제', '✦', '지금 열리는 행사를 확인해요'],
]

onMounted(async () => {
  interactionReady.value = true
  await nextTick()
  setupRevealObserver()

  try {
    const [s, p, c] = await Promise.all([api('/locations/summary'), api('/posts?size=4'), api('/courses')])
    summary.value = s; posts.value = p.items; popular.value = c.slice(0, 3)
  } catch { /* API 안내 상태는 기본 콘텐츠로 유지 */ }
  loading.value = false
})

onBeforeUnmount(() => revealObserver?.disconnect())

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function setupRevealObserver() {
  const elements = homeView.value?.querySelectorAll('.home-reveal') || []
  if (prefersReducedMotion()) {
    elements.forEach((element) => element.classList.add('is-visible'))
    return
  }

  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-visible')
      revealObserver.unobserve(entry.target)
    })
  }, { threshold: 0.16, rootMargin: '0px 0px -40px' })

  elements.forEach((element) => revealObserver.observe(element))
}

function moveHero(event) {
  if (event.pointerType !== 'mouse' || prefersReducedMotion()) return
  const hero = event.currentTarget
  const bounds = hero.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width
  const y = (event.clientY - bounds.top) / bounds.height
  hero.style.setProperty('--glow-x', `${x * 100}%`)
  hero.style.setProperty('--glow-y', `${y * 100}%`)
  hero.style.setProperty('--video-x', `${(0.5 - x) * 14}px`)
  hero.style.setProperty('--video-y', `${(0.5 - y) * 10}px`)
}

function resetHero(event) {
  const hero = event.currentTarget
  hero.style.setProperty('--glow-x', '65%')
  hero.style.setProperty('--glow-y', '45%')
  hero.style.setProperty('--video-x', '0px')
  hero.style.setProperty('--video-y', '0px')
}

function tiltCard(event) {
  if (event.pointerType !== 'mouse' || prefersReducedMotion()) return
  const card = event.currentTarget
  const bounds = card.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width
  const y = (event.clientY - bounds.top) / bounds.height
  card.style.setProperty('--card-rx', `${(0.5 - y) * 6}deg`)
  card.style.setProperty('--card-ry', `${(x - 0.5) * 7}deg`)
  card.style.setProperty('--spot-x', `${x * 100}%`)
  card.style.setProperty('--spot-y', `${y * 100}%`)
}

function resetCard(event) {
  const card = event.currentTarget
  card.style.setProperty('--card-rx', '0deg')
  card.style.setProperty('--card-ry', '0deg')
  card.style.setProperty('--spot-x', '50%')
  card.style.setProperty('--spot-y', '50%')
}

function shortDate(value) {
  return new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric' }).format(new Date(value))
}
</script>

<template>
  <div ref="homeView" class="home-view" :class="{ 'interactions-ready': interactionReady }">
  <section class="hero" @pointermove="moveHero" @pointerleave="resetHero">
    <video class="hero-video" autoplay muted loop playsinline preload="metadata" aria-hidden="true">
      <source :src="mainVideo" type="video/mp4" />
    </video>
    <div class="hero-orb one"></div><div class="hero-orb two"></div>
    <div class="hero-content">
      <p class="eyebrow">DISCOVER · CONNECT · SHARE</p>
      <h1><span class="hero-title-accent">오늘,</span> 서울의<br /><em class="hero-title-question">어디로 향할까요?</em></h1>
      <p>흩어진 서울의 장소를 한눈에 발견하고<br />나만의 여행 순서로 이어보세요.</p>
      <div class="hero-actions"><RouterLink class="button primary" to="/planner">코스 만들기 <span>→</span></RouterLink><RouterLink class="button ghost" to="/locations">서울 둘러보기</RouterLink></div>
      <div class="hero-proof"><b>{{ summary.total.toLocaleString() }}+</b><span>서울의 장소 데이터</span><i></i><b>7</b><span>가지 로컬 카테고리</span></div>
    </div>
  </section>

  <section class="section-shell quick-section home-reveal">
    <div class="section-heading"><div><p class="eyebrow dark">EXPLORE SEOUL</p><h2>취향대로 만나는 서울</h2></div><RouterLink to="/locations">전체 지역정보 보기 →</RouterLink></div>
    <div class="category-grid">
      <RouterLink v-for="(item, i) in categories" :key="item[0]" :to="`/locations?category=${item[0]}`" :class="`category-tile tile-${i}`" @pointermove="tiltCard" @pointerleave="resetCard" @blur="resetCard">
        <span>{{ item[1] }}</span><div><h3>{{ item[0] }}</h3><p>{{ item[2] }}</p><small>{{ (summary.categories[item[0]] || 0).toLocaleString() }}곳</small></div>
      </RouterLink>
    </div>
  </section>

  <section class="how-section">
    <div class="how-backgrounds" aria-hidden="true">
      <img v-for="(image, index) in stepImages" :key="image" :src="image" alt="" :class="{ active: activeStep === index + 1 }" />
    </div>
    <div class="section-shell home-reveal"><div class="section-heading light"><div><p class="eyebrow">PLAN YOUR DAY</p><h2>세 번의 선택으로<br />완성하는 서울 여행</h2></div></div>
      <div class="steps">
        <button type="button" :class="{ active: activeStep === 1 }" :aria-pressed="activeStep === 1" @click="activeStep = 1"><b>01</b><span>⌖</span><h3>장소를 발견해요</h3><p>지도와 카테고리에서<br />가고 싶은 곳을 찾아보세요.</p></button>
        <i :class="{ active: activeStep > 1 }">→</i>
        <button type="button" :class="{ active: activeStep === 2 }" :aria-pressed="activeStep === 2" @click="activeStep = 2"><b>02</b><span>☷</span><h3>순서를 정해요</h3><p>카드를 드래그해<br />나만의 동선을 만들어요.</p></button>
        <i :class="{ active: activeStep > 2 }">→</i>
        <button type="button" :class="{ active: activeStep === 3 }" :aria-pressed="activeStep === 3" @click="activeStep = 3"><b>03</b><span>✦</span><h3>코스를 공유해요</h3><p>AI의 간단한 평가와 함께<br />여행 코스를 저장해요.</p></button>
      </div>
    </div>
  </section>

  <section class="section-shell community-preview home-reveal">
    <div class="section-heading"><div><p class="eyebrow dark">LOCAL STORIES</p><h2>서울을 다녀온 사람들의 이야기</h2></div><RouterLink to="/community">커뮤니티 가기 →</RouterLink></div>
    <div v-if="loading" class="loading-box">콘텐츠를 불러오는 중...</div>
    <div v-else-if="posts.length" class="post-preview-grid"><RouterLink v-for="post in posts" :key="post.id" class="post-preview-card" :to="`/community/${post.id}`" @pointermove="tiltCard" @pointerleave="resetCard" @blur="resetCard"><span>{{ post.category }}</span><h3>{{ post.title }}</h3><p>{{ post.content }}</p><footer><small>{{ shortDate(post.created_at) }}</small><small>조회 {{ post.views }}</small></footer></RouterLink></div>
    <div v-else class="empty-box"><h3>백엔드와 연결하면 최근 이야기가 표시됩니다.</h3><p>README의 실행 방법을 따라 API 서버를 시작해 주세요.</p></div>
  </section>
  </div>
</template>

