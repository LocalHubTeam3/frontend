<script setup>
import { computed, ref, watch } from 'vue'
import { plannerStore } from '../plannerStore'

const props = defineProps({
  startDate: { type: String, required: true },
  weather: { type: Array, default: () => [] },
  weatherFallback: Boolean,
  editingCourseId: Number,
  initialForm: { type: Object, default: () => ({}) },
  saving: Boolean,
  resultMessage: String,
})
const emit = defineEmits(['date-change', 'save'])
const form = ref({ title: '', description: '', password: '' })
const date = ref(props.startDate)
const draggedIndex = ref(null)
const totalHours = computed(() => Math.round(plannerStore.stops.reduce((sum, stop) => sum + Number(stop.stay_minutes || 0), 0) / 30) / 2)
const icons = { 맑음: '☀', '구름 조금': '◒', 흐림: '☁', 비: '☂' }

watch(() => props.startDate, (value) => { date.value = value })
watch(() => props.initialForm, (value) => { form.value = { title: value.title || '', description: value.description || '', password: value.password || '' } }, { immediate: true, deep: true })

function changeDate() {
  emit('date-change', date.value)
}
function dropAt(index) {
  if (draggedIndex.value !== null) plannerStore.move(draggedIndex.value, index)
  draggedIndex.value = null
}
function submit() {
  emit('save', { ...form.value, start_date: date.value })
}
</script>

<template>
  <Transition name="route-fade"><div v-if="plannerStore.drawerOpen" class="route-drawer-backdrop" @click="plannerStore.drawerOpen = false"></div></Transition>
  <Transition name="route-drawer">
    <aside v-if="plannerStore.drawerOpen" class="route-course-drawer" aria-label="내 여행 코스">
      <header class="route-drawer-header"><div><small>{{ editingCourseId ? 'EDIT YOUR ROUTE' : 'MY SEOUL ROUTE' }}</small><h2>내 여행 코스 <span>{{ plannerStore.stops.length }}</span></h2></div><button type="button" aria-label="닫기" @click="plannerStore.drawerOpen = false">×</button></header>
      <div class="route-drawer-date">
        <label><span>여행 날짜</span><input v-model="date" type="date" @change="changeDate" /></label>
        <small v-if="weatherFallback">예시 예보</small>
          <div class="route-mini-weather"><article v-for="day in weather.slice(0, 3)" :key="day.date"><b>{{ icons[day.condition] || '☀' }}</b><span>{{ String(day.date).slice(5).replace('-', '.') }}</span><small>{{ day.temperature_min }}° / {{ day.temperature_max }}°</small></article></div>
      </div>
      <div class="route-drawer-tip"><span>↕</span><p><b>끌어서 순서를 바꿔보세요.</b><br />지도 연결선도 함께 바뀝니다.</p></div>
      <div v-if="plannerStore.stops.length" class="route-stop-list">
        <article v-for="(stop, index) in plannerStore.stops" :key="stop.contentid" draggable="true" @dragstart="draggedIndex = index" @dragover.prevent @drop="dropAt(index)">
          <button class="route-drag-handle" type="button">⠿</button><b class="route-stop-number">{{ index + 1 }}</b>
          <div class="route-stop-image"><img v-if="stop.firstimage" :src="stop.firstimage.replace('http://', 'https://')" alt="" /><span v-else>{{ stop.category.slice(0, 1) }}</span></div>
          <div class="route-stop-content"><strong>{{ stop.title }}</strong><small>{{ stop.category }}</small><div><input v-model="stop.note" maxlength="300" placeholder="메모 추가" /><select v-model.number="stop.stay_minutes" aria-label="체류 시간"><option :value="30">30분</option><option :value="60">1시간</option><option :value="90">1시간 30분</option><option :value="120">2시간</option></select></div></div>
          <button class="route-stop-remove" type="button" aria-label="장소 삭제" @click="plannerStore.remove(stop.contentid)">×</button>
        </article>
      </div>
      <div v-else class="route-empty-course"><span>⌁</span><h3>아직 담은 장소가 없어요</h3><p>왼쪽 장소 목록이나 지도에서 여행지를 담아보세요.</p></div>
      <div class="route-drawer-summary"><span>총 {{ plannerStore.stops.length }}곳</span><span>예상 체류 {{ totalHours }}시간</span><button type="button" @click="plannerStore.clear">모두 비우기</button></div>
      <form class="route-save-form" @submit.prevent="submit">
        <input v-model="form.title" minlength="2" maxlength="160" required placeholder="코스 제목" />
        <textarea v-model="form.description" maxlength="2000" placeholder="코스 소개"></textarea>
        <input v-model="form.password" type="password" minlength="2" maxlength="100" required placeholder="수정용 비밀번호" />
        <p v-if="resultMessage">{{ resultMessage }}</p>
        <button type="submit" :disabled="saving || plannerStore.stops.length < 2">{{ saving ? '저장하는 중…' : editingCourseId ? '수정하고 AI 평가 받기' : '저장하고 AI 평가 받기' }}</button>
      </form>
    </aside>
  </Transition>
</template>
