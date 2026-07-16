<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, qs } from '../api'
import { plannerStore } from '../plannerStore'
import PlannerCourseDock from '../components/PlannerCourseDock.vue'
import PlannerCourseDrawer from '../components/PlannerCourseDrawer.vue'
import PlannerCourseConfirmModal from '../components/PlannerCourseConfirmModal.vue'
import PlannerAiPanel from '../components/PlannerAiPanel.vue'
import PlannerKakaoMap from '../components/PlannerKakaoMap.vue'
import PlannerPlaceCard from '../components/PlannerPlaceCard.vue'
import PlannerTripPanel from '../components/PlannerTripPanel.vue'
import LocationReviewPanel from '../components/LocationReviewPanel.vue'

const categories = [
  ['관광지', '⌂'], ['문화시설', '▣'], ['레포츠', '↗'], ['쇼핑', '◇'], ['숙박', '☾'], ['축제', '✦'],
]
const categoryColors = { 관광지: '#18705b', 문화시설: '#7353a6', 레포츠: '#e68a2e', 쇼핑: '#c65377', 숙박: '#3977aa', 축제: '#c84639', 여행코스: '#6a766f' }
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const defaultEnd = new Date(now); defaultEnd.setDate(defaultEnd.getDate() + 2)
const defaultEndDate = `${defaultEnd.getFullYear()}-${String(defaultEnd.getMonth() + 1).padStart(2, '0')}-${String(defaultEnd.getDate()).padStart(2, '0')}`
const route = useRoute(), router = useRouter()
const selectedCategory = ref(''), query = ref(''), submittedQuery = ref('')
const locations = ref([]), summary = ref({ total: 0, categories: {} }), loading = ref(false), error = ref('')
const panelOpen = ref(true), focusPlace = ref(null), previewPlace = ref(null), startDate = ref(today), endDate = ref(defaultEndDate)
const previewPosition = ref(null)
const weather = ref([]), weatherFallback = ref(false), weatherLoading = ref(false), weatherError = ref('')
const selectedDate = ref(today)
plannerStore.setDate(today)
const categoryStrip = ref(null), categoryDragging = ref(false)
const courseDock = ref(null)
const draggedPlace = ref(null), dragPoint = ref({ x: 0, y: 0 }), dragOverDock = ref(false)
const contextMenu = ref(null)
const editingCourseId = ref(null), initialForm = ref({ title: '', description: '', password: '' })
const saving = ref(false), resultMessage = ref('')
const confirmOpen = ref(false), confirmError = ref('')
const aiOpen = ref(false), aiLoading = ref(false), aiError = ref(''), aiResult = ref(null)
const visiblePlaces = computed(() => locations.value.slice(0, 30))
const courseDays = computed(() => {
  const days = [], current = new Date(`${startDate.value}T00:00:00`), last = new Date(`${endDate.value}T00:00:00`)
  while (current <= last && days.length < 5) {
    days.push(`${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`)
    current.setDate(current.getDate() + 1)
  }
  return days
})
const courseStops = computed(() => courseDays.value.flatMap((day) => plannerStore.stopsByDate[day] || []))
let loadSequence = 0
let focusSequence = 0
let categoryDragStartX = 0, categoryDragScrollLeft = 0, categoryDragMoved = false, suppressCategoryClickUntil = 0
let dragCandidate = null

