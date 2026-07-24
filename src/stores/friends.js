import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from './auth'

export const useFriendsStore = defineStore('friends', () => {
  const allProfiles = ref([])   // every other user's profile
  const friendships = ref([])   // every friendship row that involves me
  const loading = ref(false)
  const error = ref(null)

  function myId() {
    return useAuthStore().currentUser?.id
  }

  // ── Derived relationship status between me and another user ──
  function statusWith(otherId) {
    const f = friendships.value.find(
      (row) =>
        (row.requester_id === myId() && row.receiver_id === otherId) ||
        (row.requester_id === otherId && row.receiver_id === myId())
    )
    if (!f) return { state: 'none', id: null }
    if (f.status === 'accepted') return { state: 'friends', id: f.id }
    if (f.requester_id === myId()) return { state: 'pending_sent', id: f.id }
    return { state: 'pending_received', id: f.id }
  }

  // Requests other people sent to me, still pending
  const incomingRequests = computed(() =>
    friendships.value
      .filter((f) => f.status === 'pending' && f.receiver_id === myId())
      .map((f) => ({ friendshipId: f.id, profile: f.requester }))
      .filter((r) => r.profile)
  )

  // Ids of people I'm already friends with
  const friendIds = computed(() =>
    friendships.value
      .filter((f) => f.status === 'accepted')
      .map((f) => (f.requester_id === myId() ? f.receiver_id : f.requester_id))
  )

  const friends = computed(() =>
    allProfiles.value.filter((p) => friendIds.value.includes(p.id))
  )

  // Everyone who isn't already a friend and hasn't sent me a request
  // (people who sent me a request show up under "Friend Requests" instead)
  const suggestions = computed(() =>
    allProfiles.value.filter((p) => {
      const s = statusWith(p.id).state
      return s === 'none' || s === 'pending_sent'
    })
  )

  // ── Fetch everything needed for the Friends page ─────────────
  async function fetchAll() {
    loading.value = true
    error.value = null
    const me = myId()
    if (!me) { loading.value = false; return }

    const [{ data: profiles, error: pErr }, { data: fs, error: fErr }] = await Promise.all([
      supabase.from('profiles').select('id, name, avatar_url, bio, location').neq('id', me),
      supabase
        .from('friendships')
        .select(`
          id, status, requester_id, receiver_id, created_at,
          requester:profiles!friendships_requester_id_fkey ( id, name, avatar_url ),
          receiver:profiles!friendships_receiver_id_fkey ( id, name, avatar_url )
        `)
        .or(`requester_id.eq.${me},receiver_id.eq.${me}`),
    ])

    if (pErr) { error.value = pErr.message; console.error('fetchAll profiles:', pErr.message) }
    if (fErr) { error.value = fErr.message; console.error('fetchAll friendships:', fErr.message) }

    allProfiles.value = profiles || []
    friendships.value = fs || []
    loading.value = false
  }

  // ── Send a friend request ─────────────────────────────────────
  async function sendRequest(receiverId) {
    const me = myId()
    if (!me) throw new Error('Not logged in')
    const { data, error: err } = await supabase
      .from('friendships')
      .insert({ requester_id: me, receiver_id: receiverId, status: 'pending' })
      .select(`
        id, status, requester_id, receiver_id, created_at,
        requester:profiles!friendships_requester_id_fkey ( id, name, avatar_url ),
        receiver:profiles!friendships_receiver_id_fkey ( id, name, avatar_url )
      `)
      .single()
    if (err) { console.error('sendRequest:', err.message); throw new Error(err.message) }
    friendships.value.push(data)
  }

  // ── Accept an incoming request ──────────────────────────────
  async function acceptRequest(friendshipId) {
    const { data, error: err } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId)
      .select(`
        id, status, requester_id, receiver_id, created_at,
        requester:profiles!friendships_requester_id_fkey ( id, name, avatar_url ),
        receiver:profiles!friendships_receiver_id_fkey ( id, name, avatar_url )
      `)
      .single()
    if (err) { console.error('acceptRequest:', err.message); throw new Error(err.message) }
    const idx = friendships.value.findIndex((f) => f.id === friendshipId)
    if (idx !== -1) friendships.value[idx] = data
  }

  // ── Decline a request / cancel one I sent / unfriend ─────────
  async function removeFriendship(friendshipId) {
    const { error: err } = await supabase.from('friendships').delete().eq('id', friendshipId)
    if (err) { console.error('removeFriendship:', err.message); throw new Error(err.message) }
    friendships.value = friendships.value.filter((f) => f.id !== friendshipId)
  }

  return {
    allProfiles, friendships, loading, error,
    incomingRequests, friends, suggestions,
    statusWith, fetchAll, sendRequest, acceptRequest, removeFriendship,
  }
})