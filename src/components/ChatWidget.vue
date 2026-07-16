<script setup>
import { nextTick, ref } from 'vue'
import { api } from '../api'

const open = ref(false)
const input = ref('')
const loading = ref(false)
const body = ref(null)
const messages = ref([{ role: 'bot', text: '안녕하세요! 서울 장소와 축제, 숙박 정보가 궁금하면 물어보세요.' }])
const quick = ['서울 관광지 추천', '문화시설 알려줘', '축제 추천']

async function send(text = input.value) {
  if (!text.trim() || loading.value) return
  messages.value.push({ role: 'user', text })
  input.value = ''
  loading.value = true
  try {
    const result = await api('/chat', { method: 'POST', body: JSON.stringify({ message: text }) })
    messages.value.push({ role: 'bot', text: result.answer })
  } catch (error) {
    messages.value.push({ role: 'bot', text: `연결에 실패했어요. ${error.message}` })
  } finally {
    loading.value = false
    await nextTick(); body.value?.scrollTo({ top: body.value.scrollHeight, behavior: 'smooth' })
  }
}
</script>

<template>
  <button v-if="!open" class="chat-fab" aria-label="지역정보 챗봇 열기" @click="open = true"><span>✦</span><b>무엇이든 물어보세요</b></button>
  <section v-else class="chat-panel">
    <header><div><span class="chat-logo">L</span><div><b>로컬메이트</b><small>서울 여행 AI 도우미</small></div></div><button @click="open = false">×</button></header>
    <div ref="body" class="chat-body">
      <div v-for="(message, i) in messages" :key="i" :class="['bubble-row', message.role]">
        <span v-if="message.role === 'bot'" class="bot-avatar">L</span><p>{{ message.text }}</p>
      </div>
      <div v-if="messages.length === 1" class="quick-list"><button v-for="item in quick" :key="item" @click="send(item)">{{ item }}</button></div>
      <div v-if="loading" class="typing">● ● ●</div>
    </div>
    <form class="chat-input" @submit.prevent="send()"><input v-model="input" placeholder="서울에 대해 물어보세요" /><button aria-label="전송">↑</button></form>
  </section>
</template>

