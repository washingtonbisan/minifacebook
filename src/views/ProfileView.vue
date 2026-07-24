<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from '@/components/NavBar.vue'
import PostCard from '@/components/PostCard.vue'
import CreatePost from '@/components/CreatePost.vue'
import { useAuthStore } from '@/stores/auth'
import { usePostsStore } from '@/stores/posts'
import { useFriendsStore } from '@/stores/friends'
import { supabase } from '@/lib/supabase'

const route = useRoute()
const auth = useAuthStore()
const postsStore = usePostsStore()
const friendsStore = useFriendsStore()

// Fetch posts if store is empty (user navigated directly to profile)
onMounted(async () => {
  if (postsStore.posts.length === 0) {
    await postsStore.fetchPosts()
  }
  if (friendsStore.friendships.length === 0) {
    await friendsStore.fetchAll()
  }
  await loadOtherProfileIfNeeded()
})

// Re-load when navigating from one profile to another
watch(() => route.params.id, () => { loadOtherProfileIfNeeded() })

// UUID comparison — both are strings
const isOwnProfile = computed(() => route.params.id === auth.currentUser?.id)

// ── Viewing someone else's profile ────────────────────────────
const otherProfile = ref(null)
const otherProfileLoading = ref(false)
const otherProfileNotFound = ref(false)

async function loadOtherProfileIfNeeded() {
  if (isOwnProfile.value) return
  otherProfileLoading.value = true
  otherProfileNotFound.value = false
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', route.params.id)
    .single()
  if (error || !data) {
    otherProfile.value = null
    otherProfileNotFound.value = true
  } else {
    otherProfile.value = data
  }
  otherProfileLoading.value = false
}

// Profile data — own profile reads from the auth store, others from Supabase directly
const profileUser = computed(() => {
  const u = isOwnProfile.value ? auth.currentUser : otherProfile.value
  if (!u) return null
  return {
    id: u.id,
    name: u.name || '',
    avatarUrl: u.avatar_url || null,
    coverUrl: u.cover_url || null,
    bio: u.bio || '',
    location: u.location || '',
    website: u.website || '',
    joinedDate: u.created_at
      ? new Date(u.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Recently',
  }
})

// ── Friend button (only relevant on someone else's profile) ────
const friendActionBusy = ref(false)
const friendStatus = computed(() =>
  isOwnProfile.value || !profileUser.value
    ? { state: 'self' }
    : friendsStore.statusWith(profileUser.value.id)
)

async function handleFriendAction() {
  if (!profileUser.value) return
  friendActionBusy.value = true
  try {
    const status = friendStatus.value
    if (status.state === 'none') {
      await friendsStore.sendRequest(profileUser.value.id)
    } else if (status.state === 'pending_sent') {
      await friendsStore.removeFriendship(status.id)
    } else if (status.state === 'pending_received') {
      await friendsStore.acceptRequest(status.id)
    } else if (status.state === 'friends') {
      if (confirm(`Remove ${profileUser.value.name} as a friend?`)) {
        await friendsStore.removeFriendship(status.id)
      }
    }
  } catch (e) {
    alert(e.message)
  } finally {
    friendActionBusy.value = false
  }
}

// Only show posts by this user
const userPosts = computed(() =>
  postsStore.sortedPosts.filter(p => p.authorId === route.params.id)
)

// Photos from actual posts
const userPhotos = computed(() =>
  postsStore.sortedPosts
    .filter(p => p.authorId === route.params.id && p.image)
    .map(p => p.image)
    .slice(0, 9)
)

const initials = computed(() =>
  (profileUser.value?.name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
)

// Edit mode
const isEditing = ref(false)
const editForm = ref({})
const editError = ref('')
const editSaving = ref(false)

function startEdit() {
  const u = auth.currentUser
  editForm.value = {
    name: u?.name || '',
    bio: u?.bio || '',
    location: u?.location || '',
    website: u?.website || '',
  }
  editError.value = ''
  isEditing.value = true
}

async function saveProfile() {
  if (!editForm.value.name?.trim()) { editError.value = 'Name cannot be empty.'; return }
  editSaving.value = true
  editError.value = ''
  try {
    await auth.updateProfile({
      name: editForm.value.name.trim(),
      bio: editForm.value.bio.trim(),
      location: editForm.value.location.trim(),
      website: editForm.value.website.trim(),
    })
    isEditing.value = false
  } catch (e) {
    editError.value = e.message || 'Failed to save. Try again.'
  } finally {
    editSaving.value = false
  }
}

// Avatar upload
async function handleAvatarFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  // Instant preview
  auth.user.avatar_url = URL.createObjectURL(file)
  try {
    await auth.uploadAvatar(file)
  } catch (err) {
    console.error('Avatar upload failed:', err.message)
  }
}

// Cover upload
async function handleCoverFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  auth.user.cover_url = URL.createObjectURL(file)
  try {
    await auth.uploadCover(file)
  } catch (err) {
    console.error('Cover upload failed:', err.message)
  }
}

