<script setup>
defineProps({ result: { type: Object, default: null }, loading: Boolean, error: String })
const emit = defineEmits(['close', 'apply'])
</script>

<template>
  <aside class="route-ai-panel" aria-label="AI 코스 분석">
    <header><div><span>✦</span><div><small>AI ROUTE REVIEW</small><strong>동선 분석</strong></div></div><button type="button" aria-label="AI 분석 닫기" @click="emit('close')">×</button></header>
    <p v-if="loading" class="route-ai-loading">선택한 동선을 분석하고 있습니다.</p>
    <p v-else-if="error" class="route-ai-error">{{ error }}</p>
    <template v-else-if="result">
      <div class="route-ai-comparison"><span><small>현재 순서</small><strong>{{ result.current_route.total_distance_km }}km</strong></span><i>→</i><span><small>추천 순서</small><strong>{{ result.recommended_route.total_distance_km }}km</strong></span><b>-{{ result.distance_saved_km }}km</b></div>
      <p class="route-ai-copy">{{ result.feedback }}</p>
      <small class="route-ai-source">{{ result.feedback_source === 'llm' ? 'AI 생성 피드백' : '로컬 분석 피드백' }}</small>
      <div class="route-ai-legs"><span v-for="leg in result.current_route.legs" :key="`${leg.from_id}-${leg.to_id}`">{{ leg.from_title }} → {{ leg.to_title }} <b>{{ leg.distance_km }}km</b></span></div>
      <div class="route-ai-order"><small>추천 방문 순서</small><ol><li v-for="place in result.recommended_route.location_ids" :key="place">{{ result.references.find((item) => item.id === place)?.title }}</li></ol></div>
      <button class="route-ai-apply" type="button" @click="emit('apply')">추천 순서 적용</button>
      <small class="route-ai-notice">거리는 좌표 사이의 직선거리이며 실제 도로 거리·이동시간과 다릅니다.</small>
    </template>
  </aside>
</template>
