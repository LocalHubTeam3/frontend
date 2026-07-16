<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { api } from '../api'

const props = defineProps({
  contentId: { type: [String, Number], required: true },
  compact: Boolean,
})

const summary = ref(null)
const loading = ref(false)
const error = ref('')
let requestSequence = 0
let controller = null

async function load() {
  const contentId = String(props.contentId || '')
  if (!contentId) return
  const requestId = ++requestSequence
  controller?.abort()
  controller = new AbortController()
  summary.value = null
  error.value = ''
  loading.value = true
  try {
    const result = await api(`/locations/${encodeURIComponent(contentId)}/reviews`, { signal: controller.signal })
    if (requestId === requestSequence) summary.value = result
  } catch (requestError) {
    if (requestId === requestSequence && requestError.name !== 'AbortError') error.value = requestError.message
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

watch(() => props.contentId, load, { immediate: true })
onBeforeUnmount(() => {
  requestSequence += 1
  controller?.abort()
})
</script>

<template>
  <section :class="['location-review-panel', { compact }]" aria-live="polite" @pointerdown.stop>
    <div v-if="loading" class="location-review-state">리뷰를 불러오는 중…</div>
    <div v-else-if="error" class="location-review-state error">
      <span>리뷰를 불러오지 못했어요.</span>
      <button type="button" @click="load">다시 시도</button>
    </div>
    <template v-else-if="summary">
      <header class="location-review-heading">
        <div>
          <small>PLACE REVIEWS</small>
          <strong>★ {{ summary.average_rating.toFixed(1) }} · 리뷰 {{ summary.review_count.toLocaleString() }}개</strong>
        </div>
        <span>최근 리뷰 3개</span>
      </header>
      <div v-if="summary.recent_reviews.length" class="location-review-list">
        <article v-for="review in summary.recent_reviews" :key="review.id" class="location-review-item">
          <header>
            <b>{{ review.author_nickname }}</b>
            <span>{{ '★'.repeat(review.rating) }}</span>
            <time :datetime="review.created_at">{{ formatDate(review.created_at) }}</time>
          </header>
          <p>{{ review.content }}</p>
          <small v-if="review.is_synthetic">합성 샘플 리뷰</small>
        </article>
      </div>
      <div v-else class="location-review-state">아직 등록된 리뷰가 없어요.</div>
    </template>
  </section>
</template>
