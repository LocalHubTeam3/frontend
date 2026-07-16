import { reactive, watch } from 'vue'

const STORAGE_KEY = 'localhub-course-basket'

function normalizePlace(place) {
  return {
    ...place,
    contentid: String(place.contentid || place.id || ''),
    addr1: place.addr1 || place.address || '',
    firstimage: place.firstimage || place.image_url || '',
    mapx: String(place.mapx || place.longitude || ''),
    mapy: String(place.mapy || place.latitude || ''),
    note: place.note || '',
    stay_minutes: Number(place.stay_minutes) || 60,
  }
}

function loadSavedCourse() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    if (Array.isArray(saved)) return { legacy: saved.map(normalizePlace).filter((place) => place.contentid), days: {} }
    const source = saved?.days || saved
    const days = Object.fromEntries(Object.entries(source || {}).map(([day, places]) => [
      day, Array.isArray(places) ? places.map(normalizePlace).filter((place) => place.contentid) : [],
    ]))
    return { legacy: [], days }
  } catch {
    return { legacy: [], days: {} }
  }
}

const savedCourse = loadSavedCourse()

export const plannerStore = reactive({
  selectedDate: '',
  stopsByDate: savedCourse.days,
  legacyStops: savedCourse.legacy,
  get stops() {
    return this.stopsByDate[this.selectedDate] || []
  },
  get allStops() {
    return Object.values(this.stopsByDate).flat()
  },
  lastRemoved: null,
  drawerOpen: false,
  toast: '',
  setDate(date) {
    if (!date) return
    this.selectedDate = date
    if (!this.stopsByDate[date]) {
      this.stopsByDate[date] = this.legacyStops.length ? this.legacyStops.splice(0) : []
    }
    this.lastRemoved = null
  },
  add(place) {
    const normalized = normalizePlace(place)
    if (this.stops.some((item) => item.contentid === normalized.contentid)) {
      this.notify('이미 코스에 담긴 장소예요.')
      return false
    }
    this.stops.push(normalized)
    if (this.lastRemoved?.contentid === normalized.contentid) this.lastRemoved = null
    this.notify(`${normalized.title}을(를) 코스에 담았어요.`)
    return true
  },
  remove(contentid) {
    const normalizedId = String(contentid)
    const removed = this.stops.find((item) => item.contentid === normalizedId)
    if (!removed) return false
    this.lastRemoved = removed
    this.stopsByDate[this.selectedDate] = this.stops.filter((item) => item.contentid !== normalizedId)
    return true
  },
  move(from, to) {
    if (from === to || from < 0 || to < 0 || from >= this.stops.length || to >= this.stops.length) return
    const next = [...this.stops]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    this.stopsByDate[this.selectedDate] = next
  },
  replace(places, date = this.selectedDate) {
    if (!date) return
    this.stopsByDate[date] = places.map(normalizePlace).filter((place) => place.contentid)
    this.lastRemoved = null
  },
  replaceDays(days) {
    this.stopsByDate = Object.fromEntries(Object.entries(days || {}).map(([day, places]) => [
      day, places.map(normalizePlace).filter((place) => place.contentid),
    ]))
    if (this.selectedDate && !this.stopsByDate[this.selectedDate]) this.stopsByDate[this.selectedDate] = []
    this.lastRemoved = null
  },
  clear() {
    if (this.selectedDate) this.stopsByDate[this.selectedDate] = []
    this.lastRemoved = null
  },
  clearAll() {
    this.stopsByDate = this.selectedDate ? { [this.selectedDate]: [] } : {}
    this.lastRemoved = null
  },
  dismissRemoved() {
    this.lastRemoved = null
  },
  notify(message) {
    this.toast = message
    window.clearTimeout(this._toastTimer)
    this._toastTimer = window.setTimeout(() => { this.toast = '' }, 2400)
  },
})

watch(
  () => plannerStore.stopsByDate,
  (days) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ days })),
  { deep: true },
)
