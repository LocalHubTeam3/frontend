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

function loadSavedPlaces() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.map(normalizePlace).filter((place) => place.contentid) : []
  } catch {
    return []
  }
}

export const plannerStore = reactive({
  stops: loadSavedPlaces(),
  lastRemoved: null,
  drawerOpen: false,
  toast: '',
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
    this.stops = this.stops.filter((item) => item.contentid !== normalizedId)
    return true
  },
  move(from, to) {
    if (from === to || from < 0 || to < 0 || from >= this.stops.length || to >= this.stops.length) return
    const next = [...this.stops]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    this.stops = next
  },
  replace(places) {
    this.stops = places.map(normalizePlace).filter((place) => place.contentid)
    this.lastRemoved = null
  },
  clear() {
    this.stops = []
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
  () => plannerStore.stops,
  (stops) => localStorage.setItem(STORAGE_KEY, JSON.stringify(stops)),
  { deep: true },
)
