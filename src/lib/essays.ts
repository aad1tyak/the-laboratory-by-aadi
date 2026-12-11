import { createClient } from '@supabase/supabase-js'

export type Essay = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  excerpt: string | null
  body: string
  published_at: string
  reading_minutes: number | null
  tags: string[]
  featured: boolean
  image_url?: string | null
  image_alt?: string | null
}

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const isSupabaseConfigured = Boolean(url && key)
const supabase = url && key ? createClient(url, key) : null

export async function fetchEssays(): Promise<Essay[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('essays')
    .select('id,slug,title,subtitle,excerpt,body,published_at,reading_minutes,tags,featured,image_url,image_alt')
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Essay[]
}