const tabs = ['Posts', 'About', 'Photos']
const activeTab = ref('Posts')
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5]">
    <NavBar />

    <!-- Loading someone else's profile -->
    <div v-if="!isOwnProfile && otherProfileLoading" class="pt-20 flex flex-col items-center justify-center text-center px-4 text-gray-400">
      Loading profile…
    </div>

    <!-- Profile genuinely not found -->
    <div v-else-if="!isOwnProfile && otherProfileNotFound" class="pt-20 flex flex-col items-center justify-center text-center px-4">
      <div class="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center mb-4">
        <svg class="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
        </svg>
      </div>
      <h2 class="text-xl font-bold text-gray-700">Profile not found</h2>
      <p class="text-gray-500 text-sm mt-1">This user doesn't exist.</p>
    </div>

    <!-- Own or another user's profile -->
    <template v-else-if="profileUser">
      <!-- Cover + header -->
      <div class="pt-14 bg-white shadow-sm">
        <div class="max-w-[940px] mx-auto">

          <!-- Cover photo -->
          <div class="relative h-56 md:h-72 rounded-b-2xl overflow-hidden group">
            <img
              v-if="profileUser.coverUrl"
              :src="profileUser.coverUrl"
              class="w-full h-full object-cover"
            />
            <div v-else class="w-full h-full bg-gradient-to-br from-[#1877f2] to-[#4aa3ff]"></div>

            <!-- Edit cover button -->
            <div v-if="isOwnProfile" class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-end justify-end p-4">
              <label class="cursor-pointer bg-white/90 hover:bg-white flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow transition opacity-0 group-hover:opacity-100">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
                </svg>
                Edit cover photo
                <input type="file" accept="image/*" class="hidden" @change="handleCoverFileChange" />
              </label>
            </div>
          </div>

          <!-- Avatar + name row -->
          <div class="flex flex-col md:flex-row md:items-end gap-4 px-4 md:px-6 -mt-12 md:-mt-4 pb-0 relative z-10">

            <!-- Avatar -->
            <div class="relative flex-shrink-0 self-start">
              <div class="w-36 h-36 md:w-44 md:h-44 rounded-full border-4 border-white shadow-xl overflow-hidden bg-[#1877f2] flex items-center justify-center">
                <img
                  v-if="profileUser.avatarUrl"
                  :src="profileUser.avatarUrl"
                  class="w-full h-full object-cover"
                />
                <span v-else class="text-white font-extrabold text-5xl select-none">{{ initials }}</span>
              </div>
              <!-- Camera badge -->
              <label
                v-if="isOwnProfile"
                class="absolute bottom-2 right-2 w-10 h-10 bg-gray-200 hover:bg-gray-300 rounded-full border-4 border-white flex items-center justify-center shadow cursor-pointer transition"
                title="Change profile picture"
              >
                <svg class="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>
                </svg>
                <input type="file" accept="image/*" class="hidden" @change="handleAvatarFileChange" />
              </label>
            </div>

            <!-- Name + actions -->
            <div class="flex-1 pb-4 md:pb-3 flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div>
                <h1 class="text-3xl font-extrabold leading-tight">{{ profileUser.name }}</h1>
                <p v-if="profileUser.bio" class="text-gray-500 mt-1 text-[15px]">{{ profileUser.bio }}</p>
              </div>

              <!-- Own profile: edit button -->
              <button
                v-if="isOwnProfile"
                @click="startEdit"
                class="flex items-center gap-2 bg-[#e4e6eb] hover:bg-[#d8dadf] px-4 py-2.5 rounded-xl font-bold text-sm transition self-start md:self-auto"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                </svg>
                Edit profile
              </button>

              <!-- Someone else's profile: friend action button -->
              <button
                v-else
                @click="handleFriendAction"
                :disabled="friendActionBusy"
                :class="[
                  'flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition self-start md:self-auto disabled:opacity-50',
                  friendStatus.state === 'friends'
                    ? 'bg-[#e4e6eb] hover:bg-[#d8dadf] text-gray-800'
                    : friendStatus.state === 'pending_sent'
                    ? 'bg-[#e4e6eb] hover:bg-gray-300 text-gray-800'
                    : 'bg-[#1877f2] hover:bg-[#166fe5] text-white'
                ]"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                <span v-if="friendStatus.state === 'friends'">Friends ✓</span>
                <span v-else-if="friendStatus.state === 'pending_sent'">Request Sent</span>
                <span v-else-if="friendStatus.state === 'pending_received'">Accept Request</span>
                <span v-else>Add Friend</span>
              </button>
            </div>
          </div>

          <!-- Tabs -->
          <div class="flex border-t border-gray-200 mt-4 px-4 overflow-x-auto">
            <button
              v-for="tab in tabs"
              :key="tab"
              @click="activeTab = tab"
              :class="[
                'px-5 py-3.5 text-[15px] font-bold whitespace-nowrap border-b-[3px] transition',
                activeTab === tab
                  ? 'text-[#1877f2] border-[#1877f2]'
                  : 'text-gray-500 border-transparent hover:text-gray-800 hover:bg-[#f0f2f5] rounded-t-xl'
              ]"
            >
              {{ tab }}
            </button>
          </div>
        </div>
      </div>

      <!-- Edit profile panel -->
      <div v-if="isEditing" class="max-w-[940px] mx-auto px-4 pt-4">
        <div class="bg-white rounded-2xl shadow-sm p-6">
          <div class="flex items-center justify-between mb-5">
            <h2 class="text-2xl font-bold">Edit Profile</h2>
            <button @click="isEditing = false" class="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>

          <div class="flex flex-col gap-4">
            <div>
              <label class="text-sm font-bold text-gray-600 mb-1 block">Full Name <span class="text-red-500">*</span></label>
              <input v-model="editForm.name" class="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition" />
            </div>
            <div>
              <label class="text-sm font-bold text-gray-600 mb-1 block">Bio</label>
              <textarea
                v-model="editForm.bio"
                rows="3"
                maxlength="200"
                placeholder="Tell people a bit about yourself..."
                class="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition resize-none"
              ></textarea>
              <p class="text-xs text-gray-400 text-right mt-1">{{ editForm.bio?.length ?? 0 }} / 200</p>
            </div>
            <div>
              <label class="text-sm font-bold text-gray-600 mb-1 block">Location</label>
              <input v-model="editForm.location" placeholder="City, Country" class="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition" />
            </div>
            <div>
              <label class="text-sm font-bold text-gray-600 mb-1 block">Website</label>
              <input v-model="editForm.website" type="url" placeholder="https://yourwebsite.com" class="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-[#1877f2] focus:ring-2 focus:ring-[#1877f2]/20 transition" />
            </div>

            <p v-if="editError" class="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-xl">{{ editError }}</p>

            <div class="flex gap-3 justify-end">
              <button @click="isEditing = false" class="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 font-bold text-sm transition">Cancel</button>
              <button @click="saveProfile" :disabled="editSaving" class="px-5 py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold text-sm transition disabled:opacity-60 flex items-center gap-2">
                <span v-if="editSaving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Save changes
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab content -->
      <div class="max-w-[940px] mx-auto py-4 px-4">

        <!-- POSTS TAB -->
        <div v-if="activeTab === 'Posts'" class="flex flex-col lg:flex-row gap-4">

          <!-- Intro card -->
          <div class="w-full lg:w-80 flex-shrink-0">
            <div class="bg-white rounded-2xl shadow-sm p-5">
              <h3 class="text-xl font-bold mb-4">Intro</h3>

              <p v-if="profileUser.bio" class="text-gray-700 text-[15px] text-center pb-4 border-b border-gray-200 mb-4">
                {{ profileUser.bio }}
              </p>
              <button v-else-if="isOwnProfile" @click="startEdit" class="text-[#1877f2] text-sm font-semibold hover:underline block text-center w-full pb-3 border-b border-gray-200 mb-3">
                + Add a bio
              </button>

              <div class="flex flex-col gap-3">
                <div v-if="profileUser.location" class="flex items-center gap-3 text-[15px]">
                  <svg class="w-5 h-5 text-gray-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                  <span>Lives in <strong>{{ profileUser.location }}</strong></span>
                </div>
                <div v-if="profileUser.website" class="flex items-center gap-3 text-[15px]">
                  <svg class="w-5 h-5 text-gray-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                  <a :href="profileUser.website" target="_blank" rel="noopener" class="text-[#1877f2] hover:underline truncate">{{ profileUser.website }}</a>
                </div>
                <div class="flex items-center gap-3 text-[15px]">
                  <svg class="w-5 h-5 text-gray-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/></svg>
                  <span>Joined <strong>{{ profileUser.joinedDate }}</strong></span>
                </div>
              </div>

              <button v-if="isOwnProfile" @click="startEdit" class="w-full mt-4 py-2.5 bg-[#e4e6eb] hover:bg-[#d8dadf] rounded-xl font-bold text-sm transition">
                Edit details
              </button>
            </div>
          </div>

          <!-- Posts feed -->
          <div class="flex-1 min-w-0">
            <CreatePost v-if="isOwnProfile" />
            <div v-if="userPosts.length === 0" class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
              <p class="font-semibold text-lg">No posts yet</p>
              <p class="text-sm mt-1">{{ isOwnProfile ? 'Share something to get started!' : 'This user hasn\'t posted anything yet.' }}</p>
            </div>
            <PostCard v-for="post in userPosts" :key="post.id" :post="post" />
          </div>
        </div>

        <!-- ABOUT TAB -->
        <div v-if="activeTab === 'About'" class="bg-white rounded-2xl shadow-sm p-6 max-w-2xl">
          <h3 class="text-2xl font-bold mb-5">About</h3>
          <div class="flex flex-col divide-y divide-gray-100">
            <div class="py-4 flex gap-4">
              <div class="w-28 text-sm font-semibold text-gray-500 flex-shrink-0">Bio</div>
              <div class="text-[15px] text-gray-800">{{ profileUser.bio || '—' }}</div>
            </div>
            <div class="py-4 flex gap-4">
              <div class="w-28 text-sm font-semibold text-gray-500 flex-shrink-0">Location</div>
              <div class="text-[15px] text-gray-800">{{ profileUser.location || '—' }}</div>
            </div>
            <div class="py-4 flex gap-4">
              <div class="w-28 text-sm font-semibold text-gray-500 flex-shrink-0">Website</div>
              <div class="text-[15px]">
                <a v-if="profileUser.website" :href="profileUser.website" target="_blank" rel="noopener" class="text-[#1877f2] hover:underline">{{ profileUser.website }}</a>
                <span v-else class="text-gray-400">—</span>
              </div>
            </div>
            <div class="py-4 flex gap-4">
              <div class="w-28 text-sm font-semibold text-gray-500 flex-shrink-0">Joined</div>
              <div class="text-[15px] text-gray-800">{{ profileUser.joinedDate }}</div>
            </div>
          </div>
        </div>

        <!-- PHOTOS TAB -->
        <div v-if="activeTab === 'Photos'" class="bg-white rounded-2xl shadow-sm p-6">
          <h3 class="text-2xl font-bold mb-5">Photos</h3>
          <div v-if="userPhotos.length > 0" class="grid grid-cols-3 gap-1.5">
            <div v-for="(photo, i) in userPhotos" :key="i" class="aspect-square rounded-xl overflow-hidden cursor-pointer hover:opacity-90 transition">
              <img :src="photo" class="w-full h-full object-cover" loading="lazy" />
            </div>
          </div>
          <div v-else class="text-center py-10 text-gray-400">
            <svg class="w-12 h-12 mx-auto mb-3 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
            </svg>
            <p class="font-semibold">No photos yet</p>
            <p class="text-sm mt-1">Photos you post will appear here</p>
          </div>
        </div>

      </div>
    </template>
  </div>
</template>