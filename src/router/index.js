import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const LoginView       = () => import('@/views/LoginView.vue')
const FeedView        = () => import('@/views/FeedView.vue')
const ProfileView     = () => import('@/views/ProfileView.vue')
const FriendsView     = () => import('@/views/FriendsView.vue')
const ResetPasswordView = () => import('@/views/ResetPasswordView.vue')

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { guestOnly: true },
  },
  {
    // Supabase redirects here after clicking the password reset email link
    path: '/reset-password',
    name: 'ResetPassword',
    component: ResetPasswordView,
  },
  {
    path: '/',
    name: 'Feed',
    component: FeedView,
    meta: { requiresAuth: true },
  },
  {
    path: '/profile/:id',
    name: 'Profile',
    component: ProfileView,
    meta: { requiresAuth: true },
  },
  {
    path: '/friends',
    name: 'Friends',
    component: FriendsView,
    meta: { requiresAuth: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { name: 'Login' }
  if (to.meta.guestOnly  && auth.isLoggedIn)  return { name: 'Feed' }
})

export default router
