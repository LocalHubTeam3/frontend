import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './assets/main.css'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import PlannerView from './views/PlannerView.vue'
import TripsView from './views/TripsView.vue'
import LocationsView from './views/LocationsView.vue'
import CommunityView from './views/CommunityView.vue'
import CommunityPostView from './views/CommunityPostView.vue'
import CommunityWriteView from './views/CommunityWriteView.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', component: HomeView },
    { path: '/planner', component: PlannerView },
    { path: '/trips', component: TripsView },
    { path: '/locations', component: LocationsView },
    { path: '/community', component: CommunityView },
    { path: '/community/write', component: CommunityWriteView },
    { path: '/community/:id', component: CommunityPostView },
  ],
})

createApp(App).use(router).mount('#app')
