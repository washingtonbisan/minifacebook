import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, uploadFile } from '@/lib/supabase'
import { useAuthStore } from './auth'

export const usePostsStore = defineStore('posts', () => {
  const posts = ref([])
  const loading = ref(false)
  const error = ref(null)

  // Keep raw ISO timestamp on each post so sorting always works
  const sortedPosts = computed(() =>
    [...posts.value].sort((a, b) => new Date(b._createdAt) - new Date(a._createdAt))
  )

  // ── Helpers ────────────────────────────────────────────────

  function formatRelativeTime(isoString) {
    if (!isoString) return 'Just now'
    const diff = (Date.now() - new Date(isoString).getTime()) / 1000
    if (diff < 60) return 'Just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
    return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  function formatPost(row) {
    return {
      id: row.id,
      authorId: row.author_id,
      authorName: row.profiles?.name || 'Unknown',
      authorAvatar: row.profiles?.avatar_url || null,
      content: row.content,
      image: row.image_url || null,
      feeling: row.feeling || null,
      likes: (row.likes || []).map(l => l.user_id),
      comments: (row.comments || []).map(c => ({
        id: c.id,
        authorId: c.author_id,
        authorName: c.profiles?.name || 'Unknown',
        authorAvatar: c.profiles?.avatar_url || null,
        text: c.text,
        createdAt: formatRelativeTime(c.created_at),
      })),
      createdAt: formatRelativeTime(row.created_at),
      _createdAt: row.created_at, // raw ISO for sorting
    }
  }

  // ── READ ───────────────────────────────────────────────────
  async function fetchPosts() {
    loading.value = true
    error.value = null

    const { data, error: err } = await supabase
      .from('posts')
      .select(`
        *,
        profiles ( id, name, avatar_url ),
        likes ( user_id ),
        comments (
          id, author_id, text, created_at,
          profiles ( name, avatar_url )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(50)

    if (err) {
      error.value = err.message
      console.error('fetchPosts error:', err.message)
    } else {
      posts.value = (data || []).map(formatPost)
    }

    loading.value = false
  }

  // ── CREATE ─────────────────────────────────────────────────
  async function createPost({ content, imageFile, feeling }) {
    const authStore = useAuthStore()
    if (!authStore.currentUser?.id) return

    let image_url = null

    if (imageFile instanceof File) {
      const ext = imageFile.name.split('.').pop()
      const path = `${authStore.currentUser.id}/${Date.now()}.${ext}`
      image_url = await uploadFile('post-images', imageFile, path)
    }

    const { data, error: err } = await supabase
      .from('posts')
      .insert({
        author_id: authStore.currentUser.id,
        content: content || '',
        image_url,
        feeling: feeling || null,
      })
      .select(`
        *,
        profiles ( id, name, avatar_url ),
        likes ( user_id ),
        comments (
          id, author_id, text, created_at,
          profiles ( name, avatar_url )
        )
      `)
      .single()

    if (err) { console.error('createPost error:', err.message); throw err }

    const formatted = formatPost(data)
    posts.value.unshift(formatted)
    return formatted
  }

  // ── UPDATE ─────────────────────────────────────────────────
  async function updatePost(id, { content }) {
    const { data, error: err } = await supabase
      .from('posts')
      .update({ content, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (err) { console.error('updatePost error:', err.message); throw err }

    const index = posts.value.findIndex(p => p.id === id)
    if (index !== -1) posts.value[index] = { ...posts.value[index], content: data.content }
  }

  // ── DELETE ─────────────────────────────────────────────────
  async function deletePost(id) {
    const { error: err } = await supabase.from('posts').delete().eq('id', id)
    if (err) { console.error('deletePost error:', err.message); throw err }
    posts.value = posts.value.filter(p => p.id !== id)
  }

  // ── TOGGLE LIKE ────────────────────────────────────────────
  async function toggleLike(postId, userId) {
    const post = posts.value.find(p => p.id === postId)
    if (!post) return
    const isLiked = post.likes.includes(userId)

    if (isLiked) {
      post.likes = post.likes.filter(id => id !== userId) // optimistic
      const { error: err } = await supabase
        .from('likes').delete().eq('post_id', postId).eq('user_id', userId)
      if (err) { post.likes.push(userId); console.error('unlike error:', err.message) }
    } else {
      post.likes.push(userId) // optimistic
      const { error: err } = await supabase
        .from('likes').insert({ post_id: postId, user_id: userId })
      if (err) { post.likes = post.likes.filter(id => id !== userId); console.error('like error:', err.message) }
    }
  }

  // ── ADD COMMENT ────────────────────────────────────────────
  async function addComment(postId, { text }) {
    const authStore = useAuthStore()
    if (!authStore.currentUser?.id) return

    const { data, error: err } = await supabase
      .from('comments')
      .insert({ post_id: postId, author_id: authStore.currentUser.id, text })
      .select(`id, author_id, text, created_at, profiles ( name, avatar_url )`)
      .single()

    if (err) { console.error('addComment error:', err.message); throw err }

    const post = posts.value.find(p => p.id === postId)
    if (post) {
      post.comments.push({
        id: data.id,
        authorId: data.author_id,
        authorName: data.profiles?.name || 'Unknown',
        authorAvatar: data.profiles?.avatar_url || null,
        text: data.text,
        createdAt: 'Just now',
      })
    }
  }

  // ── DELETE COMMENT ─────────────────────────────────────────
  async function deleteComment(postId, commentId) {
    const { error: err } = await supabase.from('comments').delete().eq('id', commentId)
    if (err) { console.error('deleteComment error:', err.message); throw err }
    const post = posts.value.find(p => p.id === postId)
    if (post) post.comments = post.comments.filter(c => c.id !== commentId)
  }

  // ── REALTIME ───────────────────────────────────────────────
  let realtimeChannel = null

  function subscribeToFeed() {
    if (realtimeChannel) return

    realtimeChannel = supabase
      .channel('public:posts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' },
        async (payload) => {
          const { data } = await supabase
            .from('posts')
            .select(`*, profiles(id,name,avatar_url), likes(user_id), comments(id,author_id,text,created_at,profiles(name,avatar_url))`)
            .eq('id', payload.new.id)
            .single()
          if (data && !posts.value.find(p => p.id === data.id)) {
            posts.value.unshift(formatPost(data))
          }
        }
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'posts' },
        (payload) => { posts.value = posts.value.filter(p => p.id !== payload.old.id) }
      )
      .subscribe()
  }

  function unsubscribeFromFeed() {
    if (realtimeChannel) { supabase.removeChannel(realtimeChannel); realtimeChannel = null }
  }

  return {
    posts, sortedPosts, loading, error,
    fetchPosts, createPost, updatePost, deletePost,
    toggleLike, addComment, deleteComment,
    subscribeToFeed, unsubscribeFromFeed,
  }
})
