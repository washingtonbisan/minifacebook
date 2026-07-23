<script setup>
import { onMounted, onUnmounted, computed, ref } from 'vue'
import NavBar from '@/components/NavBar.vue'
import LeftSidebar from '@/components/LeftSidebar.vue'
import RightSidebar from '@/components/RightSidebar.vue'
import CreatePost from '@/components/CreatePost.vue'
import PostCard from '@/components/PostCard.vue'
import { usePostsStore } from '@/stores/posts'
import { useAuthStore } from '@/stores/auth'

const postsStore = usePostsStore()
const auth = useAuthStore()

const avatarUrl = computed(() => auth.currentUser?.avatar_url || null)
const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

onMounted(async () => {
  await postsStore.fetchPosts()
  postsStore.subscribeToFeed()
})

onUnmounted(() => {
  postsStore.unsubscribeFromFeed()
})

// Story modal
const showStoryModal = ref(false)
const storyText = ref('')
const storyImagePreview = ref(null)
const storyImageFile = ref(null)
const storyInputRef = ref(null)

function openStoryModal() { showStoryModal.value = true }
function closeStoryModal() {
  showStoryModal.value = false
  storyText.value = ''
  storyImagePreview.value = null
  storyImageFile.value = null
}

function handleStoryFileInput(e) {
  const file = e.target.files?.[0]
  if (!file) return
  storyImagePreview.value = URL.createObjectURL(file)
  storyImageFile.value = file
  e.target.value = ''
}

function shareStory() {
  // Stories will be persisted to Supabase once a stories table is added.
  // For now, close and notify.
  closeStoryModal()
  alert('Story feature coming soon — add a stories table to Supabase to enable it!')
}
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5]">
    <NavBar />

    <div class="flex justify-center gap-4 pt-14 max-w-[1400px] mx-auto">
      <LeftSidebar />

      <!-- Feed -->
      <main class="w-full max-w-[600px] py-4 min-w-0">

        <!-- Stories row -->
        <div class="flex gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar">
          <!-- "Create Story" card -->
          <div
            @click="openStoryModal"
            class="flex-shrink-0 w-28 h-48 rounded-2xl overflow-hidden relative cursor-pointer group shadow-sm bg-white"
          >
            <div class="w-full h-28 bg-gray-100 flex items-center justify-center overflow-hidden">
              <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              <div v-else class="w-full h-full bg-[#1877f2] flex items-center justify-center">
                <span class="text-white font-extrabold text-3xl">{{ initials }}</span>
              </div>
            </div>
            <div class="absolute bottom-0 left-0 right-0 pb-3 flex flex-col items-center">
              <div class="w-9 h-9 rounded-full bg-[#1877f2] border-4 border-white flex items-center justify-center -mt-5 shadow">
                <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
                </svg>
              </div>
              <p class="text-gray-800 text-xs font-bold mt-2">Create Story</p>
            </div>
          </div>
        </div>

        <!-- Story creation modal -->
        <Teleport to="body">
          <Transition name="modal-fade">
            <div v-if="showStoryModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div @click="closeStoryModal" class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
              <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden">
                <!-- Header -->
                <div class="flex items-center justify-between px-5 py-4 border-b border-gray-200">
                  <div class="w-8"></div>
                  <h2 class="text-xl font-bold">Create Story</h2>
                  <button @click="closeStoryModal" class="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                  </button>
                </div>

                <!-- Body -->
                <div class="p-5 flex flex-col gap-4">
                  <!-- Image picker -->
                  <div
                    v-if="!storyImagePreview"
                    @click="storyInputRef?.click()"
                    class="h-48 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 transition"
                  >
                    <svg class="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                    </svg>
                    <p class="font-semibold text-gray-600">Add a photo</p>
                    <p class="text-sm text-gray-400">Click to choose from your device</p>
                  </div>
                  <div v-else class="relative rounded-2xl overflow-hidden h-48">
                    <img :src="storyImagePreview" class="w-full h-full object-cover" />
                    <button @click="storyImagePreview = null; storyImageFile = null" class="absolute top-2 right-2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition">
                      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                  </div>

                  <input ref="storyInputRef" type="file" accept="image/*" class="hidden" @change="handleStoryFileInput" />

                  <!-- Text input -->
                  <textarea
                    v-model="storyText"
                    placeholder="Add text to your story..."
                    class="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 resize-none transition"
                    rows="3"
                  ></textarea>

                  <button
                    @click="shareStory"
                    :disabled="!storyText.trim() && !storyImageFile"
                    class="w-full bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-3 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Share to Story
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </Teleport>

        <!-- Create post -->
        <CreatePost />

        <!-- Loading skeleton -->
        <div v-if="postsStore.loading" class="space-y-4">
          <div v-for="i in 3" :key="i" class="bg-white rounded-2xl shadow-sm p-4 animate-pulse">
            <div class="flex gap-3 mb-4">
              <div class="w-11 h-11 rounded-full bg-gray-200 flex-shrink-0"></div>
              <div class="flex-1 space-y-2">
                <div class="h-4 bg-gray-200 rounded w-36"></div>
                <div class="h-3 bg-gray-200 rounded w-24"></div>
              </div>
            </div>
            <div class="space-y-2">
              <div class="h-4 bg-gray-200 rounded w-full"></div>
              <div class="h-4 bg-gray-200 rounded w-4/5"></div>
            </div>
            <div class="h-48 bg-gray-200 rounded-xl mt-3"></div>
          </div>
        </div>

        <!-- Error state -->
        <div v-else-if="postsStore.error" class="bg-white rounded-2xl shadow-sm p-8 text-center">
          <p class="text-red-500 font-bold mb-1">Could not load posts</p>
          <p class="text-gray-500 text-sm mb-4">{{ postsStore.error }}</p>
          <button
            @click="postsStore.fetchPosts()"
            class="bg-[#1877f2] text-white font-bold px-5 py-2.5 rounded-xl hover:bg-[#166fe5] transition"
          >
            Try again
          </button>
        </div>

        <!-- Posts feed -->
        <template v-else>
          <TransitionGroup name="post-list" tag="div">
            <PostCard
              v-for="post in postsStore.sortedPosts"
              :key="post.id"
              :post="post"
            />
          </TransitionGroup>

          <!-- Empty state -->
          <div v-if="postsStore.sortedPosts.length === 0" class="bg-white rounded-2xl shadow-sm p-12 text-center">
            <div class="w-20 h-20 bg-[#f0f2f5] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg class="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
              </svg>
            </div>
            <p class="text-xl font-bold text-gray-700">No posts yet</p>
            <p class="text-gray-500 mt-1">Be the first one to share something!</p>
          </div>
        </template>
      </main>

      <RightSidebar />
    </div>
  </div>
</template>

<style scoped>
.post-list-enter-active { transition: all 0.3s ease; }
.post-list-enter-from { opacity: 0; transform: translateY(-16px); }

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
