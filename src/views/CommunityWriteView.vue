<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'

const categories = ['관광지', '레포츠', '문화시설', '쇼핑', '숙박', '축제']
const router = useRouter()
const form = ref({ title: '', content: '', password: '', category: '관광지' })
const error = ref(''), submitting = ref(false)

function goBack() { router.back() }
async function submit() {
  error.value = ''; submitting.value = true
  try {
    const post = await api('/posts', { method: 'POST', body: JSON.stringify(form.value) })
    await router.replace(`/community/${post.id}`)
  } catch (e) { error.value = e.message }
  submitting.value = false
}
</script>

<template>
  <section class="community-write-page">
    <div class="section-shell">
      <nav class="post-page-nav"><button @click="goBack">← 뒤로가기</button><RouterLink to="/community">목록보기</RouterLink></nav>
      <form class="community-write-card" @submit.prevent="submit">
        <p class="eyebrow dark">NEW STORY</p><h1>서울 이야기를 들려주세요</h1>
        <label>카테고리<select v-model="form.category"><option v-for="category in categories" :key="category">{{ category }}</option></select></label>
        <label>제목<input v-model="form.title" minlength="2" maxlength="160" required placeholder="제목을 입력하세요" /></label>
        <label>내용<textarea v-model="form.content" minlength="2" maxlength="10000" required placeholder="경험과 정보를 자유롭게 나눠주세요"></textarea></label>
        <label>수정용 비밀번호<input v-model="form.password" type="password" minlength="2" maxlength="100" required placeholder="수정·삭제할 때 사용해요" /></label>
        <p v-if="error" class="form-error">{{ error }}</p>
        <div class="write-actions"><RouterLink to="/community">취소</RouterLink><button class="button primary" :disabled="submitting">{{ submitting ? '등록 중...' : '이야기 등록' }}</button></div>
      </form>
    </div>
  </section>
</template>
