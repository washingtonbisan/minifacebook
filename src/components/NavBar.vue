<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()
const showMenu = ref(false)
const searchQuery = ref('')

// Initials fallback when user has no avatar photo
const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

// Supabase profile uses avatar_url
const avatarUrl = computed(() => auth.currentUser?.avatar_url || null)

function logout() {
  showMenu.value = false
  auth.logout()
  router.push({ name: 'Login' })
}
</script>

<template>
  <nav class="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm h-14 flex items-center px-4 gap-2">

    <!-- Logo -->
    <RouterLink to="/" class="flex-shrink-0 select-none">
      <div class="w-10 h-10 rounded-full bg-[#1877f2] flex items-center justify-center">
        <span class="text-white text-2xl font-extrabold leading-none" style="font-family: Georgia, serif;">f</span>
      </div>
    </RouterLink>

    <!-- Search -->
    <div class="flex-shrink-0">
      <div class="flex items-center bg-[#f0f2f5] rounded-full px-3 py-2 gap-2 w-52">
        <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M12.9 14.32a8 8 0 111.41-1.41l4.38 4.38-1.41 1.41-4.38-4.38zm-4.9.68a6 6 0 100-12 6 6 0 000 12z" clip-rule="evenodd"/>
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search MiniFacebook"
          class="bg-transparent text-sm outline-none w-full placeholder-gray-500"
        />
      </div>
    </div>

    <!-- Center nav links -->
    <div class="flex-1 flex justify-center gap-1">
      <RouterLink
        to="/"
        class="flex items-center justify-center w-28 h-12 rounded-xl text-gray-400 hover:bg-[#f0f2f5] transition border-b-[3px] border-transparent"
        exact-active-class="!text-[#1877f2] border-[#1877f2]"
        title="Home"
      >
        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
        </svg>
      </RouterLink>

      <RouterLink
        to="/friends"
        class="flex items-center justify-center w-28 h-12 rounded-xl text-gray-400 hover:bg-[#f0f2f5] transition border-b-[3px] border-transparent"
        active-class="!text-[#1877f2] border-[#1877f2]"
        title="Friends"
      >
        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
        </svg>
      </RouterLink>
    </div>

    <!-- Right actions -->
    <div class="flex items-center gap-2 flex-shrink-0">
      <!-- Notifications bell -->
      <button class="w-10 h-10 rounded-full bg-[#f0f2f5] hover:bg-gray-200 flex items-center justify-center relative transition">
        <svg class="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
        </svg>
        <span class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
      </button>

      <!-- Messenger -->
      <button class="w-10 h-10 rounded-full bg-[#f0f2f5] hover:bg-gray-200 flex items-center justify-center transition">
        <svg class="w-5 h-5 text-gray-800" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.13.26.34.26.55l.05 1.63a.83.83 0 001.17.73l1.86-.82c.15-.06.31-.08.47-.04.7.19 1.42.29 2.05.29 5.64 0 10-4.13 10-9.7S17.64 2 12 2z"/>
        </svg>
      </button>

      <!-- Profile dropdown -->
      <div class="relative">
        <button
          @click="showMenu = !showMenu"
          class="w-10 h-10 rounded-full overflow-hidden ring-2 ring-transparent hover:ring-[#1877f2] transition flex-shrink-0"
        >
          <img
            v-if="avatarUrl"
            :src="avatarUrl"
            :alt="auth.currentUser.name"
            class="w-full h-full object-cover"
          />
          <div
            v-else
            class="w-full h-full bg-[#1877f2] flex items-center justify-center text-white font-bold text-sm"
          >
            {{ initials }}
          </div>
        </button>

        <!-- Dropdown panel -->
        <Transition name="fade-down">
          <div
            v-if="showMenu"
            class="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 z-50"
          >
            <!-- User profile link -->
            <RouterLink
              :to="`/profile/${auth.currentUser?.id}`"
              @click="showMenu = false"
              class="flex items-center gap-3 p-3 rounded-xl hover:bg-[#f0f2f5] transition"
            >
              <div class="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center">
                <img
                  v-if="avatarUrl"
                  :src="avatarUrl"
                  class="w-full h-full object-cover"
                />
                <span v-else class="text-white font-bold text-xl">{{ initials }}</span>
              </div>
              <div>
                <p class="font-bold text-base">{{ auth.currentUser?.name }}</p>
                <p class="text-[#1877f2] text-sm font-medium">See your profile</p>
              </div>
            </RouterLink>

            <hr class="my-2 border-gray-200" />

            <!-- Logout -->
            <button
              @click="logout"
              class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[#f0f2f5] transition text-left"
            >
              <div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                <svg class="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
                </svg>
              </div>
              <span class="font-semibold text-gray-800">Log Out</span>
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </nav>

  <!-- Backdrop -->
  <Teleport to="body">
    <div v-if="showMenu" @click="showMenu = false" class="fixed inset-0 z-40"></div>
  </Teleport>
</template>

<style scoped>
.fade-down-enter-active,
.fade-down-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.fade-down-enter-from,
.fade-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
