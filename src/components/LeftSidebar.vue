<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const avatarUrl = computed(() => auth.currentUser?.avatar_url || null)
const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

const shortcuts = [
  { label: 'Friends', icon: '👥', to: '/friends' },
  { label: 'Groups', icon: '👪', to: '#' },
  { label: 'Marketplace', icon: '🛍️', to: '#' },
  { label: 'Watch', icon: '📺', to: '#' },
  { label: 'Memories', icon: '🕐', to: '#' },
  { label: 'Saved', icon: '🔖', to: '#' },
  { label: 'Events', icon: '📅', to: '#' },
]
</script>

<template>
  <aside class="w-72 flex-shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto px-2 py-3 hidden xl:block">

    <!-- Profile shortcut -->
    <RouterLink
      :to="`/profile/${auth.currentUser?.id}`"
      class="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-gray-200 transition mb-1"
    >
      <div class="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center">
        <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
        <span v-else class="text-white font-bold text-xs">{{ initials }}</span>
      </div>
      <span class="font-semibold text-sm">{{ auth.currentUser?.name }}</span>
    </RouterLink>

    <!-- Nav shortcuts -->
    <nav>
      <component
        v-for="item in shortcuts"
        :key="item.label"
        :is="item.to === '#' ? 'button' : RouterLink"
        :to="item.to !== '#' ? item.to : undefined"
        class="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-gray-200 transition w-full text-left"
      >
        <span class="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-lg flex-shrink-0">
          {{ item.icon }}
        </span>
        <span class="font-semibold text-[15px] text-gray-800">{{ item.label }}</span>
      </component>
    </nav>

    <div class="px-2 mt-4">
      <p class="text-xs text-gray-400 leading-relaxed">
        Privacy · Terms · Advertising · Cookies · MiniFacebook © {{ new Date().getFullYear() }}
      </p>
    </div>
  </aside>
</template>
