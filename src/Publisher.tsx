import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, Bold, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Send, Strikethrough } from 'lucide-react'
import './publisher.css'

export default function Publisher() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [imagePreview, setImagePreview] = useState('')
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const token = window.location.hash.slice(1)

  function wrapSelection(prefix: string, suffix = prefix, placeholder = 'text') {
    const area = bodyRef.current
    if (!area) return
    const start = area.selectionStart
    const end = area.selectionEnd
    const selected = area.value.slice(start, end) || placeholder
    area.setRangeText(`${prefix}${selected}${suffix}`, start, end, 'select')
    area.setSelectionRange(start + prefix.length, start + prefix.length + selected.length)
    area.focus()
  }

  function prefixLines(prefix: string, placeholder: string) {
    const area = bodyRef.current
    if (!area) return
    const start = area.selectionStart
    const end = area.selectionEnd
    const selected = area.value.slice(start, end) || placeholder
    const formatted = selected.split('\n').map((line) => `${prefix}${line}`).join('\n')
    area.setRangeText(formatted, start, end, 'select')
    area.focus()
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!token) { setMessage('Open your private editor link to publish.'); return }
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/publish', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: new FormData(form),
      })
      const responseBody = await response.text()
      let result: { error?: string; title?: string; ok?: boolean } = {}
      try { result = responseBody ? JSON.parse(responseBody) as typeof result : {} } catch { /* Show a useful message for HTML and empty responses too. */ }
      if (!response.ok) throw new Error(result.error || `Publisher returned HTTP ${response.status}. Make sure the latest Cloudflare Pages deployment includes the publisher function and its secrets.`)
      if (!result.ok) throw new Error(result.error || 'The publisher returned an unexpected response. Check that the latest deployment is active.')
      setMessage(`“${result.title}” is published.`)
      form.reset()
      setImagePreview('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The post could not be published.')
    } finally { setBusy(false) }
  }

  return <main className="publisher-page">
    <a className="publisher-back" href="/"><ArrowLeft size={15}/> Back to the site</a>
    <header className="publisher-header"><p className="eyebrow">THE LABORATORY · BY AADI</p><h1>New writing</h1><p>Write a post, add one picture if you like, and publish it to the site.</p></header>
    <form className="publisher-form" onSubmit={publish}>
      <label>Title<input name="title" maxLength={160} required placeholder="Give this piece a title"/></label>
      <label>Subtitle <span>Optional</span><input name="subtitle" maxLength={220} placeholder="A second line, if you want one"/></label>
      <label>Your writing<div className="format-toolbar" role="toolbar" aria-label="Writing formats">
        <button type="button" aria-label="Bold" title="Bold" onClick={() => wrapSelection('**')}><Bold size={16}/></button>
        <button type="button" aria-label="Italic" title="Italic" onClick={() => wrapSelection('*')}><Italic size={16}/></button>
        <button type="button" aria-label="Strikethrough" title="Strikethrough" onClick={() => wrapSelection('~~')}><Strikethrough size={16}/></button>
        <span className="format-divider"/>
        <button type="button" aria-label="Heading" title="Heading" onClick={() => prefixLines('## ', 'Heading')}><Heading2 size={16}/></button>
        <button type="button" aria-label="Block quote" title="Block quote" onClick={() => prefixLines('> ', 'Quote')}><Quote size={16}/></button>
        <button type="button" aria-label="Bulleted list" title="Bulleted list" onClick={() => prefixLines('- ', 'List item')}><List size={16}/></button>
        <button type="button" aria-label="Numbered list" title="Numbered list" onClick={() => prefixLines('1. ', 'List item')}><ListOrdered size={16}/></button>
        <button type="button" aria-label="Link" title="Link" onClick={() => wrapSelection('[', '](https://example.com)', 'link text')}><Link2 size={16}/></button>
      </div><textarea ref={bodyRef} name="body" required rows={15} placeholder="Write your post here. Leave a blank line between paragraphs."/></label>
      <p className="publisher-hint">Publish date and estimated reading time are set automatically.</p>
      <label className="publisher-image-label"><span className="publisher-image-title"><ImagePlus size={17}/> Add one picture <span>Optional · JPG, PNG, or WebP · up to 8 MB</span></span><input className="publisher-file" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event: ChangeEvent<HTMLInputElement>) => setImagePreview(event.target.files?.[0] ? URL.createObjectURL(event.target.files[0]) : '')}/>{imagePreview && <img className="publisher-image-preview" src={imagePreview} alt="Selected image preview"/>}</label>
      <button className="publisher-submit" disabled={busy}><Send size={15}/>{busy ? 'Publishing…' : 'Publish writing'}</button>
      {message && <p className="publisher-message" role="status">{message}</p>}
      {!token && <p className="publisher-hint">This page needs the private editor link to publish.</p>}
    </form>
  </main>
}
