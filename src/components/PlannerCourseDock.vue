<script setup>
import { computed, ref } from 'vue'
import { plannerStore } from '../plannerStore'

const props = defineProps({ selectedDate: { type: String, required: true }, totalStopCount: { type: Number, default: 0 }, analyzing: Boolean, externalDragActive: Boolean, externalDragOver: Boolean })
const emit = defineEmits(['select', 'analyze', 'confirm'])
const expanded = ref(true)
const draggedIndex = ref(null)
let lastDragX = 0
const totalHours = computed(() => Math.round(plannerStore.stops.reduce((sum, stop) => sum + Number(stop.stay_minutes || 0), 0) / 30) / 2)
const selectedDateLabel = computed(() => new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(`${props.selectedDate}T00:00:00`)))

function startDrag(event, index) {
  draggedIndex.value = index
  lastDragX = event.clientX
  event.dataTransfer.effectAllowed = 'move'
}

function moveDuringDrag(event, index) {
  if (draggedIndex.value === null || draggedIndex.value === index) return
  const movement = event.clientX - lastDragX
  if (Math.abs(movement) < 2) return
  lastDragX = event.clientX

  const midpoint = event.currentTarget.getBoundingClientRect().left + (event.currentTarget.offsetWidth / 2)
  const movingForward = index > draggedIndex.value
  if ((movingForward && (movement < 0 || event.clientX < midpoint))
    || (!movingForward && (movement > 0 || event.clientX > midpoint))) return

  plannerStore.move(draggedIndex.value, index)
  draggedIndex.value = index
}

function finishDrag() {
  draggedIndex.value = null
}
const dock = ref(null)
function containsPoint(x, y) {
  const bounds = dock.value?.getBoundingClientRect()
  return !!bounds && x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom
}
defineExpose({ containsPoint })
</script>

<template>
  <section ref="dock" class="route-course-dock" :class="{ populated: plannerStore.stops.length, collapsed: !expanded, 'external-drag-active': externalDragActive, 'external-drag-over': externalDragOver }" aria-label="코스 장바구니">
    <div v-if="externalDragActive" class="route-external-drop-guide">{{ externalDragOver ? '놓아서 코스에 담기' : '장소를 이곳으로 끌어오세요' }}</div>
    <header>
      <div><b>코스 장바구니 <em>{{ selectedDateLabel }}</em></b><small>{{ plannerStore.stops.length ? `${plannerStore.stops.length}곳 · 약 ${totalHours}시간` : '선택한 날짜에 여행지를 담아보세요' }}</small></div>
      <div>
        <button v-if="plannerStore.stops.length" class="route-dock-clear" type="button" @click="plannerStore.clear()">비우기</button>
        <button v-if="plannerStore.stops.length >= 2" class="route-dock-ai" type="button" :disabled="analyzing" @click="emit('analyze')">{{ analyzing ? '분석 중...' : '✦ AI 분석' }}</button>
        <button v-if="totalStopCount >= 2" class="route-dock-confirm" type="button" @click="emit('confirm')">✓ 코스 확정하기</button>
        <button class="route-dock-toggle" type="button" :disabled="!plannerStore.stops.length" :aria-label="expanded ? '장바구니 접기' : '장바구니 펼치기'" @click="expanded = !expanded">{{ expanded ? '⌄' : '⌃' }}</button>
      </div>
    </header>
    <div v-if="plannerStore.stops.length && expanded" class="route-dock-body">
      <TransitionGroup name="route-dock" tag="div" class="route-dock-list">
        <article
          v-for="(stop, index) in plannerStore.stops"
          :key="stop.contentid"
          :class="{ dragging: draggedIndex === index }"
          draggable="true"
          @dragstart="startDrag($event, index)"
          @dragover.prevent="moveDuringDrag($event, index)"
          @drop.prevent="finishDrag"
          @dragend="finishDrag"
        >
          <button class="route-drag-handle" type="button" title="끌어서 순서 변경">⠿</button>
          <b>{{ index + 1 }}</b>
          <button class="route-dock-image" type="button" :title="`${stop.title} 지도에서 보기`" @click="emit('select', stop)"><img v-if="stop.firstimage" :src="stop.firstimage.replace('http://', 'https://')" alt="" /><span v-else>{{ stop.category.slice(0, 1) }}</span></button>
          <div><strong>{{ stop.title }}</strong><small>{{ stop.category }}</small></div>
          <button class="route-dock-remove" type="button" :aria-label="`${stop.title} 삭제`" @click="plannerStore.remove(stop.contentid)">×</button>
        </article>
      </TransitionGroup>
    </div>
  </section>
</template>
