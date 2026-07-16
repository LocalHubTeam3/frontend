<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'

const categories = ['관광지', '레포츠', '문화시설', '쇼핑', '숙박', '축제']
const route = useRoute(), router = useRouter()
const detail = ref(null), reviews = ref([]), loading = ref(true), error = ref('')
const formOpen = ref(false), formError = ref(''), passwordOpen = ref(false), passwordAction = ref(''), password = ref('')
const form = ref({ title: '', content: '', password: '', category: '관광지' })
const reviewError = ref(''), reviewEditingId = ref(null), reviewDeleteTarget = ref(null), reviewDeletePassword = ref('')
const reviewEditTarget = ref(null), reviewEditPassword = ref('')
const reviewForm = ref({ author: '', content: '', password: '' })

async function load() {
  loading.value = true; error.value = ''
  try {
    const postId = Number(route.params.id)
    const [post, postReviews] = await Promise.all([api(`/posts/${postId}`), api(`/posts/${postId}/reviews`)])
    detail.value = post; reviews.value = postReviews
  } catch (e) { error.value = e.message }
  loading.value = false
}
function goBack() { router.back() }
function requestEdit() { passwordAction.value = 'edit'; password.value = ''; formError.value = ''; passwordOpen.value = true }
function requestDelete() { passwordAction.value = 'delete'; password.value = ''; formError.value = ''; passwordOpen.value = true }
async function confirmPassword() {
  if (passwordAction.value === 'edit') {
    form.value = { title: detail.value.title, content: detail.value.content, category: detail.value.category, password: password.value }
    passwordOpen.value = false; formOpen.value = true
    return
  }
  try {
    await api(`/posts/${detail.value.id}`, { method: 'DELETE', body: JSON.stringify({ password: password.value }) })
    await router.push('/community')
  } catch (e) { formError.value = e.message }
}
async function submitPost() {
  formError.value = ''
  try {
    detail.value = await api(`/posts/${detail.value.id}`, { method: 'PUT', body: JSON.stringify(form.value) })
    formOpen.value = false
  } catch (e) { formError.value = e.message }
}
function resetReviewForm() { reviewEditingId.value = null; reviewError.value = ''; reviewForm.value = { author: '', content: '', password: '' } }
function editReview(review) { reviewEditTarget.value = review; reviewEditPassword.value = ''; reviewError.value = '' }
async function confirmReviewEdit() {
  try {
    await api(`/reviews/${reviewEditTarget.value.id}/verify`, { method: 'POST', body: JSON.stringify({ password: reviewEditPassword.value }) })
    const review = reviewEditTarget.value
    reviewEditingId.value = review.id
    reviewForm.value = { author: review.author, content: review.content, password: reviewEditPassword.value }
    reviewEditTarget.value = null; reviewError.value = ''
  } catch (e) { reviewError.value = e.message }
}
async function submitReview() {
  reviewError.value = ''
  try {
    if (reviewEditingId.value) await api(`/reviews/${reviewEditingId.value}`, { method: 'PUT', body: JSON.stringify(reviewForm.value) })
    else await api(`/posts/${detail.value.id}/reviews`, { method: 'POST', body: JSON.stringify(reviewForm.value) })
    reviews.value = await api(`/posts/${detail.value.id}/reviews`); resetReviewForm()
  } catch (e) { reviewError.value = e.message }
}
function requestReviewDelete(review) { reviewDeleteTarget.value = review; reviewDeletePassword.value = ''; reviewError.value = '' }
async function deleteReview() {
  try {
    await api(`/reviews/${reviewDeleteTarget.value.id}`, { method: 'DELETE', body: JSON.stringify({ password: reviewDeletePassword.value }) })
    reviews.value = reviews.value.filter(review => review.id !== reviewDeleteTarget.value.id); reviewDeleteTarget.value = null
    if (reviewEditingId.value && !reviews.value.some(review => review.id === reviewEditingId.value)) resetReviewForm()
  } catch (e) { reviewError.value = e.message }
}
function shortDate(value) { return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value)) }
onMounted(load)
</script>

