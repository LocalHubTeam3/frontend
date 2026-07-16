<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'

const courses = ref([]), loading = ref(true), selected = ref(null), error = ref('')
const selectedCourseDate = ref('')
const passwordOpen = ref(false), passwordAction = ref(''), password = ref(''), actionError = ref(''), deleteConfirm = ref(false)
const router = useRouter()
const viewedThisSession = new Set()
onMounted(async () => {
  try { courses.value = await api('/courses?upcoming=true') } catch (e) { error.value = e.message }
  loading.value = false
})
function dday(date) {
  const diff = Math.ceil((new Date(`${date}T00:00:00`) - new Date().setHours(0,0,0,0)) / 86400000)
  return diff === 0 ? 'D-DAY' : `D-${diff}`
}
function formatDate(date) { return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(`${date}T00:00:00`)) }
function courseEndDate(course) {
  const end = new Date(`${course.start_date}T00:00:00`)
  end.setDate(end.getDate() + Math.max(1, Number(course.duration || 1)) - 1)
  return `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
}
function formatCoursePeriod(course) {
  const end = courseEndDate(course)
  return end === course.start_date ? formatDate(course.start_date) : `${formatDate(course.start_date)} ~ ${formatDate(end)}`
}
const courseDates = computed(() => selected.value ? Object.keys(selected.value.daily_places || { [selected.value.start_date]: selected.value.places }).sort() : [])
const selectedDayPlaces = computed(() => selected.value?.daily_places?.[selectedCourseDate.value] || selected.value?.places || [])
function courseViewKey(course) { return `localhub-course-viewed:${course.id}:${course.created_at || ''}` }
async function openCourse(course) {
  selected.value = course
  selectedCourseDate.value = course.start_date
  const key = courseViewKey(course)
  if (viewedThisSession.has(key)) return
  try {
    if (localStorage.getItem(key)) {
      viewedThisSession.add(key)
      return
    }
  } catch { /* use the in-memory guard when storage is unavailable */ }

  viewedThisSession.add(key)
  try { localStorage.setItem(key, '1') } catch { /* session guard still prevents repeat clicks */ }
  try {
    const result = await api(`/courses/${course.id}/view`, { method: 'POST' })
    course.views = result.views
  } catch {
    viewedThisSession.delete(key)
    try { localStorage.removeItem(key) } catch { /* allow a later retry where possible */ }
  }
}
function requestEdit() { passwordAction.value = 'edit'; password.value = ''; actionError.value = ''; passwordOpen.value = true }
function requestDelete() { actionError.value = ''; deleteConfirm.value = true }
function continueDelete() { deleteConfirm.value = false; passwordAction.value = 'delete'; password.value = ''; passwordOpen.value = true }
async function confirmPassword() {
  actionError.value = ''
  try {
    if (passwordAction.value === 'edit') {
      await api(`/courses/${selected.value.id}/verify`, { method: 'POST', body: JSON.stringify({ password: password.value }) })
      sessionStorage.setItem(`course-edit-${selected.value.id}`, password.value)
      await router.push({ path: '/planner', query: { edit: selected.value.id } })
      return
    }
    await api(`/courses/${selected.value.id}`, { method: 'DELETE', body: JSON.stringify({ password: password.value }) })
    courses.value = courses.value.filter(course => course.id !== selected.value.id)
    passwordOpen.value = false; selected.value = null
  } catch (e) { actionError.value = e.message }
}
</script>

<template>
  <section class="page-banner trips-banner"><div class="section-shell"><p class="eyebrow">YOUR JOURNEY</p><h1>다가오는 서울 여행</h1><p>가장 가까운 일정부터 차근차근 준비해 보세요.</p></div></section>
  <section class="section-shell trip-page"><div class="section-heading"><div><p class="eyebrow dark">UPCOMING COURSES</p><h2>모두의 여행 코스</h2></div><RouterLink class="button primary" to="/planner">새 코스 만들기 ＋</RouterLink></div>
    <div v-if="loading" class="loading-box">여행 코스를 불러오는 중...</div><div v-else-if="error" class="empty-box"><h3>코스를 불러오지 못했어요.</h3><p>{{ error }}</p></div>
    <div v-else-if="courses.length" class="trip-list"><article v-for="course in courses" :key="course.id" @click="openCourse(course)"><div class="trip-date" :class="{ period: course.duration > 1 }"><b>{{ dday(course.start_date) }}</b><div v-if="course.duration > 1" class="trip-period"><span>{{ formatDate(course.start_date) }}</span><i>~</i><span>{{ formatDate(courseEndDate(course)) }}</span></div><span v-else>{{ formatDate(course.start_date) }}</span></div><div class="trip-route"><div class="trip-thumbs"><span v-for="(place, i) in course.places.slice(0,3)" :key="place.contentid"><img v-if="place.firstimage" :src="place.firstimage.replace('http://','https://')" /><i v-else>{{ i+1 }}</i></span></div><div><h3>{{ course.title }}</h3><p>{{ course.places.map(p => p.title).join(' → ') }}</p><small>{{ course.places.length }}개 장소 · 조회 {{ course.views.toLocaleString() }}</small></div></div><button>자세히 보기 →</button></article></div>
    <div v-else class="empty-box big"><span>⌖</span><h3>예정된 여행 코스가 없어요</h3><p>서울의 장소를 골라 첫 코스를 만들어 보세요.</p><RouterLink class="button primary" to="/planner">첫 코스 만들기</RouterLink></div>
  </section>
  <div v-if="selected" class="modal-backdrop" @click.self="selected = null"><article class="course-modal"><button class="modal-close" @click="selected = null">×</button><p class="eyebrow dark">{{ dday(selected.start_date) }} · {{ formatCoursePeriod(selected) }} · 조회 {{ selected.views.toLocaleString() }}</p><h2>{{ selected.title }}</h2><p>{{ selected.description }}</p><div v-if="courseDates.length > 1" class="course-date-picker"><strong>여행 날짜를 선택하세요</strong><div class="course-date-tabs" role="tablist" aria-label="날짜별 코스"><button v-for="day in courseDates" :key="day" type="button" role="tab" :aria-selected="selectedCourseDate === day" :class="{ active: selectedCourseDate === day }" @click="selectedCourseDate = day"><b>{{ formatDate(day) }}</b><small>{{ selectedCourseDate === day ? '선택됨 · ' : '' }}{{ (selected.daily_places?.[day] || []).length }}곳</small></button></div></div><h3 class="course-day-heading">{{ formatDate(selectedCourseDate) }} 코스</h3><ol v-if="selectedDayPlaces.length"><li v-for="place in selectedDayPlaces" :key="place.contentid"><span>{{ place.category }}</span><div><b>{{ place.title }}</b><small>{{ place.addr1 }}</small></div></li></ol><p v-else class="course-day-empty">이 날짜에는 지정된 장소가 없습니다.</p><div class="ai-review"><span>✦</span><div><b>로컬메이트 한줄평</b><p>{{ selected.ai_review }}</p></div></div><div class="course-actions"><button @click="requestEdit">코스 수정</button><button class="danger" @click="requestDelete">코스 삭제</button></div></article></div>
  <div v-if="deleteConfirm" class="modal-backdrop" @click.self="deleteConfirm = false"><article class="password-modal confirm-modal"><button class="modal-close" @click="deleteConfirm = false">×</button><span>!</span><h2>정말 삭제할까요?</h2><p>삭제한 코스는 다시 복구할 수 없습니다.</p><div><button type="button" @click="deleteConfirm = false">취소</button><button type="button" class="danger" @click="continueDelete">삭제 계속하기</button></div></article></div>
  <div v-if="passwordOpen" class="modal-backdrop" @click.self="passwordOpen = false"><form class="password-modal" @submit.prevent="confirmPassword"><button type="button" class="modal-close" @click="passwordOpen = false">×</button><span>⌁</span><h2>비밀번호 확인</h2><p>코스를 만들 때 설정한 비밀번호를 입력해 주세요.</p><input v-model="password" type="password" required autofocus placeholder="비밀번호" /><p v-if="actionError" class="form-error">{{ actionError }}</p><button class="button primary">{{ passwordAction === 'edit' ? '확인하고 수정하기' : '확인하고 삭제하기' }}</button></form></div>
</template>
