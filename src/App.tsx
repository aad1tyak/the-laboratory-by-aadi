import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CircleHelp, Compass, Feather, Search, SlidersHorizontal, Sparkles, Sun, Type, X } from 'lucide-react'
import { type Essay, fetchEssays, isSupabaseConfigured } from './lib/essays'

type Theme = 'paper' | 'sage' | 'night'
type View = 'home' | 'essay'

const topicSeeds = [
  { name: 'Attention', note: 'what we notice, and what notices us' },
  { name: 'Small rituals', note: 'ordinary things, held a little closer' },
  { name: 'Technology & self', note: 'being a person in a changing world' },
  { name: 'Becoming', note: 'notes from the middle of the story' },
]

function App() {
  const [essays, setEssays] = useState<Essay[]>([])
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState(false)
  const [query, setQuery] = useState('')
  const [activeTopic, setActiveTopic] = useState('')
  const [view, setView] = useState<View>('home')
  const [selectedEssay, setSelectedEssay] = useState<Essay | null>(null)
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('lab-theme') as Theme) || 'paper')
  const [fontScale, setFontScale] = useState(() => Number(localStorage.getItem('lab-font-scale') || 1))
  const [showReadingTools, setShowReadingTools] = useState(false)
  const [surprise, setSurprise] = useState(false)

  useEffect(() => {
    fetchEssays().then(setEssays).catch(() => setConnectionError(true)).finally(() => setLoading(false))
  }, [])
  useEffect(() => {
    const slug = window.location.pathname.match(/^\/essay\/([^/]+)\/?$/)?.[1]
    if (!slug) return
    const essay = essays.find((item) => item.slug === decodeURIComponent(slug))
    if (essay) { setSelectedEssay(essay); setView('essay') }
  }, [essays])
  useEffect(() => {
    function followHistory() {
      const slug = window.location.pathname.match(/^\/essay\/([^/]+)\/?$/)?.[1]
      const essay = slug ? essays.find((item) => item.slug === decodeURIComponent(slug)) : null
      setSelectedEssay(essay ?? null)
      setView(essay ? 'essay' : 'home')
    }
    window.addEventListener('popstate', followHistory)
    return () => window.removeEventListener('popstate', followHistory)
  }, [essays])
  useEffect(() => { localStorage.setItem('lab-theme', theme) }, [theme])
  useEffect(() => { localStorage.setItem('lab-font-scale', String(fontScale)) }, [fontScale])

  const topics = useMemo(() => {
    const fromEssays = [...new Set(essays.flatMap((essay) => essay.tags))]
    return fromEssays.length ? fromEssays : topicSeeds.map((topic) => topic.name)
  }, [essays])
  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return essays.filter((essay) => {
      const matchesTopic = !activeTopic || essay.tags.includes(activeTopic)
      const haystack = [essay.title, essay.subtitle, essay.excerpt, essay.body, ...essay.tags].join(' ').toLowerCase()
      return matchesTopic && (!text || haystack.includes(text))
    })
  }, [essays, activeTopic, query])
  const featured = essays.find((essay) => essay.featured) ?? essays[0]

  function openEssay(essay: Essay) { window.history.pushState(null, '', `/essay/${encodeURIComponent(essay.slug)}`); setSelectedEssay(essay); setView('essay'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function resetHome() { if (window.location.pathname !== '/') window.history.pushState(null, '', '/'); setView('home'); setSelectedEssay(null); setActiveTopic(''); setQuery('') }
  function wander() {
    if (!essays.length) { setSurprise(true); return }
    const candidates = essays.filter((essay) => essay.id !== featured?.id)
    openEssay(candidates[Math.floor(Math.random() * candidates.length)] ?? essays[0])
  }

  return (
    <div className={`site theme-${theme}`} style={{ '--reading-scale': fontScale } as CSSProperties}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <button className="brand" onClick={resetHome} aria-label="The Laboratory By Aadi, home">
          <span className="brand-mark" aria-hidden="true"><Feather size={19} strokeWidth={1.55} /></span>
          <span className="brand-copy"><strong>The Laboratory</strong><small>BY AADI</small></span>
        </button>
        <nav className="top-nav" aria-label="Main navigation">
          <button className={`nav-link ${view === 'home' ? 'active' : ''}`} onClick={resetHome}>The notebook</button>
          <a className="nav-link" href="#about">A little about</a>
        </nav>
        <div className="top-actions">
          <button className={`tool-toggle ${showReadingTools ? 'selected' : ''}`} onClick={() => setShowReadingTools(!showReadingTools)} aria-expanded={showReadingTools} aria-label="Reading preferences"><SlidersHorizontal size={17}/><span>Reading</span></button>
          <button className="round-button" aria-label="Search essays" onClick={() => { document.getElementById('essay-search')?.focus(); document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' }) }}><Search size={18}/></button>
        </div>
      </header>

      {showReadingTools && <aside className="reading-panel" aria-label="Reading preferences">
        <div className="panel-heading"><span><Sun size={16}/> Make yourself comfortable</span><button className="icon-button" onClick={() => setShowReadingTools(false)} aria-label="Close reading preferences"><X size={16}/></button></div>
        <div className="panel-row"><span>Page color</span><div className="swatches" role="group" aria-label="Page color">
          {(['paper', 'sage', 'night'] as Theme[]).map((choice) => <button key={choice} onClick={() => setTheme(choice)} className={`swatch swatch-${choice} ${theme === choice ? 'chosen' : ''}`} aria-label={`${choice} page color`} aria-pressed={theme === choice}>{theme === choice && <Check size={13}/>}</button>)}
        </div></div>
        <div className="panel-row"><span>Text size</span><div className="size-control"><button onClick={() => setFontScale(Math.max(.9, +(fontScale - .1).toFixed(1)))} aria-label="Decrease text size">−</button><Type size={16}/><button onClick={() => setFontScale(Math.min(1.2, +(fontScale + .1).toFixed(1)))} aria-label="Increase text size">+</button></div></div>
      </aside>}

      <main id="main">
        {view === 'essay' && selectedEssay ? <EssayReader essay={selectedEssay} onBack={resetHome} /> : <>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-line"/> NOTES FROM A CURIOUS MIND</p>
              <h1 id="hero-title">A room for<br/><em>unfinished thoughts.</em></h1>
              <p className="hero-description">Essays on the things I can’t stop turning over.<br className="desktop-break"/> Come in, take your time, follow a thread.</p>
              <button className="text-link hero-link" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' })}>Find your way around <ArrowDown size={15}/></button>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="sun-wash"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="art-note"><span className="note-rule"/><span>ideas are<br/>allowed to wander</span><span className="note-dot"/></div>
              <div className="art-sprig"><i/><i/><i/><i/><i/><b/></div>
              <span className="art-caption">FIELD NOTES · VOL. 01</span>
            </div>
            <div className="hero-meta"><span>AN INDEPENDENT WRITING SPACE</span><span>TORONTO · EST. WHENEVER</span></div>
          </section>

          <section id="discover" className="discover section-wrap" aria-labelledby="discover-title">
            <div className="section-intro"><div><p className="eyebrow">THE GOOD PART</p><h2 id="discover-title">Where would you<br className="mobile-break"/> like to begin?</h2></div><p className="intro-note">No prescribed reading order.<br/>Just follow what catches your eye.</p></div>

            <div className="discovery-grid">
              <div className="search-card">
                <div className="card-kicker"><Search size={16}/><span>LOOKING FOR SOMETHING?</span></div>
                <label className="sr-only" htmlFor="essay-search">Search essays</label>
                <div className="search-field"><input id="essay-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="A word, a feeling, a half-remembered idea…"/><button aria-label="Clear search" className="clear-search" onClick={() => setQuery('')} hidden={!query}><X size={15}/></button></div>
                <p className="search-hint">Try a subject, a phrase, or simply a word you like.</p>
              </div>
              <button className="wander-card" onClick={wander}>
                <span className="wander-icon"><Compass size={20}/></span><span className="wander-copy"><span className="card-kicker">NO PARTICULAR PLAN</span><strong>Take me somewhere</strong><small>A small, serendipitous detour.</small></span><ArrowUpRight className="wander-arrow" size={18}/>
              </button>
            </div>

            <div className="topic-row"><div className="topic-title"><span className="tiny-spark">✳</span><span>WANDER BY SUBJECT</span></div><div className="topic-list">
              <button className={`topic-chip ${!activeTopic ? 'current' : ''}`} onClick={() => setActiveTopic('')}>Everything <span>{essays.length}</span></button>
              {topics.map((topic) => <button key={topic} className={`topic-chip ${activeTopic === topic ? 'current' : ''}`} onClick={() => setActiveTopic(activeTopic === topic ? '' : topic)}>{topic}<span>{essays.filter((essay) => essay.tags.includes(topic)).length}</span></button>)}
            </div></div>

            <div className="idea-map" aria-labelledby="map-title">
              <div className="map-heading"><div><p className="eyebrow">A LITTLE MAP OF THE MIND</p><h3 id="map-title">Ideas tend to find each other.</h3></div><p>Choose a thread to see where it goes.</p></div>
              <IdeaMap topics={topics} counts={essays} onChoose={(topic) => { setActiveTopic(topic); document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' }) }}/>
            </div>
          </section>

          <section id="library" className="library section-wrap" aria-labelledby="library-title">
            <div className="library-heading"><div><p className="eyebrow">THE ESSAYS</p><h2 id="library-title">A few things to sit with.</h2></div><span className="essay-count">{essays.length.toString().padStart(2, '0')} {essays.length === 1 ? 'ESSAY' : 'ESSAYS'}</span></div>
            {loading ? <div className="loading-state" aria-live="polite">Opening the notebook…</div> : filtered.length ? <div className="essay-grid">{filtered.map((essay, index) => <EssayCard key={essay.id} essay={essay} index={index} onClick={() => openEssay(essay)}/>)}</div> : <EmptyState hasSearch={Boolean(query || activeTopic)} configured={isSupabaseConfigured} error={connectionError} onClear={() => { setQuery(''); setActiveTopic('') }}/ >}
            <div className="library-footnote"><span className="footnote-asterisk">✳</span><span>Written slowly. Shared in good faith.</span></div>
          </section>

          <section className="about section-wrap" id="about"><div className="about-mark"><Feather size={24} strokeWidth={1.4}/></div><div><p className="eyebrow">A NOTE FROM AADI</p><h2>Thinking out loud,<br/><em>with the door open.</em></h2><p className="about-text">The Laboratory is a place for ideas while they’re still becoming. A little writing, a little wondering, and an invitation to think alongside me.</p></div><button className="about-link" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to the beginning <ArrowUpRight size={16}/></button></section>
        </>}
      </main>
      <footer className="footer"><span>© {new Date().getFullYear()} THE LABORATORY BY AADI</span><span>MADE WITH ROOM TO THINK <span className="footer-star">✳</span></span><button onClick={() => setShowReadingTools(true)}>Reading preferences <Type size={13}/></button></footer>
      {surprise && <div className="toast" role="status"><Sparkles size={17}/><span>The first essay is still taking shape. Check back soon.</span><button onClick={() => setSurprise(false)} aria-label="Dismiss"><X size={15}/></button></div>}
    </div>
  )
}

function IdeaMap({ topics, counts, onChoose }: { topics: string[]; counts: Essay[]; onChoose: (topic: string) => void }) {
  const points = [{ x: 15, y: 51 }, { x: 40, y: 24 }, { x: 59, y: 68 }, { x: 83, y: 34 }]
  return <div className="map-canvas"><svg className="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M15 51 C25 45, 29 28, 40 24 S51 56, 59 68 S75 48, 83 34"/><path d="M15 51 C28 77, 46 84, 59 68"/><path d="M40 24 C57 5, 69 17, 83 34"/></svg>
    {topics.slice(0, 4).map((topic, index) => <button key={topic} className={`map-node node-${index}`} style={{ left: `${points[index].x}%`, top: `${points[index].y}%` }} onClick={() => onChoose(topic)}><span className="node-dot"/><span className="node-label">{topic}</span><span className="node-count">{counts.filter((essay) => essay.tags.includes(topic)).length} notes</span></button>)}
    <span className="map-center-mark" aria-hidden="true">✳</span><span className="map-caption">a living map · grows with the writing</span>
  </div>
}

function EmptyState({ hasSearch, configured, error, onClear }: { hasSearch: boolean; configured: boolean; error: boolean; onClear: () => void }) {
  if (hasSearch) return <div className="empty-state"><div className="empty-icon"><Search size={22}/></div><h3>Nothing along this path just yet.</h3><p>Try another word, or take a look at everything in the notebook.</p><button className="text-link" onClick={onClear}>Clear the filters <ArrowRight size={15}/></button></div>
  return <div className="empty-state notebook-empty"><div className="empty-icon"><BookOpen size={22}/></div><p className="eyebrow">A FRESH PAGE</p><h3>{error ? 'The notebook is having a quiet moment.' : 'The first essay is still taking shape.'}</h3><p>{error ? 'I couldn’t reach the notebook just now. Please try again in a little while.' : 'There’s space here for the ideas to come. Until then, wander by subject or come back soon.'}</p>{!configured && <span className="connection-note"><CircleHelp size={14}/> The notebook will open when its shelves are connected.</span>}</div>
}

function EssayCard({ essay, index, onClick }: { essay: Essay; index: number; onClick: () => void }) {
  return <button className={`essay-card essay-card-${index % 3}`} onClick={onClick}><div className="essay-card-top"><span>{essay.tags[0] ?? 'NOTES'}</span><span>{new Date(essay.published_at).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span></div><h3>{essay.title}</h3>{essay.subtitle && <p className="essay-subtitle">{essay.subtitle}</p>}<p className="essay-excerpt">{essay.excerpt}</p><div className="essay-card-bottom"><span>{essay.reading_minutes ?? 5} MIN READ</span><span className="card-arrow"><ArrowUpRight size={17}/></span></div></button>
}

function EssayReader({ essay, onBack }: { essay: Essay; onBack: () => void }) {
  return <article className="reader section-wrap"><button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back to the notebook</button><header className="reader-head"><p className="eyebrow">{essay.tags.join(' · ') || 'AN ESSAY'}</p><h1>{essay.title}</h1>{essay.subtitle && <p className="reader-subtitle">{essay.subtitle}</p>}<div className="reader-meta"><span>{new Date(essay.published_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}</span><span>·</span><span>{essay.reading_minutes ?? 5} MIN READ</span></div></header>{essay.excerpt && <p className="reader-excerpt">{essay.excerpt}</p>}<div className="reader-body">{essay.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div><div className="reader-end">✳ <span>END OF THIS THREAD</span> ✳</div><button className="text-link" onClick={onBack}>Return to the notebook <ArrowRight size={15}/></button></article>
}

export default App
