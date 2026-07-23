import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, uploadFile } from '@/lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const loading = ref(true)

  const isLoggedIn = computed(() => !!session.value)
  const currentUser = computed(() => user.value)

  async function fetchProfile(authUserId) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUserId)
        .single()
      if (error) { console.error('fetchProfile:', error.message); return null }
      return data
    } catch {
      return null
    }
  }

  // ── Bootstrap ──────────────────────────────────────────────
  // Uses getSession() which reads from localStorage synchronously-ish,
  // so it ALWAYS resolves even when Supabase is unreachable.
  // onAuthStateChange then keeps the session fresh after that.
  async function init() {
    try {
      const { data: { session: existing } } = await supabase.auth.getSession()
      if (existing) {
        session.value = existing
        user.value = await fetchProfile(existing.user.id)
      }
    } catch (e) {
      // Network down — still mount the app, just not logged in
      console.warn('Supabase unreachable on init:', e.message)
    } finally {
      loading.value = false
    }

    // Keep session live (token refresh, multi-tab logout, etc.)
    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      session.value = newSession
      if (newSession) {
        user.value = await fetchProfile(newSession.user.id)
      } else {
        user.value = null
      }
    })
  }

  async function login({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    session.value = data.session
    user.value = await fetchProfile(data.user.id)
  }

  async function register({ firstName, lastName, email, password, birthday, gender }) {
    const name = `${firstName} ${lastName}`.trim()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, birthday: birthday || null, gender: gender || null } },
    })
    if (error) throw error
    if (data.session) {
      session.value = data.session
      user.value = await fetchProfile(data.user.id)
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    session.value = null
    user.value = null
  }

  async function updateProfile(updates) {
    if (!user.value?.id) return
    const allowed = ['name', 'bio', 'location', 'website', 'avatar_url', 'cover_url']
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([k]) => allowed.includes(k))
    )
    const { data, error } = await supabase
      .from('profiles')
      .update(filtered)
      .eq('id', user.value.id)
      .select()
      .single()
    if (error) throw error
    user.value = data
  }

  async function uploadAvatar(file) {
    if (!user.value?.id) return
    const ext = file.name.split('.').pop()
    const path = `${user.value.id}/avatar.${ext}`
    const url = await uploadFile('avatars', file, path)
    await updateProfile({ avatar_url: url })
    return url
  }

  async function uploadCover(file) {
    if (!user.value?.id) return
    const ext = file.name.split('.').pop()
    const path = `${user.value.id}/cover.${ext}`
    const url = await uploadFile('avatars', file, path)
    await updateProfile({ cover_url: url })
    return url
  }

  return {
    user, session, loading,
    isLoggedIn, currentUser,
    init, login, register, logout,
    updateProfile, uploadAvatar, uploadCover,
  }
})
