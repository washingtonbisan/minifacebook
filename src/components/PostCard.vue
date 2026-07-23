<script setup>
import { ref, computed, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { usePostsStore } from '@/stores/posts'

const props = defineProps({
  post: { type: Object, required: true },
})

const auth = useAuthStore()
const postsStore = usePostsStore()

const showComments = ref(false)
const commentText = ref('')
const commentInputRef = ref(null)
const showOptions = ref(false)
const isEditing = ref(false)
const editContent = ref('')

const isLiked = computed(() =>
  props.post.likes.includes(String(auth.currentUser?.id))
)
const isOwner = computed(() =>
  props.post.authorId === auth.currentUser?.id
)

// Initials fallback
const authorInitials = computed(() =>
  (props.post.authorName || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
)

function toggleLike() {
  postsStore.toggleLike(props.post.id, String(auth.currentUser?.id))
}

async function openComments() {
  showComments.value = true
  await nextTick()
  commentInputRef.value?.focus()
}

function submitComment() {
  if (!commentText.value.trim()) return
  postsStore.addComment(props.post.id, { text: commentText.value })
  commentText.value = ''
}

function startEdit() {
  editContent.value = props.post.content
  isEditing.value = true
  showOptions.value = false
}

function saveEdit() {
  if (!editContent.value.trim()) return
  postsStore.updatePost(props.post.id, { content: editContent.value })
  isEditing.value = false
}

function cancelEdit() {
  isEditing.value = false
}

function deletePost() {
  if (confirm('Delete this post? This cannot be undone.')) {
    postsStore.deletePost(props.post.id)
  }
  showOptions.value = false
}

function deleteComment(commentId) {
  postsStore.deleteComment(props.post.id, commentId)
}

// User initials for comment input
const userInitials = computed(() =>
  (auth.currentUser?.name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
)
const userAvatarUrl = computed(() => auth.currentUser?.avatar_url || null)
</script>

<template>
  <article class="bg-white rounded-2xl shadow-sm mb-4 overflow-hidden">

    <!-- Header -->
    <div class="flex items-center justify-between px-4 pt-4 pb-2">
      <div class="flex items-center gap-3">
        <!-- Author avatar -->
        <div class="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center cursor-pointer">
          <img
            v-if="post.authorAvatar"
            :src="post.authorAvatar"
            :alt="post.authorName"
            class="w-full h-full object-cover"
          />
          <span v-else class="text-white font-bold text-sm select-none">{{ authorInitials }}</span>
        </div>
        <div>
          <p class="font-bold text-[15px] leading-tight">
            {{ post.authorName }}
            <span v-if="post.feeling" class="font-normal text-gray-600"> is {{ post.feeling }}</span>
          </p>
          <p class="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
            {{ post.createdAt }}
            <span>·</span>
            <!-- Globe icon = public -->
            <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
            </svg>
          </p>
        </div>
      </div>

      <!-- Options (own posts only) -->
      <div class="relative" v-if="isOwner">
        <button
          @click="showOptions = !showOptions"
          class="w-9 h-9 rounded-full hover:bg-[#f0f2f5] flex items-center justify-center transition"
        >
          <svg class="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
          </svg>
        </button>
        <Transition name="fade-down">
          <div
            v-if="showOptions"
            class="absolute right-0 top-11 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-1 z-30"
          >
            <button @click="startEdit" class="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#f0f2f5] transition text-left">
              <svg class="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
              <div>
                <p class="font-bold text-sm">Edit post</p>
                <p class="text-xs text-gray-500">Change your post content</p>
              </div>
            </button>
            <button @click="deletePost" class="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#f0f2f5] transition text-left text-red-500">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
              <div>
                <p class="font-bold text-sm">Delete post</p>
                <p class="text-xs text-red-400">This cannot be undone</p>
              </div>
            </button>
          </div>
        </Transition>
        <div v-if="showOptions" @click="showOptions = false" class="fixed inset-0 z-20"></div>
      </div>
    </div>

    <!-- Post text content -->
    <div class="px-4 pb-2">
      <div v-if="isEditing">
        <textarea
          v-model="editContent"
          class="w-full border-2 border-[#1877f2] rounded-xl p-3 text-[15px] outline-none resize-none min-h-[80px] focus:ring-2 focus:ring-[#1877f2]/20 transition"
          autofocus
        ></textarea>
        <div class="flex gap-2 mt-2 justify-end">
          <button @click="cancelEdit" class="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-sm transition">Cancel</button>
          <button @click="saveEdit" class="px-4 py-2 bg-[#1877f2] hover:bg-[#166fe5] text-white rounded-xl font-bold text-sm transition">Save</button>
        </div>
      </div>
      <p v-else class="text-[15px] leading-relaxed whitespace-pre-line">{{ post.content }}</p>
    </div>

    <!-- Post image -->
    <div v-if="post.image && !isEditing" class="mt-1">
      <img
        :src="post.image"
        :alt="post.content"
        class="w-full max-h-[500px] object-cover cursor-pointer hover:brightness-95 transition"
        loading="lazy"
      />
    </div>

    <!-- Reaction counts -->
    <div
      v-if="post.likes.length > 0 || post.comments.length > 0"
      class="flex items-center justify-between px-4 py-2.5 text-[13px] text-gray-500"
    >
      <div class="flex items-center gap-1.5" v-if="post.likes.length > 0">
        <div class="flex -space-x-1">
          <span class="w-[18px] h-[18px] bg-[#1877f2] rounded-full flex items-center justify-center text-[10px] shadow-sm">👍</span>
          <span v-if="post.likes.length > 2" class="w-[18px] h-[18px] bg-red-500 rounded-full flex items-center justify-center text-[10px] shadow-sm">❤️</span>
        </div>
        <span class="hover:underline cursor-pointer">
          {{ isLiked ? `You${post.likes.length > 1 ? ` and ${post.likes.length - 1} others` : ''}` : post.likes.length }}
        </span>
      </div>
      <div v-else></div>
      <button
        v-if="post.comments.length > 0"
        @click="showComments = !showComments"
        class="hover:underline"
      >
        {{ post.comments.length }} comment{{ post.comments.length !== 1 ? 's' : '' }}
      </button>
    </div>

    <!-- Divider -->
    <div class="border-t border-gray-200 mx-4"></div>

    <!-- Action buttons -->
    <div class="flex px-2 py-1">
      <button
        @click="toggleLike"
        :class="[
          'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl transition font-bold text-[15px]',
          isLiked ? 'text-[#1877f2]' : 'text-gray-600 hover:bg-[#f0f2f5]'
        ]"
      >
        <svg class="w-5 h-5" :fill="isLiked ? 'currentColor' : 'none'" :stroke="isLiked ? 'none' : 'currentColor'" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14 9V5a3 3 0 00-3-3l-4 10v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/>
        </svg>
        Like
      </button>

      <button
        @click="openComments"
        class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-gray-600 hover:bg-[#f0f2f5] transition font-bold text-[15px]"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
        </svg>
        Comment
      </button>

      <button class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-gray-600 hover:bg-[#f0f2f5] transition font-bold text-[15px]">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
        </svg>
        Share
      </button>
    </div>

    <!-- Comments -->
    <Transition name="slide-down">
      <div v-if="showComments" class="px-4 pb-4 pt-1">
        <!-- Comment list -->
        <div
          v-for="comment in post.comments"
          :key="comment.id"
          class="flex items-start gap-2 mb-3 group"
        >
          <div class="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center mt-0.5">
            <img v-if="comment.authorAvatar" :src="comment.authorAvatar" class="w-full h-full object-cover" />
            <span v-else class="text-white font-bold text-xs">
              {{ (comment.authorName || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) }}
            </span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="bg-[#f0f2f5] rounded-2xl px-3 py-2 inline-block max-w-full">
              <p class="font-bold text-[13px] leading-tight">{{ comment.authorName }}</p>
              <p class="text-[14px] leading-snug break-words">{{ comment.text }}</p>
            </div>
            <div class="flex items-center gap-3 mt-1 px-2">
              <button class="text-xs font-bold text-gray-500 hover:text-gray-800 transition">Like</button>
              <button class="text-xs font-bold text-gray-500 hover:text-gray-800 transition">Reply</button>
              <span class="text-xs text-gray-400">{{ comment.createdAt }}</span>
              <button
                v-if="comment.authorId === auth.currentUser?.id"
                @click="deleteComment(comment.id)"
                class="text-xs text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition ml-auto"
              >
                Delete
              </button>
            </div>
          </div>
        </div>

        <!-- Input -->
        <div class="flex items-center gap-2 mt-2">
          <div class="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-[#1877f2] flex items-center justify-center">
            <img v-if="userAvatarUrl" :src="userAvatarUrl" class="w-full h-full object-cover" />
            <span v-else class="text-white font-bold text-xs">{{ userInitials }}</span>
          </div>
          <div class="flex-1 flex items-center bg-[#f0f2f5] rounded-full px-4 py-2 gap-2">
            <input
              ref="commentInputRef"
              v-model="commentText"
              type="text"
              placeholder="Write a comment…"
              class="flex-1 bg-transparent text-[14px] outline-none min-w-0"
              @keydown.enter="submitComment"
            />
            <!-- Emoji -->
            <button class="text-yellow-400 hover:text-yellow-500 transition flex-shrink-0">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
            </button>
            <button
              @click="submitComment"
              :disabled="!commentText.trim()"
              class="text-[#1877f2] disabled:text-gray-300 transition flex-shrink-0"
            >
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </article>
</template>

<style scoped>
.fade-down-enter-active,
.fade-down-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.fade-down-enter-from,
.fade-down-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.2s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
