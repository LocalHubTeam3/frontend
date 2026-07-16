<script setup>
import { computed } from 'vue'

const props = defineProps({
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  selectedDate: { type: String, required: true },
  weather: { type: Array, default: () => [] },
  loading: Boolean,
  error: String,
  fallback: Boolean,
})
const emit = defineEmits(['date-change', 'selected-date-change', 'retry'])
const selectedWeather = computed(() => props.weather.find((item) => String(item.date) === props.selectedDate))
const travelDates = computed(() => {
  const result = [], current = new Date(`${props.startDate}T00:00:00`), end = new Date(`${props.endDate}T00:00:00`)
  while (current <= end && result.length < 5) {
    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`
    result.push({ value, label: `${current.getMonth() + 1}/${current.getDate()}`, weekday: ['일', '월', '화', '수', '목', '금', '토'][current.getDay()] })
    current.setDate(current.getDate() + 1)
  }
  return result
})

const maxEndDate = computed(() => addDays(props.startDate, 4))

function addDays(value, amount) {
  const day = new Date(`${value}T00:00:00`)
  day.setDate(day.getDate() + amount)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

function changeDates(start, end) {
  if (!start) return
  if (!end) end = start
  const first = new Date(`${start}T00:00:00`), last = new Date(`${end}T00:00:00`)
  if (last < first) end = start
  const max = new Date(first); max.setDate(max.getDate() + 4)
  if (new Date(`${end}T00:00:00`) > max) end = `${max.getFullYear()}-${String(max.getMonth() + 1).padStart(2, '0')}-${String(max.getDate()).padStart(2, '0')}`
  emit('date-change', { start, end })
}

function metric(value, suffix = '') {
  return value == null ? '-' : `${Number(value).toFixed(Number(value) % 1 ? 1 : 0)}${suffix}`
}
</script>

<template>
  <section class="route-trip-panel" aria-label="여행 날짜와 날씨">
    <div class="route-trip-controls">
      <strong><span>▦</span> 여행 일정</strong>
      <label>시작<input :value="startDate" type="date" @change="changeDates($event.target.value, endDate)" /></label>
      <i>→</i>
      <label>종료<input :value="endDate" type="date" :min="startDate" :max="maxEndDate" @change="changeDates(startDate, $event.target.value)" /></label>
      <small>시작일 포함 최대 5일</small>
    </div>
    <div class="route-date-tabs" role="tablist">
      <button v-for="day in travelDates" :key="day.value" type="button" :class="{ active: selectedDate === day.value }" @click="emit('selected-date-change', day.value)"><b>{{ day.label }}</b><small>{{ day.weekday }}요일</small></button>
    </div>
    <div class="route-weather-card" :class="{ error }">
      <span class="route-weather-symbol">{{ selectedWeather?.condition?.includes('비') ? '☂' : selectedWeather?.condition === '흐림' ? '☁' : '☀' }}</span>
      <div><small>{{ selectedDate.slice(5).replace('-', '.') }} · 서울 · {{ selectedWeather?.forecast_type === 'mid' ? '중기예보' : '단기예보' }}<template v-if="fallback"> · 예시</template></small><strong>{{ loading ? '날씨를 불러오는 중...' : error ? '날씨를 불러오지 못했어요' : selectedWeather?.condition || '예보가 아직 없어요' }}</strong></div>
      <div v-if="selectedWeather && !loading" class="route-weather-metrics">
        <span><small>기온</small><b>{{ metric(selectedWeather.temperature_min, '°') }} / {{ metric(selectedWeather.temperature_max, '°') }}</b></span>
        <span><small>강수</small><b>{{ metric(selectedWeather.precipitation_probability, '%') }}</b></span>
        <span><small>습도</small><b>{{ metric(selectedWeather.humidity, '%') }}</b></span>
        <span><small>바람</small><b>{{ metric(selectedWeather.wind_speed, 'm/s') }}</b></span>
      </div>
      <button v-if="error" type="button" @click="emit('retry')">다시 시도</button>
    </div>
  </section>
</template>
