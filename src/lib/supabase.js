import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Debug: log what the app actually sees at runtime
console.log('[Supabase] URL:', supabaseUrl)
console.log('[Supabase] Key prefix:', supabaseAnonKey?.slice(0, 20))

if (!supabaseUrl || supabaseUrl.includes('your-project-id')) {
  console.error('❌ VITE_SUPABASE_URL is not set correctly in .env')
}
if (!supabaseAnonKey || supabaseAnonKey.includes('your-anon-key')) {
  console.error('❌ VITE_SUPABASE_ANON_KEY is not set correctly in .env')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export async function uploadFile(bucket, file, path) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: true, cacheControl: '3600' })

  if (error) throw error

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path)
  return urlData.publicUrl
}