<template>
  <section class="community-detail-page">
    <div class="section-shell">
      <nav class="post-page-nav"><button @click="goBack">← 뒤로가기</button><RouterLink to="/community">목록보기</RouterLink></nav>
      <div v-if="loading" class="loading-box">이야기를 불러오는 중...</div>
      <div v-else-if="error" class="empty-box"><h3>게시글을 불러오지 못했습니다.</h3><p>{{ error }}</p><RouterLink class="button primary" to="/community">목록으로 돌아가기</RouterLink></div>
      <article v-else-if="detail" class="post-page">
        <span class="post-category">{{ detail.category }}</span><h1>{{ detail.title }}</h1>
        <div class="post-byline"><span>익명 여행자</span><span>{{ shortDate(detail.created_at) }}</span><span>조회 {{ detail.views }}</span></div>
        <div class="post-content">{{ detail.content }}</div>
        <div class="detail-actions"><button @click="requestEdit">수정</button><button @click="requestDelete">삭제</button></div>
        <section class="review-section">
          <h3>댓글 <b>{{ reviews.length }}</b></h3>
          <form class="review-form" @submit.prevent="submitReview">
            <div><input v-model="reviewForm.author" maxlength="40" required placeholder="닉네임" /><input v-model="reviewForm.password" type="password" minlength="2" required placeholder="개인 비밀번호" /></div>
            <textarea v-model="reviewForm.content" maxlength="2000" required placeholder="이 글에 대한 댓글을 남겨주세요."></textarea>
            <p v-if="reviewError" class="form-error">{{ reviewError }}</p>
            <div class="review-form-actions"><button v-if="reviewEditingId" type="button" @click="resetReviewForm">취소</button><button class="button primary">{{ reviewEditingId ? '댓글 수정' : '댓글 등록' }}</button></div>
          </form>
          <div v-if="reviews.length" class="review-list"><article v-for="review in reviews" :key="review.id"><header><b>{{ review.author }}</b><small>{{ shortDate(review.updated_at) }}</small></header><p>{{ review.content }}</p><footer><button @click="editReview(review)">수정</button><button @click="requestReviewDelete(review)">삭제</button></footer></article></div>
          <p v-else class="review-empty">첫 번째 댓글을 남겨보세요.</p>
        </section>
      </article>
    </div>
  </section>

  <div v-if="formOpen" class="modal-backdrop" @click.self="formOpen = false"><form class="form-modal post-form" @submit.prevent="submitPost"><button type="button" class="modal-close" @click="formOpen = false">×</button><p class="eyebrow dark">EDIT STORY</p><h2>이야기 수정</h2><label>카테고리<select v-model="form.category"><option v-for="category in categories" :key="category">{{ category }}</option></select></label><label>제목<input v-model="form.title" minlength="2" maxlength="160" required /></label><label>내용<textarea v-model="form.content" minlength="2" required></textarea></label><p v-if="formError" class="form-error">{{ formError }}</p><button class="button primary">수정 완료</button></form></div>
  <div v-if="passwordOpen" class="modal-backdrop" @click.self="passwordOpen = false"><form class="password-modal" @submit.prevent="confirmPassword"><button type="button" class="modal-close" @click="passwordOpen = false">×</button><span>⌁</span><h2>비밀번호 확인</h2><p>글을 작성할 때 설정한 비밀번호를 입력해 주세요.</p><input v-model="password" type="password" required autofocus placeholder="비밀번호" /><p v-if="formError" class="form-error">{{ formError }}</p><button class="button primary">{{ passwordAction === 'edit' ? '확인하고 수정' : '확인하고 삭제' }}</button></form></div>
  <div v-if="reviewEditTarget" class="modal-backdrop" @click.self="reviewEditTarget = null"><form class="password-modal" @submit.prevent="confirmReviewEdit"><button type="button" class="modal-close" @click="reviewEditTarget = null">×</button><span>⌁</span><h2>댓글 수정</h2><p>댓글을 작성할 때 설정한 개인 비밀번호를 입력해 주세요.</p><input v-model="reviewEditPassword" type="password" required autofocus placeholder="개인 비밀번호" /><p v-if="reviewError" class="form-error">{{ reviewError }}</p><button class="button primary">확인하고 수정</button></form></div>
  <div v-if="reviewDeleteTarget" class="modal-backdrop" @click.self="reviewDeleteTarget = null"><form class="password-modal" @submit.prevent="deleteReview"><button type="button" class="modal-close" @click="reviewDeleteTarget = null">×</button><span>⌁</span><h2>댓글 삭제</h2><p>댓글을 작성할 때 설정한 개인 비밀번호를 입력해 주세요.</p><input v-model="reviewDeletePassword" type="password" required autofocus placeholder="개인 비밀번호" /><p v-if="reviewError" class="form-error">{{ reviewError }}</p><button class="button primary">삭제</button></form></div>
</template>
