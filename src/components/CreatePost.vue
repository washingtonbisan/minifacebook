<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { usePostsStore } from '@/stores/posts'
import ImageUpload from './ImageUpload.vue'

const auth = useAuthStore()
const postsStore = usePostsStore()

const showModal = ref(false)
const content = ref('')
const postImage = ref(null)    // preview URL (object URL) — shown in UI
const postImageFile = ref(null) // raw File — sent to Supabase Storage
const feeling = ref('')
const submitting = ref(false)
const postError = ref('')

const canPost = computed(() => content.value.trim().length > 0 || postImage.value)

const feelings = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '🎉', label: 'Celebrating' },
  { emoji: '😍', label: 'Loved' },
  { emoji: '🥳', label: 'Excited' },
  { emoji: '😔', label: 'Sad' },
  { emoji: '😤', label: 'Frustrated' },
  { emoji: '🙏', label: 'Grateful' },
  { emoji: '😎', label: 'Cool' },
]

// Initials for avatar fallback
const initials = computed(() => {
  const name = auth.currentUser?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})
const avatarUrl = computed(() => auth.currentUser?.avatar_url || null)

function openModal() { showModal.value = true }

function closeModal() {
  showModal.value = false
  content.value = ''
  postImage.value = null
  postImageFile.value = null
  feeling.value = ''
  postError.value = ''
}

function handleImageUploaded({ url, file }) {
  postImage.value = url
  postImageFile.value = file
}

function handleImageRemoved() {
  postImage.value = null
  postImageFile.value = null
}

async function submitPost() {
  if (!canPost.value) return
  submitting.value = true
  postError.value = ''
  try {
    await postsStore.createPost({
      content: content.value,
      imageFile: postImageFile.value,
      feeling: feeling.value || null,
    })
    closeModal()
  } catch (e) {
    postError.value = e.message || 'Failed to post. Please try again.'
  } finally {
    submitting.value = false
  }
}

// Dynamic textarea font size — bigger when less text
const textareaClass = computed(() => {
  const len = content.value.length
  if (len === 0 || len < 85) return 'text-2xl'
  if (len < 200) return 'text-xl'
  return 'text-base'
})
</script>

<template>
  <!-- Compact trigger -->
  <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
    <div class="flex items-center gap-3">
      <!-- Avatar -->
      <div class="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center">
        <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
        <span v-else class="text-white font-bold text-sm">{{ initials }}</span>
      </div>
      <!-- Trigger -->
      <button
        @click="openModal"
        class="flex-1 bg-[#f0f2f5] hover:bg-gray-200 text-gray-500 text-left px-5 py-3 rounded-full transition text-base font-normal"
      >
        What's on your mind, {{ auth.currentUser?.name?.split(' ')[0] }}?
      </button>
    </div>

    <div class="border-t border-gray-200 mt-3 mb-1"></div>

    <!-- Quick action row -->
    <div class="flex">
      <button @click="openModal" class="flex-1 flex items-center justify-center gap-2 text-gray-600 hover:bg-[#f0f2f5] py-2.5 rounded-xl transition">
        <svg class="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
        </svg>
        <span class="font-semibold text-sm">Live video</span>
      </button>
      <button @click="openModal" class="flex-1 flex items-center justify-center gap-2 text-gray-600 hover:bg-[#f0f2f5] py-2.5 rounded-xl transition">
        <svg class="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
        </svg>
        <span class="font-semibold text-sm">Photo/Video</span>
      </button>
      <button @click="openModal" class="flex-1 flex items-center justify-center gap-2 text-gray-600 hover:bg-[#f0f2f5] py-2.5 rounded-xl transition">
        <svg class="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm4.24 14.24L11 13V7h1.5v5.52l4.5 2.67-.77 1.05z"/>
        </svg>
        <span class="font-semibold text-sm">Feeling</span>
      </button>
    </div>
  </div>

  <!-- Full modal -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showModal" class="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 pb-4">
        <div @click="closeModal" class="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>

        <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10 max-h-[90vh] flex flex-col overflow-hidden">

          <!-- Header -->
          <div class="flex items-center justify-between px-5 py-4 border-b border-gray-200 flex-shrink-0">
            <div class="w-9"></div>
            <h2 class="text-xl font-bold">Create Post</h2>
            <button
              @click="closeModal"
              class="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
            >
              <svg class="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
          </div>

          <!-- Scrollable body -->
          <div class="overflow-y-auto flex-1">

            <!-- Author -->
            <div class="flex items-center gap-3 px-5 pt-4">
              <div class="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center">
                <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
                <span v-else class="text-white font-bold text-sm">{{ initials }}</span>
              </div>
              <div>
                <p class="font-bold text-base leading-tight">
                  {{ auth.currentUser?.name }}
                  <span v-if="feeling" class="font-normal text-gray-600"> is {{ feeling }}</span>
                </p>
                <button class="flex items-center gap-1 bg-[#e4e6eb] hover:bg-gray-300 px-2.5 py-0.5 rounded text-xs font-semibold mt-0.5 transition">
                  <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2z"/></svg>
                  Friends
                  <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>
                </button>
              </div>
            </div>

            <!-- Text area — font size scales -->
            <div class="px-5 py-3">
              <textarea
                v-model="content"
                :placeholder="`What's on your mind, ${auth.currentUser?.name?.split(' ')[0]}?`"
                :class="['w-full outline-none resize-none min-h-[120px] leading-snug placeholder-gray-400 transition-all', textareaClass]"
                autofocus
              ></textarea>
            </div>

            <!-- Image upload -->
            <div class="px-5 pb-3">
              <ImageUpload
                type="post"
                :current-image="postImage"
                @uploaded="handleImageUploaded"
                @removed="handleImageRemoved"
              />
            </div>

            <!-- Feelings -->
            <div class="px-5 pb-3">
              <p class="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">How are you feeling?</p>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="f in feelings"
                  :key="f.label"
                  @click="feeling = feeling === `${f.emoji} ${f.label}` ? '' : `${f.emoji} ${f.label}`"
                  :class="[
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition border',
                    feeling === `${f.emoji} ${f.label}`
                      ? 'bg-[#1877f2] text-white border-[#1877f2]'
                      : 'bg-[#f0f2f5] border-transparent text-gray-700 hover:bg-gray-200'
                  ]"
                >
                  <span>{{ f.emoji }}</span> {{ f.label }}
                </button>
              </div>
            </div>

            <!-- Add to your post bar -->
            <div class="mx-5 mb-4 flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3">
              <span class="font-semibold text-sm text-gray-700">Add to your post</span>
              <div class="flex gap-1">
                <button title="Photo/Video" class="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition">
                  <svg class="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
                </button>
                <button title="Tag people" class="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition">
                  <svg class="w-6 h-6 text-blue-500" fill="currentColor" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                </button>
                <button title="Feeling" class="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition">
                  <svg class="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
                </button>
                <button title="Location" class="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition">
                  <svg class="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Post button — sticky at bottom -->
          <div class="px-5 pb-5 pt-2 flex-shrink-0 bg-white">
            <p v-if="postError" class="text-red-500 text-sm mb-2 text-center bg-red-50 rounded-xl px-3 py-2">{{ postError }}</p>
            <button
              @click="submitPost"
              :disabled="!canPost || submitting"
              class="w-full bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-3 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
            >
              <span v-if="submitting" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              {{ submitting ? 'Posting…' : 'Post' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
