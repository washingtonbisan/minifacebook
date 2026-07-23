<script setup>
import { onMounted, onUnmounted, computed, ref } from 'vue'
import NavBar from '@/components/NavBar.vue'
import LeftSidebar from '@/components/LeftSidebar.vue'
import RightSidebar from '@/components/RightSidebar.vue'
import CreatePost from '@/components/CreatePost.vue'
import PostCard from '@/components/PostCard.vue'
import { usePostsStore } from '@/stores/posts'
import { useAuthStore } from '@/stores/auth'
import { supabase, uploadFile } from '@/lib/supabase'

const postsStore = usePostsStore()
const auth = useAuthStore()

const avatarUrl = computed(() => auth.currentUser?.avatar_url || null)
const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

// ── Stories ────────────────────────────────────────────────
const stories = ref([])

async function fetchStories() {
  const { data } = await supabase
    .from('stories')
    .select('*, profiles(name, avatar_url)')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(20)
  stories.value = data || []
}

onMounted(async () => {
  await Promise.all([postsStore.fetchPosts(), fetchStories()])
  postsStore.subscribeToFeed()
})

onUnmounted(() => {
  postsStore.unsubscribeFromFeed()
})

// ── Story modal ─────────────────────────────────────────────
const showStoryModal = ref(false)
const storyText = ref('')
const storyImagePreview = ref(null)
const storyImageFile = ref(null)
const storyInputRef = ref(null)
const storySaving = ref(false)
const storyError = ref('')

function openStoryModal() {
  showStoryModal.value = true
  storyError.value = ''
}

function closeStoryModal() {
  showStoryModal.value = false
  storyText.value = ''
  storyImagePreview.value = null
  storyImageFile.value = null
  storyError.value = ''
}

function handleStoryFileInput(e) {
  const file = e.target.files?.[0]
  if (!file) return
  storyImagePreview.value = URL.createObjectURL(file)
  storyImageFile.value = file
  e.target.value = ''
}

async function shareStory() {
  if (!storyText.value.trim() && !storyImageFile.value) return
  storySaving.value = true
  storyError.value = ''

  try {
    let image_url = null

    if (storyImageFile.value instanceof File) {
      const ext = storyImageFile.value.name.split('.').pop().toLowerCase()
      const path = `${auth.currentUser.id}/${Date.now()}.${ext}`
      image_url = await uploadFile('story-images', storyImageFile.value, path)
    }

    const { error } = await supabase.from('stories').insert({
      author_id: auth.currentUser.id,
      text: storyText.value.trim() || null,
      image_url,
    })

    if (error) throw error

    await fetchStories()
    closeStoryModal()
  } catch (e) {
    storyError.value = e.message || 'Failed to share story.'
  } finally {
    storySaving.value = false
  }
}

