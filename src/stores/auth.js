import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, uploadFile } from '@/lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)       // public.profiles row
  const session = ref(null)    // Supabase session
  const loading = ref(true)

  const isLoggedIn = computed(() => !!session.value)
  const currentUser = computed(() => user.value)

  // ── Helpers ────────────────────────────────────────────────

  async function fetchProfile(authUserId) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUserId)
        .single()
      if (error) {
        console.warn('fetchProfile:', error.message)
        return null
      }
      return data
    } catch {
      return null
    }
  }

  // ── Bootstrap — always resolves, never blocks mount ────────
  async function init() {
    try {
      const { data: { session: existing } } = await supabase.auth.getSession()
      if (existing) {
        session.value = existing
        user.value = await fetchProfile(existing.user.id)
      }
    } catch (e) {
      console.warn('Auth init network error:', e.message)
    } finally {
      loading.value = false
    }

    // Stay in sync with token refresh, multi-tab logout, etc.
    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      session.value = newSession
      if (newSession) {
        user.value = await fetchProfile(newSession.user.id)
      } else {
        user.value = null
      }
    })
  }

  // ── LOGIN ──────────────────────────────────────────────────
  async function login({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      // Make Supabase error messages friendlier
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Incorrect email or password.')
      }
      if (error.message.includes('Email not confirmed')) {
        throw new Error('Please confirm your email before logging in. Check your inbox.')
      }
      throw new Error(error.message)
    }
    session.value = data.session
    user.value = await fetchProfile(data.user.id)
  }

  // ── REGISTER ───────────────────────────────────────────────
  async function register({ firstName, lastName, email, password }) {
    const name = `${firstName} ${lastName}`.trim()

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    })

    if (error) {
      if (error.message.includes('already registered') || error.message.includes('User already registered')) {
        throw new Error('An account with this email already exists. Try logging in instead.')
      }
      throw new Error(error.message)
    }

    // Two possible outcomes:
    // 1. Email confirmation OFF → data.session exists → auto log in
    // 2. Email confirmation ON  → data.session is null → show "check email"
    if (data.session) {
      session.value = data.session
      user.value = await fetchProfile(data.user.id)
      return { confirmed: true }
    }

    return { confirmed: false, email }
  }

  // ── LOGOUT ─────────────────────────────────────────────────
  async function logout() {
    try {
      await supabase.auth.signOut()
    } finally {
      session.value = null
      user.value = null
    }
  }

  // ── FORGOT PASSWORD ────────────────────────────────────────
  // Sends a password reset email with a link back to /reset-password
  async function sendPasswordReset(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw new Error(error.message)
  }

  // ── RESET PASSWORD (after clicking email link) ─────────────
  async function updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
  }

  // ── UPDATE PROFILE ─────────────────────────────────────────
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
    if (error) throw new Error(error.message)
    user.value = data
  }

  // ── UPLOAD AVATAR ──────────────────────────────────────────
  async function uploadAvatar(file) {
    if (!user.value?.id) return
    const ext = file.name.split('.').pop().toLowerCase()
    const path = `${user.value.id}/avatar.${ext}`
    const url = await uploadFile('avatars', file, path)
    await updateProfile({ avatar_url: url })
    return url
  }

  // ── UPLOAD COVER ───────────────────────────────────────────
  async function uploadCover(file) {
    if (!user.value?.id) return
    const ext = file.name.split('.').pop().toLowerCase()
    const path = `${user.value.id}/cover.${ext}`
    const url = await uploadFile('avatars', file, path)
    await updateProfile({ cover_url: url })
    return url
  }

  return {
    user, session, loading,
    isLoggedIn, currentUser,
    init, login, register, logout,
    sendPasswordReset, updatePassword,
    updateProfile, uploadAvatar, uploadCover,
  }
})
