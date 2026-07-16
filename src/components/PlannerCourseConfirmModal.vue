<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { api } from '../api'

const props = defineProps({
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  places: { type: Array, default: () => [] },
  saving: Boolean,
  error: String,
})
const emit = defineEmits(['close', 'save'])
const form = reactive({ title: '', description: '', password: '', passwordConfirm: '' })
const validationError = ref('')
const descriptionLoading = ref(false)
const descriptionError = ref('')
let descriptionEdited = false
const duration = computed(() => Math.round((new Date(`${props.endDate}T00:00:00`) - new Date(`${props.startDate}T00:00:00`)) / 86400000) + 1)

function formatDate(value) {
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(`${value}T00:00:00`))
}

function submit() {
  validationError.value = ''
  if (form.password !== form.passwordConfirm) {
    validationError.value = '비밀번호 확인이 일치하지 않습니다.'
    return
  }
  emit('save', {
    title: form.title.trim(),
    description: form.description.trim(),
    password: form.password,
    start_date: props.startDate,
  })
}

async function generateDescription() {
  descriptionLoading.value = true
  descriptionError.value = ''
  try {
    const result = await api('/ai/course-description', {
      method: 'POST',
      body: JSON.stringify({
        places: props.places.map(({ contentid, title, category, addr1, firstimage, mapx, mapy }) => ({
          contentid, title, category, addr1: addr1 || '', firstimage: firstimage || '', mapx, mapy,
        })),
      }),
    })
    if (!descriptionEdited && !form.description.trim()) form.description = result.description
  } catch (error) {
    descriptionError.value = error.message
  } finally {
    descriptionLoading.value = false
  }
}

onMounted(generateDescription)
</script>

<template>
  <div class="modal-backdrop route-confirm-backdrop" @click.self="emit('close')">
    <form class="route-confirm-modal" @submit.prevent="submit">
      <button class="modal-close" type="button" aria-label="코스 확정 창 닫기" @click="emit('close')">×</button>
      <header>
        <small>CONFIRM YOUR COURSE</small>
        <h2>코스 확정하기</h2>
        <p>이 내용으로 코스 여행하기에 게시됩니다.</p>
      </header>

      <div class="route-confirm-summary">
        <span><small>여행 일정</small><b>{{ formatDate(startDate) }} → {{ formatDate(endDate) }}</b></span>
        <span><small>여행 기간</small><b>{{ duration }}일</b></span>
        <span><small>방문 장소</small><b>{{ places.length }}곳</b></span>
      </div>

      <ol class="route-confirm-places">
        <li v-for="(place, index) in places" :key="place.contentid">
          <b>{{ index + 1 }}</b>
          <img v-if="place.firstimage" :src="place.firstimage.replace('http://', 'https://')" alt="" />
          <span v-else>{{ place.category.slice(0, 1) }}</span>
          <div><strong>{{ place.title }}</strong><small>{{ place.category }}</small></div>
        </li>
      </ol>

      <label><span>코스 제목</span><input v-model="form.title" minlength="2" maxlength="160" required autofocus placeholder="예: 여름날의 서울 산책" /></label>
      <label><span>코스 소개</span><textarea v-model="form.description" minlength="2" maxlength="2000" required :placeholder="descriptionLoading ? 'AI가 장소들의 공통 주제를 분석하고 있어요…' : '코스의 분위기와 추천 포인트를 적어주세요.'" @input="descriptionEdited = true"></textarea></label>
      <p v-if="descriptionLoading" class="route-confirm-description-state">✦ AI가 이 코스에 어울리는 여행자를 찾고 있어요.</p>
      <p v-else-if="descriptionError" class="route-confirm-description-state error">{{ descriptionError }}</p>
      <div class="route-confirm-passwords">
        <label><span>수정·삭제 비밀번호</span><input v-model="form.password" type="password" minlength="2" maxlength="100" required autocomplete="new-password" /></label>
        <label><span>비밀번호 확인</span><input v-model="form.passwordConfirm" type="password" minlength="2" maxlength="100" required autocomplete="new-password" /></label>
      </div>
      <p v-if="validationError || error" class="route-confirm-error">{{ validationError || error }}</p>
      <button class="route-confirm-submit" type="submit" :disabled="saving">{{ saving ? '코스를 게시하는 중...' : '코스 여행하기에 게시' }}</button>
    </form>
  </div>
</template>
