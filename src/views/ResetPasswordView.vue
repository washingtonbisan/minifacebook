<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const password = ref('')
const confirm = ref('')
const loading = ref(false)
const error = ref('')
const done = ref(false)

async function handleReset() {
  error.value = ''
  if (!password.value || !confirm.value) {
    error.value = 'Please fill in both fields.'
    return
  }
  if (password.value.length < 6) {
    error.value = 'Password must be at least 6 characters.'
    return
  }
  if (password.value !== confirm.value) {
    error.value = 'Passwords do not match.'
    return
  }
  loading.value = true
  try {
    await auth.updatePassword(password.value)
    done.value = true
    setTimeout(() => router.push({ name: 'Feed' }), 2000)
  } catch (e) {
    error.value = e.message || 'Failed to reset password. The link may have expired.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5] flex items-center justify-center px-4">
    <div class="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">

      <div v-if="done" class="text-center">
        <div class="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg class="w-7 h-7 text-green-500" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h2 class="text-xl font-bold mb-2">Password updated!</h2>
        <p class="text-gray-500 text-sm">Redirecting you to the app…</p>
      </div>

      <div v-else>
        <h2 class="text-2xl font-bold mb-1">Set new password</h2>
        <p class="text-gray-500 text-sm mb-5">Choose a strong password for your account.</p>

        <div class="flex flex-col gap-3">
          <input
            v-model="password"
            type="password"
            placeholder="New password (min. 6 characters)"
            class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
          />
          <input
            v-model="confirm"
            type="password"
            placeholder="Confirm new password"
            @keydown.enter="handleReset"
            class="border border-[#ced0d4] rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition w-full"
          />

          <p v-if="error" class="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-center">
            {{ error }}
          </p>

          <button
            @click="handleReset"
            :disabled="loading"
            class="bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-3 rounded-xl transition disabled:opacity-60 w-full flex items-center justify-center gap-2"
          >
            <span v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            {{ loading ? 'Updating…' : 'Update password' }}
          </button>
        </div>
      </div>

    </div>
  </div>
</template>