function markerColor(category) {
  return categoryColors[category] || '#18705b'
}
function isSelected(place) {
  return plannerStore.stops.some((item) => String(item.contentid) === String(place.contentid))
}
async function selectPlace(place) {
  if (plannerStore.lastRemoved && String(plannerStore.lastRemoved.contentid) !== String(place.contentid)) {
    plannerStore.dismissRemoved()
  }
  const requestId = ++focusSequence
  previewPlace.value = null
  previewPosition.value = null
  focusPlace.value = null
  aiOpen.value = false
  await nextTick()
  if (requestId === focusSequence) focusPlace.value = place
}
function showFocusedPlace(place) {
  if (String(focusPlace.value?.contentid) === String(place?.contentid)) previewPlace.value = place
}
function updatePreviewPosition(position) {
  previewPosition.value = position
}
function clearPreview() {
  focusSequence += 1
  focusPlace.value = null
  previewPlace.value = null
  previewPosition.value = null
  closeContextMenu()
}
function addPreview() {
  if (previewPlace.value && plannerStore.add(previewPlace.value)) clearPreview()
}
async function loadLocations() {
  const requestId = ++loadSequence
  if (!selectedCategory.value && !submittedQuery.value) {
    locations.value = []
    error.value = ''
    loading.value = false
    return
  }
  loading.value = true; error.value = ''
  try {
    const first = await api(`/locations${qs({ category: selectedCategory.value, q: submittedQuery.value, page: 1, size: 1000 })}`)
    const remaining = first.pages > 1
      ? await Promise.all(Array.from({ length: first.pages - 1 }, (_, index) => api(`/locations${qs({ category: selectedCategory.value, q: submittedQuery.value, page: index + 2, size: 1000 })}`)))
      : []
    if (requestId !== loadSequence) return
    locations.value = [first, ...remaining].flatMap((result) => result.items)
  } catch (requestError) {
    if (requestId === loadSequence) error.value = requestError.message
  } finally {
    if (requestId === loadSequence) loading.value = false
  }
}
function search() {
  submittedQuery.value = query.value.trim()
  loadLocations()
}
function chooseCategory(category) {
  if (performance.now() < suppressCategoryClickUntil) return
  selectedCategory.value = category
  loadLocations()
}
function startCategoryDrag(event) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return
  categoryDragStartX = event.clientX
  categoryDragScrollLeft = categoryStrip.value.scrollLeft
  categoryDragMoved = false
}
function moveCategoryDrag(event) {
  if (event.pointerType !== 'mouse' || !(event.buttons & 1)) return
  const distance = event.clientX - categoryDragStartX
  if (Math.abs(distance) > 4) {
    categoryDragMoved = true
    categoryDragging.value = true
  }
  if (categoryDragMoved) categoryStrip.value.scrollLeft = categoryDragScrollLeft - distance
}
function endCategoryDrag(event) {
  if (event.pointerType !== 'mouse') return
  if (categoryDragMoved) suppressCategoryClickUntil = performance.now() + 200
  categoryDragging.value = false
}
function startPlaceDrag(place, event) {
  if (event.button !== 0) return
  startPlaceDragAt(place, { x: event.clientX, y: event.clientY })
}
function startPlaceDragAt(place, point) {
  dragCandidate = { place, startX: point.x, startY: point.y }
  dragPoint.value = { x: point.x, y: point.y }
  window.addEventListener('pointermove', movePlaceDrag, true)
  window.addEventListener('pointerup', finishPlaceDrag, { once: true, capture: true })
}
function movePlaceDrag(event) {
  if (!dragCandidate) return
  const distance = Math.hypot(event.clientX - dragCandidate.startX, event.clientY - dragCandidate.startY)
  if (!draggedPlace.value && distance < 6) return
  draggedPlace.value = dragCandidate.place
  dragPoint.value = { x: event.clientX, y: event.clientY }
  dragOverDock.value = courseDock.value?.containsPoint(event.clientX, event.clientY) || false
}
function finishPlaceDrag(event) {
  if (draggedPlace.value && courseDock.value?.containsPoint(event.clientX, event.clientY)) {
    plannerStore.add(draggedPlace.value)
  }
  cancelPlaceDrag()
}
function cancelPlaceDrag() {
  dragCandidate = null
  draggedPlace.value = null
  dragOverDock.value = false
  window.removeEventListener('pointermove', movePlaceDrag, true)
  window.removeEventListener('pointerup', finishPlaceDrag, true)
}
function openContextMenu(place, point) {
  const width = 190, height = 96, margin = 10
  contextMenu.value = {
    place,
    x: Math.min(point.x, window.innerWidth - width - margin),
    y: Math.min(point.y, window.innerHeight - height - margin),
  }
}
function openDomContextMenu(place, event) {
  openContextMenu(place, { x: event.clientX, y: event.clientY })
}
function closeContextMenu() {
  contextMenu.value = null
}
function addFromContext() {
  if (contextMenu.value && !isSelected(contextMenu.value.place)) plannerStore.add(contextMenu.value.place)
  closeContextMenu()
}
function removeFromContext() {
  if (contextMenu.value && isSelected(contextMenu.value.place)) plannerStore.remove(String(contextMenu.value.place.contentid))
  closeContextMenu()
}
function handleEscape(event) {
  if (event.key === 'Escape') {
    closeContextMenu()
    cancelPlaceDrag()
  }
}
async function loadWeather(value = startDate.value, last = endDate.value) {
  startDate.value = value
  endDate.value = last
  weatherLoading.value = true; weatherError.value = ''
  try {
    const result = await api(`/weather${qs({ start_date: value, end_date: last })}`)
    weather.value = result.items
    weatherFallback.value = result.is_fallback
  } catch (requestError) {
    weather.value = []
    weatherFallback.value = false
    weatherError.value = requestError.message
  } finally {
    weatherLoading.value = false
  }
}
function selectTripDate(value) {
  selectedDate.value = value
  plannerStore.setDate(value)
}
function changeTripDates({ start, end }) {
  selectTripDate(start)
  loadWeather(start, end)
}
async function analyzeCourse() {
  if (plannerStore.stops.length < 2) return
  aiOpen.value = true; aiLoading.value = true; aiError.value = ''; aiResult.value = null
  try {
    aiResult.value = await api('/ai/travel-basket-feedback', {
      method: 'POST',
      body: JSON.stringify({
        places: plannerStore.stops.map(({ contentid, title, category, addr1, firstimage, mapx, mapy }) => ({ contentid, title, category, addr1: addr1 || '', firstimage: firstimage || '', mapx, mapy })),
        weather: weather.value,
      }),
    })
  } catch (requestError) {
    aiError.value = requestError.message
  } finally {
    aiLoading.value = false
  }
}
function applyAiOrder() {
  if (!aiResult.value) return
  const byId = new Map(plannerStore.stops.map((place) => [String(place.contentid), place]))
  plannerStore.replace(aiResult.value.recommended_route.location_ids.map((id) => byId.get(String(id))).filter(Boolean))
  plannerStore.notify('AI 추천 순서를 장바구니에 적용했습니다.')
}
async function loadCourseForEdit() {
  const courseId = Number(route.query.edit)
  if (!Number.isInteger(courseId) || courseId < 1) return
  try {
    const course = await api(`/courses/${courseId}`)
    editingCourseId.value = courseId
    startDate.value = course.start_date
    const courseEnd = new Date(`${course.start_date}T00:00:00`); courseEnd.setDate(courseEnd.getDate() + Math.min(Number(course.duration || 1), 5) - 1)
    endDate.value = `${courseEnd.getFullYear()}-${String(courseEnd.getMonth() + 1).padStart(2, '0')}-${String(courseEnd.getDate()).padStart(2, '0')}`
    selectTripDate(course.start_date)
    plannerStore.replaceDays(course.daily_places || { [course.start_date]: course.places })
    initialForm.value = {
      title: course.title,
      description: course.description || '',
      password: sessionStorage.getItem(`course-edit-${courseId}`) || '',
    }
    plannerStore.drawerOpen = false
    await loadWeather(course.start_date, endDate.value)
  } catch (requestError) {
    resultMessage.value = requestError.message
  }
}
async function saveCourse(form) {
  const duration = Math.round((new Date(`${endDate.value}T00:00:00`) - new Date(`${form.start_date}T00:00:00`)) / 86400000) + 1
  const dailyPlaces = {}
  for (let offset = 0; offset < duration; offset += 1) {
    const day = new Date(`${form.start_date}T00:00:00`); day.setDate(day.getDate() + offset)
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
    dailyPlaces[key] = (plannerStore.stopsByDate[key] || []).map(({ contentid, title, category, addr1, firstimage, mapx, mapy }) => ({ contentid, title, category, addr1: addr1 || '', firstimage: firstimage || '', mapx, mapy }))
  }
  const allPlaces = Object.values(dailyPlaces).flat()
  if (allPlaces.length < 2) return
  saving.value = true; resultMessage.value = ''
  try {
    const payload = {
      title: form.title,
      description: form.description,
      password: form.password,
      start_date: form.start_date,
      duration,
      places: allPlaces,
      daily_places: dailyPlaces,
    }
    const endpoint = editingCourseId.value ? `/courses/${editingCourseId.value}` : '/courses'
    const result = await api(endpoint, { method: editingCourseId.value ? 'PUT' : 'POST', body: JSON.stringify(payload) })
    resultMessage.value = result.ai_review
    plannerStore.notify(editingCourseId.value ? '코스 수정 내용을 저장했어요.' : '새 여행 코스를 저장했어요.')
    if (editingCourseId.value) {
      sessionStorage.removeItem(`course-edit-${editingCourseId.value}`)
      editingCourseId.value = null
      await router.replace('/planner')
    }
    return true
  } catch (requestError) {
    resultMessage.value = requestError.message
    return false
  } finally {
    saving.value = false
  }
}
function openCourseConfirm() {
  if (courseStops.value.length < 2) {
    plannerStore.notify('전체 일정에 장소를 2곳 이상 담아주세요.')
    return
  }
  confirmError.value = ''
  confirmOpen.value = true
}
async function confirmCourse(form) {
  confirmError.value = ''
  const saved = await saveCourse(form)
  if (!saved) {
    confirmError.value = resultMessage.value
    return
  }
  confirmOpen.value = false
  plannerStore.clearAll()
  await router.push('/trips')
}
onMounted(async () => {
  window.addEventListener('click', closeContextMenu)
  window.addEventListener('keydown', handleEscape)
  try { summary.value = await api('/locations/summary') } catch { /* category counts are optional */ }
  await loadWeather()
  await loadCourseForEdit()
})
onBeforeUnmount(() => {
  window.removeEventListener('click', closeContextMenu)
  window.removeEventListener('keydown', handleEscape)
  cancelPlaceDrag()
})
</script>

