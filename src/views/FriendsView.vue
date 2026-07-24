<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '@/components/NavBar.vue'
import { useFriendsStore } from '@/stores/friends'

const friendsStore = useFriendsStore()
const router = useRouter()

const busyIds = ref(new Set()) // tracks in-flight buttons so they show a spinner / disable

function isBusy(id) {
  return busyIds.value.has(id)
}
function setBusy(id, val) {
  const next = new Set(busyIds.value)
  val ? next.add(id) : next.delete(id)
  busyIds.value = next
}

function initials(name = '') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
}

onMounted(() => {
  friendsStore.fetchAll()
})

async function accept(friendshipId) {
  setBusy(friendshipId, true)
  try { await friendsStore.acceptRequest(friendshipId) }
  catch (e) { alert(e.message) }
  finally { setBusy(friendshipId, false) }
}

async function decline(friendshipId) {
  setBusy(friendshipId, true)
  try { await friendsStore.removeFriendship(friendshipId) }
  catch (e) { alert(e.message) }
  finally { setBusy(friendshipId, false) }
}

async function addFriend(profileId) {
  setBusy(profileId, true)
  try { await friendsStore.sendRequest(profileId) }
  catch (e) { alert(e.message) }
  finally { setBusy(profileId, false) }
}

async function cancelRequest(friendshipId) {
  setBusy(friendshipId, true)
  try { await friendsStore.removeFriendship(friendshipId) }
  catch (e) { alert(e.message) }
  finally { setBusy(friendshipId, false) }
}

function goToProfile(id) {
  router.push({ name: 'Profile', params: { id } })
}
</script>

<template>
  <div class="min-h-screen bg-[#f0f2f5]">
    <NavBar />

    <div class="pt-14 max-w-[940px] mx-auto px-4 py-6">

      <h1 class="text-2xl font-bold mb-6">Friends</h1>

      <!-- Loading -->
      <div v-if="friendsStore.loading" class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
        Loading…
      </div>

      <!-- Error -->
      <div v-else-if="friendsStore.error" class="bg-white rounded-2xl shadow-sm p-10 text-center">
        <p class="text-red-500 font-bold mb-1">Could not load friends</p>
        <p class="text-gray-500 text-sm mb-4">{{ friendsStore.error }}</p>
        <button @click="friendsStore.fetchAll()" class="bg-[#1877f2] text-white font-bold px-5 py-2.5 rounded-xl hover:bg-[#166fe5] transition">
          Try again
        </button>
      </div>

      <template v-else>
        <!-- Friend Requests -->
        <section class="mb-8">
          <h2 class="text-xl font-bold mb-4">
            Friend Requests
            <span v-if="friendsStore.incomingRequests.length" class="text-gray-400 font-normal text-base">
              ({{ friendsStore.incomingRequests.length }})
            </span>
          </h2>

          <div v-if="friendsStore.incomingRequests.length" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div
              v-for="req in friendsStore.incomingRequests"
              :key="req.friendshipId"
              class="bg-white rounded-2xl shadow-sm overflow-hidden"
            >
              <div @click="goToProfile(req.profile.id)" class="h-28 bg-[#1877f2] flex items-center justify-center cursor-pointer">
                <img v-if="req.profile.avatar_url" :src="req.profile.avatar_url" class="w-full h-full object-cover" />
                <span v-else class="text-white font-bold text-3xl">{{ initials(req.profile.name) }}</span>
              </div>
              <div class="p-3">
                <p @click="goToProfile(req.profile.id)" class="font-bold cursor-pointer hover:underline truncate">{{ req.profile.name }}</p>
                <div class="flex gap-2 mt-3">
                  <button
                    @click="accept(req.friendshipId)"
                    :disabled="isBusy(req.friendshipId)"
                    class="flex-1 bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-2 rounded-lg transition disabled:opacity-50 text-sm"
                  >
                    Confirm
                  </button>
                  <button
                    @click="decline(req.friendshipId)"
                    :disabled="isBusy(req.friendshipId)"
                    class="flex-1 bg-[#e4e6eb] hover:bg-gray-300 text-gray-800 font-bold py-2 rounded-lg transition disabled:opacity-50 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
            <div class="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
              <svg class="w-8 h-8 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <p class="font-semibold">No friend requests</p>
            <p class="text-sm mt-1">When someone adds you, you'll see it here.</p>
          </div>
        </section>

        <!-- My Friends -->
        <section v-if="friendsStore.friends.length" class="mb-8">
          <h2 class="text-xl font-bold mb-4">My Friends ({{ friendsStore.friends.length }})</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div
              v-for="f in friendsStore.friends"
              :key="f.id"
              @click="goToProfile(f.id)"
              class="bg-white rounded-2xl shadow-sm overflow-hidden cursor-pointer group"
            >
              <div class="h-28 bg-[#1877f2] flex items-center justify-center">
                <img v-if="f.avatar_url" :src="f.avatar_url" class="w-full h-full object-cover group-hover:scale-105 transition" />
                <span v-else class="text-white font-bold text-3xl">{{ initials(f.name) }}</span>
              </div>
              <div class="p-3">
                <p class="font-bold truncate group-hover:underline">{{ f.name }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- People You May Know -->
        <section>
          <h2 class="text-xl font-bold mb-4">People You May Know</h2>

          <div v-if="friendsStore.suggestions.length" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div
              v-for="p in friendsStore.suggestions"
              :key="p.id"
              class="bg-white rounded-2xl shadow-sm overflow-hidden"
            >
              <div @click="goToProfile(p.id)" class="h-28 bg-[#1877f2] flex items-center justify-center cursor-pointer">
                <img v-if="p.avatar_url" :src="p.avatar_url" class="w-full h-full object-cover" />
                <span v-else class="text-white font-bold text-3xl">{{ initials(p.name) }}</span>
              </div>
              <div class="p-3">
                <p @click="goToProfile(p.id)" class="font-bold cursor-pointer hover:underline truncate">{{ p.name }}</p>

                <template v-if="friendsStore.statusWith(p.id).state === 'pending_sent'">
                  <button
                    @click="cancelRequest(friendsStore.statusWith(p.id).id)"
                    :disabled="isBusy(friendsStore.statusWith(p.id).id)"
                    class="w-full mt-3 bg-[#e4e6eb] hover:bg-gray-300 text-gray-800 font-bold py-2 rounded-lg transition disabled:opacity-50 text-sm"
                  >
                    Request Sent · Cancel
                  </button>
                </template>
                <template v-else>
                  <button
                    @click="addFriend(p.id)"
                    :disabled="isBusy(p.id)"
                    class="w-full mt-3 bg-[#1877f2] hover:bg-[#166fe5] text-white font-bold py-2 rounded-lg transition disabled:opacity-50 text-sm flex items-center justify-center gap-1.5"
                  >
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                    Add Friend
                  </button>
                </template>
              </div>
            </div>
          </div>

          <div v-else class="bg-white rounded-2xl shadow-sm p-10 text-center text-gray-400">
            <div class="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
              <svg class="w-8 h-8 text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
              </svg>
            </div>
            <p class="font-semibold">No suggestions yet</p>
            <p class="text-sm mt-1">Invite people to MiniFacebook to connect.</p>
          </div>
        </section>
      </template>

    </div>
  </div>
</template>