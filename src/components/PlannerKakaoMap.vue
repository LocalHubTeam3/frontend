<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  places: { type: Array, default: () => [] },
  stops: { type: Array, default: () => [] },
  ghostPlace: { type: Object, default: null },
  focusPlace: { type: Object, default: null },
})
const emit = defineEmits(['select', 'clear-preview', 'focus-complete', 'focus-position', 'drag-candidate', 'place-context'])
const mapEl = ref(null)
const mapError = ref('')
const key = import.meta.env.VITE_KAKAO_MAP_KEY
const categoryColors = { 관광지: '#18705b', 문화시설: '#7353a6', 레포츠: '#e68a2e', 쇼핑: '#c65377', 숙박: '#3977aa', 축제: '#c84639', 여행코스: '#6a766f' }
const SEOUL_BOUNDS = { south: 37.3, north: 37.8, west: 126.7, east: 127.3 }
const CLUSTER_OPTIONS = { minLevel: 4, minClusterSize: 10, gridSize: 110 }
let map
let overlays = []
let clusterer
let routeLine
let resizeObserver
let resizeFrame
let positionFrame
let focusSequence = 0
let focusIdleHandler
let mapMovementHandler
const markerImageCache = new Map()

function coordinates(place) {
  const latitude = Number(place?.mapy)
  const longitude = Number(place?.mapx)
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= SEOUL_BOUNDS.south && latitude <= SEOUL_BOUNDS.north
    && longitude >= SEOUL_BOUNDS.west && longitude <= SEOUL_BOUNDS.east
    ? { latitude, longitude }
    : null
}