<template>
  <section class="route-planner-view" :class="{ 'panel-collapsed': !panelOpen }">
    <PlannerKakaoMap :places="locations" :stops="plannerStore.stops" :ghost-place="plannerStore.lastRemoved" :focus-place="focusPlace" @select="selectPlace" @focus-complete="showFocusedPlace" @focus-position="updatePreviewPosition" @clear-preview="clearPreview" @drag-candidate="startPlaceDragAt" @place-context="openContextMenu" />
    <PlannerTripPanel :start-date="startDate" :end-date="endDate" :selected-date="selectedDate" :weather="weather" :loading="weatherLoading" :error="weatherError" :fallback="weatherFallback" @date-change="changeTripDates" @selected-date-change="selectTripDate" @retry="loadWeather()" />
    <Transition name="route-panel">
      <aside v-if="panelOpen" class="route-explore-panel">
        <button class="route-panel-close" type="button" aria-label="장소 패널 닫기" title="장소 패널 닫기" @click="panelOpen = false">×</button>
        <header><small>BUILD YOUR SEOUL</small><div><h1>{{ editingCourseId ? '코스 수정하기' : '장소 찾기' }}</h1><p>마음에 드는 장소를 가볍게 담아보세요.</p></div></header>
        <form class="route-place-search" @submit.prevent="search"><span>⌕</span><input v-model="query" placeholder="장소명이나 주소를 입력하세요" /><button>검색</button></form>
        <div ref="categoryStrip" class="route-category-strip" :class="{ dragging: categoryDragging }" @pointerdown="startCategoryDrag" @pointermove="moveCategoryDrag" @pointerup="endCategoryDrag" @pointercancel="endCategoryDrag">
          <button v-for="item in categories" :key="item[0]" type="button" :class="{ active: selectedCategory === item[0] }" :style="{ '--category': markerColor(item[0]) }" @click="chooseCategory(item[0])"><span>{{ item[1] }}</span>{{ item[0] }}<small>{{ summary.categories[item[0]] || 0 }}</small></button>
        </div>
        <div class="route-results-head"><p><strong>{{ selectedCategory || '장소' }}</strong><template v-if="selectedCategory || submittedQuery"> 장소 <b>{{ locations.length.toLocaleString() }}</b>곳</template></p><small>지도에서는 가까운 장소를 묶어 표시합니다</small></div>
        <div class="route-results-pane">
          <div v-if="loading && !locations.length" class="route-panel-state">장소를 불러오는 중…</div>
          <div v-else-if="error" class="route-panel-state error">{{ error }}</div>
          <div v-else-if="!selectedCategory && !submittedQuery" class="route-panel-state">카테고리를 선택하거나 장소를 검색해 주세요.</div>
          <div v-else-if="!locations.length" class="route-panel-state">조건에 맞는 장소가 없어요.</div>
          <div v-else class="route-place-grid"><PlannerPlaceCard v-for="place in visiblePlaces" :key="`${place.category}-${place.contentid}`" :place="place" @select="selectPlace" @drag-start="startPlaceDrag" @place-context="openDomContextMenu" /></div>
        </div>
      </aside>
    </Transition>
    <button v-if="!panelOpen" class="route-panel-open" type="button" @click="panelOpen = true"><span>⌕</span> 장소 찾기 <b>›</b></button>
    <article
      v-if="previewPlace && previewPosition?.visible"
      class="route-map-preview"
      :style="{ left: `${previewPosition.x + 18}px`, top: `${previewPosition.y - 16}px`, transform: 'translateY(-100%)' }"
      @pointerdown="startPlaceDrag(previewPlace, $event)"
      @contextmenu.prevent.stop="openDomContextMenu(previewPlace, $event)"
    >
      <div class="route-preview-image"><img v-if="previewPlace.firstimage" :src="previewPlace.firstimage.replace('http://', 'https://')" :alt="previewPlace.title" /><span v-else>LOCAL<br />SEOUL</span></div>
      <div class="route-preview-copy">
        <small>{{ previewPlace.category }}</small>
        <h2>{{ previewPlace.title }}</h2>
        <p>{{ previewPlace.addr1 || '주소 정보 없음' }}</p>
        <em>{{ previewPlace.tel || '연락처 정보 없음' }}</em>
        <LocationReviewPanel :content-id="previewPlace.contentid" compact />
        <button type="button" :disabled="isSelected(previewPlace)" @click="addPreview">{{ isSelected(previewPlace) ? '✓ 코스에 담긴 장소' : '＋ 코스에 담기' }}</button>
      </div>
      <button class="route-preview-close" type="button" aria-label="장소 미리보기 닫기" @click="clearPreview">×</button>
    </article>
    <div class="route-map-status"><i></i><span>장소 {{ locations.length.toLocaleString() }}곳 · 선택 순서대로 직선 연결</span></div>
    <PlannerCourseDock ref="courseDock" :selected-date="selectedDate" :total-stop-count="courseStops.length" :analyzing="aiLoading" :external-drag-active="!!draggedPlace" :external-drag-over="dragOverDock" @select="selectPlace" @analyze="analyzeCourse" @confirm="openCourseConfirm" />
    <div v-if="draggedPlace" class="route-place-drag-ghost" :style="{ left: `${dragPoint.x}px`, top: `${dragPoint.y}px` }"><small>{{ draggedPlace.category }}</small><strong>{{ draggedPlace.title }}</strong><span>{{ dragOverDock ? '여기에 놓아 코스에 담기' : '코스 장바구니로 끌어보세요' }}</span></div>
    <nav v-if="contextMenu" class="route-place-context" :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }" aria-label="장소 코스 메뉴" @click.stop @contextmenu.prevent>
      <strong>{{ contextMenu.place.title }}</strong>
      <button type="button" :disabled="isSelected(contextMenu.place)" @click="addFromContext">＋ 코스에 넣기</button>
      <button type="button" :disabled="!isSelected(contextMenu.place)" @click="removeFromContext">－ 코스에서 빼기</button>
    </nav>
    <PlannerAiPanel v-if="aiOpen" :result="aiResult" :loading="aiLoading" :error="aiError" @close="aiOpen = false" @apply="applyAiOrder" />
  </section>
  <PlannerCourseDrawer :start-date="startDate" :weather="weather" :weather-fallback="weatherFallback" :editing-course-id="editingCourseId" :initial-form="initialForm" :saving="saving" :result-message="resultMessage" @date-change="(value) => loadWeather(value, endDate)" @save="saveCourse" />
  <PlannerCourseConfirmModal v-if="confirmOpen" :start-date="startDate" :end-date="endDate" :places="courseStops" :saving="saving" :error="confirmError" @close="confirmOpen = false" @save="confirmCourse" />
  <Transition name="route-toast"><div v-if="plannerStore.toast" class="route-toast" role="status">{{ plannerStore.toast }}</div></Transition>
</template>
