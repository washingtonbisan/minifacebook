<script setup>
import NavBar from '@/components/NavBar.vue'
// Friends/suggestions will be populated once the friendship system
// is connected to Supabase. For now — clean empty state.
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5]">
    <NavBar />

    <div class="pt-14 max-w-[940px] mx-auto px-4 py-6">

      <h1 class="text-2xl font-bold mb-6">Friends</h1>

      <!-- Friend Requests — empty state -->
      <section class="mb-8">
        <h2 class="text-xl font-bold mb-4">Friend Requests</h2>
        <div class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
          <div class="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <svg class="w-8 h-8 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
              <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
          <p class="font-semibold">No friend requests</p>
          <p class="text-sm mt-1">When someone adds you, you'll see it here.</p>
        </div>
      </section>

      <!-- People You May Know — empty state -->
      <section>
        <h2 class="text-xl font-bold mb-4">People You May Know</h2>
        <div class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
          <div class="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <svg class="w-8 h-8 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
            </svg>
          </div>
          <p class="font-semibold">No suggestions yet</p>
          <p class="text-sm mt-1">Invite people to MiniFacebook to connect.</p>
        </div>
      </section>

    </div>
  </div>
</template>