function loadKakao() {
  if (window.kakao?.maps) return Promise.resolve(window.kakao)
  if (window.__localHubKakaoPromise) return window.__localHubKakaoPromise

  window.__localHubKakaoPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false&libraries=clusterer`
    script.onload = () => window.kakao.maps.load(() => resolve(window.kakao))
    script.onerror = () => reject(new Error('카카오맵 SDK를 불러오지 못했습니다.'))
    document.head.appendChild(script)
  })
  return window.__localHubKakaoPromise
}

function clearMapItems() {
  clusterer?.clear()
  overlays.forEach((overlay) => overlay.setMap(null))
  overlays = []
  routeLine?.setMap(null)
  routeLine = null
}

function markerContent(place, order, ghost = false) {
  const marker = document.createElement('button')
  marker.type = 'button'
  marker.className = `route-map-pin${order >= 0 ? ' selected' : ''}${ghost ? ' ghost' : ''}`
  marker.style.setProperty('--pin', categoryColors[place.category] || '#18705b')
  marker.title = ghost ? `${place.title} 코스에 다시 담기` : (place.title || '장소 보기')
  marker.setAttribute('aria-label', marker.title)
  marker.addEventListener('mousedown', (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (event.button === 0) emit('drag-candidate', place, { x: event.clientX, y: event.clientY })
  })
  marker.addEventListener('contextmenu', (event) => {
    event.preventDefault()
    event.stopPropagation()
    emit('place-context', place, { x: event.clientX, y: event.clientY })
  })
  marker.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    window.kakao.maps.event.preventMap()
    emit('select', place)
  })

  const inner = document.createElement(order >= 0 ? 'b' : 'i')
  if (order >= 0) inner.textContent = String(order + 1)
  marker.append(inner)
  return marker
}

function markerImage(kakao, category) {
  const color = categoryColors[category] || categoryColors.관광지
  if (markerImageCache.has(color)) return markerImageCache.get(color)

  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 84
  const context = canvas.getContext('2d')
  context.scale(2, 2)
  context.beginPath()
  context.moveTo(16, 40)
  context.bezierCurveTo(14, 36, 4, 26, 4, 16)
  context.arc(16, 16, 12, Math.PI, 0)
  context.bezierCurveTo(28, 26, 18, 36, 16, 40)
  context.closePath()
  context.fillStyle = color
  context.fill()
  context.lineWidth = 3
  context.strokeStyle = '#fff'
  context.stroke()
  context.beginPath()
  context.arc(16, 16, 4, 0, Math.PI * 2)
  context.fillStyle = '#fff'
  context.fill()

  const image = new kakao.maps.MarkerImage(
    canvas.toDataURL('image/png'),
    new kakao.maps.Size(32, 42),
    { offset: new kakao.maps.Point(16, 42) },
  )
  markerImageCache.set(color, image)
  return image
}

function emitFocusPosition() {
  window.cancelAnimationFrame(positionFrame)
  positionFrame = window.requestAnimationFrame(() => {
    const point = coordinates(props.focusPlace)
    if (!map || !point) return
    const pixel = map.getProjection().containerPointFromCoords(
      new window.kakao.maps.LatLng(point.latitude, point.longitude),
    )
    const width = mapEl.value.clientWidth
    const height = mapEl.value.clientHeight
    emit('focus-position', {
      x: pixel.x,
      y: pixel.y,
      visible: pixel.x >= 0 && pixel.x <= width && pixel.y >= 0 && pixel.y <= height,
    })
  })
}

function drawMap({ fitBounds = false } = {}) {
  if (!map || !window.kakao) return
  clearMapItems()

  const kakao = window.kakao
  const stopIds = new Set(props.stops.map((place) => String(place.contentid)))
  const ghostId = props.ghostPlace ? String(props.ghostPlace.contentid) : null
  const mapPlaces = props.places.filter((place) => !stopIds.has(String(place.contentid)) && String(place.contentid) !== ghostId)
  const bounds = new kakao.maps.LatLngBounds()
  let pointCount = 0
  const markers = []

  mapPlaces.forEach((place) => {
    const point = coordinates(place)
    if (!point) return
    const position = new kakao.maps.LatLng(point.latitude, point.longitude)
    const marker = new kakao.maps.Marker({
      position,
      title: place.title,
      image: markerImage(kakao, place.category),
      draggable: true,
    })
    kakao.maps.event.addListener(marker, 'click', () => emit('select', place))
    kakao.maps.event.addListener(marker, 'dragstart', () => {
      const rect = mapEl.value.getBoundingClientRect()
      const point = map.getProjection().containerPointFromCoords(position)
      emit('drag-candidate', place, { x: rect.left + point.x, y: rect.top + point.y })
    })
    kakao.maps.event.addListener(marker, 'dragend', () => marker.setPosition(position))
    kakao.maps.event.addListener(marker, 'rightclick', (mouseEvent) => {
      window.kakao.maps.event.preventMap()
      const rect = mapEl.value.getBoundingClientRect()
      const point = mouseEvent?.point || map.getProjection().containerPointFromCoords(position)
      emit('place-context', place, { x: rect.left + point.x, y: rect.top + point.y })
    })
    markers.push(marker)
    bounds.extend(position)
    pointCount += 1
  })
  clusterer ??= new kakao.maps.MarkerClusterer({
    map, averageCenter: true, ...CLUSTER_OPTIONS,
    styles: [{ width: '42px', height: '42px', color: '#fff', background: '#18705b', border: '3px solid #fff', borderRadius: '50%', boxShadow: '0 4px 14px #10231d55', textAlign: 'center', lineHeight: '36px', fontSize: '11px', fontWeight: '800' }],
  })
  clusterer.addMarkers(markers)

  props.stops.forEach((place, order) => {
    const point = coordinates(place)
    if (!point) return
    const overlay = new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(point.latitude, point.longitude), content: markerContent(place, order),
      clickable: true, xAnchor: 0.5, yAnchor: 1, zIndex: 7,
    })
    overlay.setMap(map)
    overlays.push(overlay)
  })

  if (props.ghostPlace) {
    const point = coordinates(props.ghostPlace)
    if (point) {
      const overlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(point.latitude, point.longitude),
        content: markerContent(props.ghostPlace, -1, true),
        clickable: true, xAnchor: 0.5, yAnchor: 1, zIndex: 6,
      })
      overlay.setMap(map)
      overlays.push(overlay)
    }
  }

  const route = props.stops.map((place) => coordinates(place)).filter(Boolean)
  if (route.length > 1) {
    routeLine = new kakao.maps.Polyline({
      path: route.map((point) => new kakao.maps.LatLng(point.latitude, point.longitude)),
      strokeWeight: 4,
      strokeColor: '#ef694d',
      strokeOpacity: 0.9,
      strokeStyle: 'shortdash',
    })
    routeLine.setMap(map)
  }

  if (fitBounds && pointCount) map.setBounds(bounds, 70, 70, 70, 70)
}

function focus(place) {
  if (!map || !window.kakao) return
  const point = coordinates(place)
  if (!point) return

  const requestId = ++focusSequence
  const target = new window.kakao.maps.LatLng(point.latitude, point.longitude)
  const center = map.getCenter()
  const alreadyArrived = map.getLevel() <= 4
    && Math.abs(center.getLat() - point.latitude) < 0.00001
    && Math.abs(center.getLng() - point.longitude) < 0.00001
  if (focusIdleHandler) window.kakao.maps.event.removeListener(map, 'idle', focusIdleHandler)
  if (alreadyArrived) {
    focusIdleHandler = null
    window.requestAnimationFrame(() => {
      if (requestId === focusSequence) {
        emitFocusPosition()
        emit('focus-complete', place)
      }
    })
    return
  }
  focusIdleHandler = () => {
    window.kakao.maps.event.removeListener(map, 'idle', focusIdleHandler)
    focusIdleHandler = null
    if (requestId === focusSequence) {
      emitFocusPosition()
      emit('focus-complete', place)
    }
  }
  window.kakao.maps.event.addListener(map, 'idle', focusIdleHandler)

  if (map.getLevel() > 4) map.setLevel(4)
  map.panTo(target)
}

function relayoutMap() {
  if (!map) return
  window.cancelAnimationFrame(resizeFrame)
  resizeFrame = window.requestAnimationFrame(() => {
    const center = map.getCenter()
    map.relayout()
    map.setCenter(center)
    emitFocusPosition()
  })
}

onMounted(async () => {
  if (!key) {
    mapError.value = '.env에 VITE_KAKAO_MAP_KEY를 설정해 주세요.'
    return
  }
  try {
    await loadKakao()
    map = new window.kakao.maps.Map(mapEl.value, {
      center: new window.kakao.maps.LatLng(37.5665, 126.978),
      level: 8,
    })
    map.addControl(new window.kakao.maps.ZoomControl(), window.kakao.maps.ControlPosition.RIGHT)
    window.kakao.maps.event.addListener(map, 'click', () => emit('clear-preview'))
    mapMovementHandler = emitFocusPosition
    window.kakao.maps.event.addListener(map, 'center_changed', mapMovementHandler)
    window.kakao.maps.event.addListener(map, 'zoom_changed', mapMovementHandler)
    resizeObserver = new ResizeObserver(relayoutMap)
    resizeObserver.observe(mapEl.value)
    window.addEventListener('resize', relayoutMap)
    map.relayout()
    drawMap({ fitBounds: true })
  } catch (error) {
    mapError.value = error.message
  }
})

watch(() => props.places, () => drawMap({ fitBounds: true }))
watch(() => props.stops, () => drawMap(), { deep: true })
watch(() => props.ghostPlace, () => drawMap(), { deep: true })
watch(() => props.focusPlace, focus)
onBeforeUnmount(() => {
  focusSequence += 1
  if (focusIdleHandler && map) window.kakao.maps.event.removeListener(map, 'idle', focusIdleHandler)
  if (mapMovementHandler && map) {
    window.kakao.maps.event.removeListener(map, 'center_changed', mapMovementHandler)
    window.kakao.maps.event.removeListener(map, 'zoom_changed', mapMovementHandler)
  }
  resizeObserver?.disconnect()
  window.removeEventListener('resize', relayoutMap)
  window.cancelAnimationFrame(resizeFrame)
  window.cancelAnimationFrame(positionFrame)
  clearMapItems()
})
</script>

<template>
  <div class="route-map">
    <div ref="mapEl" class="route-kakao-canvas"></div>
    <div v-if="mapError" class="route-map-error"><strong>지도를 불러오지 못했습니다.</strong><span>{{ mapError }}</span></div>
  </div>
</template>