// Viewing a story
const viewingStory = ref(null)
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

          <!-- Create Story card -->
          <div
            @click="openStoryModal"
            class="flex-shrink-0 w-28 h-48 rounded-2xl overflow-hidden relative cursor-pointer group shadow-sm bg-white border border-gray-100"
          >
            <div class="w-full h-28 bg-gray-100 flex items-center justify-center overflow-hidden">
              <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              <div v-else class="w-full h-full bg-[#1877f2] flex items-center justify-center">
                <span class="text-white font-extrabold text-3xl select-none">{{ initials }}</span>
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

          <!-- Real stories from Supabase -->
          <div
            v-for="story in stories"
            :key="story.id"
            @click="viewingStory = story"
            class="flex-shrink-0 w-28 h-48 rounded-2xl overflow-hidden relative cursor-pointer group shadow-sm"
          >
            <!-- Background -->
            <img
              v-if="story.image_url"
              :src="story.image_url"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div
              v-else
              class="w-full h-full bg-gradient-to-br from-[#1877f2] to-purple-600 flex items-center justify-center p-3"
            >
              <p class="text-white text-sm font-bold text-center leading-snug">{{ story.text }}</p>
            </div>
            <div class="absolute inset-0 bg-gradient-to-b from-transparent to-black/40"></div>
            <!-- Author avatar -->
            <div class="absolute top-3 left-3 w-9 h-9 rounded-full border-3 border-[#1877f2] overflow-hidden bg-[#1877f2] flex items-center justify-center" style="border-width:3px">
              <img v-if="story.profiles?.avatar_url" :src="story.profiles.avatar_url" class="w-full h-full object-cover" />
              <span v-else class="text-white font-bold text-xs">
                {{ (story.profiles?.name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) }}
              </span>
            </div>
            <p class="absolute bottom-3 left-3 text-white text-xs font-bold drop-shadow">
              {{ story.profiles?.name?.split(' ')[0] }}
            </p>
          </div>
        </div>

        <!-- Story creation modal -->
        <Teleport to="body">
          <Transition name="modal-fade">
            <div v-if="showStoryModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div @click="closeStoryModal" class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
              <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10">
                <div class="flex items-center justify-between px-5 py-4 border-b border-gray-200">
                  <div class="w-8"></div>
                  <h2 class="text-xl font-bold">Create Story</h2>
                  <button @click="closeStoryModal" class="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                  </button>
                </div>
                <div class="p-5 flex flex-col gap-4">
                  <!-- Image picker -->
                  <div
                    v-if="!storyImagePreview"
                    @click="storyInputRef?.click()"
                    class="h-44 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 transition"
                  >
                    <svg class="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                    </svg>
                    <p class="font-bold text-gray-600">Add a photo (optional)</p>
                    <p class="text-sm text-gray-400">Click to choose from your device</p>
                  </div>
                  <div v-else class="relative rounded-2xl overflow-hidden h-44">
                    <img :src="storyImagePreview" class="w-full h-full object-cover" />
                    <button @click="storyImagePreview = null; storyImageFile = null" class="absolute top-2 right-2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition">
                      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                  </div>

                  <input ref="storyInputRef" type="file" accept="image/*" class="hidden" @change="handleStoryFileInput" />

                  <textarea
                    v-model="storyText"
                    placeholder="What's your story? (required if no photo)"
                    class="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 resize-none transition"
                    rows="3"
                  ></textarea>

                  <p v-if="storyError" class="text-red-500 text-sm bg-red-50 rounded-xl px-3 py-2 text-center">{{ storyError }}</p>

                  <button
                    @click="shareStory"
                    :disabled="(!storyText.trim() && !storyImageFile) || storySaving"
                    class="w-full bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-3 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <span v-if="storySaving" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    {{ storySaving ? 'Sharing…' : 'Share to Story' }}
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </Teleport>

        <!-- Story viewer modal -->
        <Teleport to="body">
          <Transition name="modal-fade">
            <div v-if="viewingStory" @click="viewingStory = null" class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
              <div class="relative max-w-sm w-full rounded-2xl overflow-hidden shadow-2xl" @click.stop>
                <img v-if="viewingStory.image_url" :src="viewingStory.image_url" class="w-full object-contain max-h-[80vh]" />
                <div v-else class="w-full h-96 bg-gradient-to-br from-[#1877f2] to-purple-600 flex items-center justify-center p-8">
                  <p class="text-white text-2xl font-bold text-center">{{ viewingStory.text }}</p>
                </div>
                <div v-if="viewingStory.image_url && viewingStory.text" class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                  <p class="text-white font-bold">{{ viewingStory.text }}</p>
                </div>
                <button @click="viewingStory = null" class="absolute top-3 right-3 w-9 h-9 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center">
                  <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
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
            <div class="space-y-2 mb-3">
              <div class="h-4 bg-gray-200 rounded w-full"></div>
              <div class="h-4 bg-gray-200 rounded w-4/5"></div>
            </div>
            <div class="h-48 bg-gray-200 rounded-xl"></div>
          </div>
        </div>

        <!-- Error state -->
        <div v-else-if="postsStore.error" class="bg-white rounded-2xl shadow-sm p-8 text-center">
          <p class="text-red-500 font-bold mb-1">Could not load posts</p>
          <p class="text-gray-500 text-sm mb-4">{{ postsStore.error }}</p>
          <button @click="postsStore.fetchPosts()" class="bg-[#1877f2] text-white font-bold px-5 py-2.5 rounded-xl hover:bg-[#166fe5] transition">
            Try again
          </button>
        </div>

        <!-- Posts -->
        <template v-else>
          <TransitionGroup name="post-list" tag="div">
            <PostCard v-for="post in postsStore.sortedPosts" :key="post.id" :post="post" />
          </TransitionGroup>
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
.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.2s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }
</style>
