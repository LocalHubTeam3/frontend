<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import ChatWidget from './components/ChatWidget.vue'
import localHubLogo from './assets/localhub_logo1.png'

const route = useRoute()
const menuOpen = ref(false)
const nav = [
  ['/', '홈'], ['/planner', '코스 짜기'], ['/trips', '코스 여행하기'],
  ['/locations', '지역정보'], ['/community', '커뮤니티'],
]
</script>

<template>
  <header class="topbar">
    <div class="nav-shell">
      <RouterLink class="brand" to="/" @click="menuOpen = false">
        <span class="brand-logo"><img :src="localHubLogo" alt="" /></span><span>LocalHub</span><small>SEOUL</small>
      </RouterLink>
      <button class="menu-toggle" aria-label="메뉴 열기" @click="menuOpen = !menuOpen">☰</button>
      <nav :class="{ open: menuOpen }">
        <RouterLink v-for="item in nav" :key="item[0]" :to="item[0]" :class="{ active: item[0] === '/' ? route.path === '/' : route.path.startsWith(item[0]) }" @click="menuOpen = false">
          {{ item[1] }}
        </RouterLink>
      </nav>
    </div>
  </header>
  <main><RouterView /></main>
  <footer>
    <div><strong>LocalHub Seoul</strong><span>서울을 발견하고, 연결하고, 나누는 여행 플랫폼</span></div>
  </footer>
  <ChatWidget v-if="route.path !== '/planner'" />
</template>
