<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useFriendsStore } from '@/stores/friends'

const friendsStore = useFriendsStore()
const router = useRouter()

onMounted(() => {
  friendsStore.fetchAll()
})

function initials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
}

function goToProfile(id) {
  router.push({ name: 'Profile', params: { id } })
}
</script>

<template>
  <aside class="w-72 flex-shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto px-2 py-3 hidden lg:block">

    <!-- Contacts heading -->
    <div class="flex items-center justify-between px-2 mb-2">
      <h3 class="text-gray-500 font-semibold text-base">Contacts</h3>
    </div>

    <!-- Real friends list -->
    <div v-if="friendsStore.friends.length" class="space-y-1">
      <div
        v-for="f in friendsStore.friends"
        :key="f.id"
        @click="goToProfile(f.id)"
        class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-gray-200 cursor-pointer transition"
      >
        <div class="w-9 h-9 rounded-full overflow-hidden bg-[#1877f2] flex items-center justify-center flex-shrink-0">
          <img v-if="f.avatar_url" :src="f.avatar_url" class="w-full h-full object-cover" />
          <span v-else class="text-white font-bold text-xs">{{ initials(f.name) }}</span>
        </div>
        <p class="font-medium text-sm text-gray-800 truncate">{{ f.name }}</p>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else class="px-2 py-6 text-center text-gray-400">
      <div class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
        <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
        </svg>
      </div>
      <p class="text-sm font-medium">No contacts yet</p>
      <p class="text-xs mt-1">Add friends to see them here</p>
    </div>

    <!-- Footer -->
    <div class="px-2 mt-4">
      <p class="text-xs text-gray-400 leading-relaxed">
        Privacy · Terms · MiniFacebook © {{ new Date().getFullYear() }}
      </p>
    </div>
  </aside>
</template>