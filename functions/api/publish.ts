interface Env {
  SUPABASE_URL: string
  SUPABASE_SERVICE_ROLE_KEY: string
  EDITOR_TOKEN: string
}

interface PagesContext {
  request: Request
  env: Env
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
})

async function sameSecret(provided: string, expected: string) {
  const encoder = new TextEncoder()
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ])
  const left = new Uint8Array(a)
  const right = new Uint8Array(b)
  return left.every((value, index) => value === right[index])
}

export async function onRequestPost({ request, env }: PagesContext) {
  const missing = (['EDITOR_TOKEN', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const).filter((name) => !env[name]?.trim())
  if (missing.length) {
    return json({ error: `Publisher is not configured yet. Missing: ${missing.join(', ')}.` }, 503)
  }

  const authorization = request.headers.get('authorization') ?? ''
  const provided = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!provided || !(await sameSecret(provided, env.EDITOR_TOKEN))) return json({ error: 'This editor link is not valid.' }, 401)

  let form: FormData
  try { form = await request.formData() } catch { return json({ error: 'Please send the post as a form.' }, 400) }

  const title = String(form.get('title') ?? '').trim()
  const subtitle = String(form.get('subtitle') ?? '').trim()
  const body = String(form.get('body') ?? '').trim()
  const imageValue = form.get('image')
  const image = imageValue instanceof File && imageValue.size > 0 ? imageValue : null

  if (!title || !body) return json({ error: 'Add a title and some writing before publishing.' }, 400)
  if (title.length > 160 || subtitle.length > 220 || body.length > 50000) {
    return json({ error: 'Some text is over the allowed length.' }, 400)
  }
  const allowedTypes: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  if (image && (!allowedTypes[image.type] || image.size > 8 * 1024 * 1024)) {
    return json({ error: 'Choose a JPG, PNG, or WebP image under 8 MB.' }, 400)
  }
  const baseUrl = env.SUPABASE_URL.replace(/\/$/, '')
  const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }
  let imageUrl: string | null = null

  if (image) {
    const objectPath = `${crypto.randomUUID()}.${allowedTypes[image.type]}`
    const upload = await fetch(`${baseUrl}/storage/v1/object/essay-images/${objectPath}`, {
      method: 'POST',
      headers: { ...headers, 'content-type': image.type, 'x-upsert': 'false' },
      body: image,
    })
    if (!upload.ok) return json({ error: 'The image could not be uploaded. Check the Supabase setup and try again.' }, 502)
    imageUrl = `${baseUrl}/storage/v1/object/public/essay-images/${objectPath}`
  }

  const words = body.split(/\s+/).filter(Boolean).length
  const slug = `${title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'writing'}-${crypto.randomUUID().slice(0, 8)}`
  const excerpt = body
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(^|\s)(#{1,3}|>|[-*]|\d+[.)])\s+/g, '$1')
    .replace(/(\*\*|__|~~|\*|_)/g, '')
    .replace(/\s+/g, ' ').trim()
  const cardExcerpt = excerpt.length > 240 ? `${excerpt.slice(0, 237).replace(/\s+\S*$/, '')}…` : excerpt
  const insert = await fetch(`${baseUrl}/rest/v1/essays`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify({
      slug, title, subtitle: subtitle || null, excerpt: cardExcerpt || null, body,
      status: 'published', published_at: new Date().toISOString(), reading_minutes: Math.max(1, Math.ceil(words / 220)),
      tags: [], featured: false, image_url: imageUrl, image_alt: image ? `Picture accompanying ${title}` : null,
    }),
  })
  if (!insert.ok) return json({ error: 'The post could not be saved. Check the Supabase setup and try again.' }, 502)
  const [post] = await insert.json() as Array<{ slug: string; title: string }>
  return json({ ok: true, slug: post.slug, title: post.title }, 201)
}
