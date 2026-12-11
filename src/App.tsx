import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, Feather, Sun, Type, X } from 'lucide-react'
import { type Essay, fetchEssays, isSupabaseConfigured } from './lib/essays'
import Publisher from './Publisher'
import demoImage from './assets/demo-post.svg'
import { renderMarkdown } from './lib/markdown'

type Theme = 'paper' | 'sage' | 'night'
type View = 'home' | 'essay'

const demoEssay: Essay = {
  id: 'local-demo', slug: 'a-minute-with-a-snail', title: 'A minute with a snail',
  subtitle: 'A sample post for checking the reading layout',
  excerpt: 'A clearly marked demo piece, with a sample illustration, visible only while running the site locally.',
  body: 'This is sample writing to help preview how a post looks on The Laboratory. It is not Aadi’s writing and will not appear on the live website.\n\nThe picture is also a local demo asset. Replace both with your own words and image when you publish your first piece.',
  published_at: '2026-01-01T12:00:00.000Z', reading_minutes: 1, tags: ['LOCAL DEMO'], featured: false,
  image_url: demoImage, image_alt: 'A small snail beneath layered hills and a pale sun, drawn as a sample illustration.',
}

function App() {
  const [essays, setEssays] = useState<Essay[]>([])
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState(false)
  const [view, setView] = useState<View>('home')
  const [selectedEssay, setSelectedEssay] = useState<Essay | null>(null)
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('lab-theme') as Theme) || 'paper')
  const [fontScale, setFontScale] = useState(() => Number(localStorage.getItem('lab-font-scale') || 1))
  const [showReadingTools, setShowReadingTools] = useState(false)

  useEffect(() => { fetchEssays().then(setEssays).catch(() => setConnectionError(true)).finally(() => setLoading(false)) }, [])
  useEffect(() => {
    const followHistory = () => {
      const slug = window.location.pathname.match(/^\/essay\/([^/]+)\/?$/)?.[1]
      const available = import.meta.env.DEV ? [demoEssay, ...essays] : essays
      const essay = slug ? available.find((item) => item.slug === decodeURIComponent(slug)) : null
      setSelectedEssay(essay ?? null)
      setView(essay ? 'essay' : 'home')
    }
    followHistory()
    window.addEventListener('popstate', followHistory)
    return () => window.removeEventListener('popstate', followHistory)
  }, [essays])
  useEffect(() => { localStorage.setItem('lab-theme', theme) }, [theme])
  useEffect(() => { localStorage.setItem('lab-font-scale', String(fontScale)) }, [fontScale])

  if (window.location.pathname.replace(/\/$/, '') === '/studio') return <Publisher/>

  const visibleEssays = import.meta.env.DEV ? [demoEssay, ...essays] : essays

  function openEssay(essay: Essay) {
    window.history.pushState(null, '', `/essay/${encodeURIComponent(essay.slug)}`)
    setSelectedEssay(essay); setView('essay'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function resetHome() {
    if (window.location.pathname !== '/') window.history.pushState(null, '', '/')
    setView('home'); setSelectedEssay(null); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return <div className={`site theme-${theme}`} style={{ '--reading-scale': fontScale } as CSSProperties}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="topbar">
      <button className="brand" onClick={resetHome} aria-label="The Laboratory by Aadi, home">
        <span className="brand-mark" aria-hidden="true"><Feather size={19} strokeWidth={1.55} /></span>
        <span className="brand-copy"><strong>The Laboratory</strong><small>BY AADI</small></span>
      </button>
      <nav className="top-nav" aria-label="Main navigation"><button className={`nav-link ${view === 'home' ? 'active' : ''}`} onClick={resetHome}>Writing</button><a className="nav-link" href={view === 'essay' ? '/#about' : '#about'}>About</a></nav>
      <button className={`tool-toggle ${showReadingTools ? 'selected' : ''}`} onClick={() => setShowReadingTools(!showReadingTools)} aria-expanded={showReadingTools} aria-label="Reading preferences"><Sun size={16}/><span>Reading comfort</span></button>
    </header>

    {showReadingTools && <aside className="reading-panel" aria-label="Reading preferences">
      <div className="panel-heading"><span><Sun size={16}/> Reading comfort</span><button className="icon-button" onClick={() => setShowReadingTools(false)} aria-label="Close reading preferences"><X size={16}/></button></div>
      <div className="panel-row"><span>Page color</span><div className="swatches" role="group" aria-label="Page color">
        {(['paper', 'sage', 'night'] as Theme[]).map((choice) => <button key={choice} onClick={() => setTheme(choice)} className={`swatch swatch-${choice} ${theme === choice ? 'chosen' : ''}`} aria-label={`${choice} page color`} aria-pressed={theme === choice}>{theme === choice && <Check size={13}/>}</button>)}
      </div></div>
      <div className="panel-row"><span>Text size</span><div className="size-control"><button onClick={() => setFontScale(Math.max(.9, +(fontScale - .1).toFixed(1)))} aria-label="Decrease text size">−</button><Type size={16}/><button onClick={() => setFontScale(Math.min(1.2, +(fontScale + .1).toFixed(1)))} aria-label="Increase text size">+</button></div></div>
    </aside>}

    <main id="main">{view === 'essay' && selectedEssay ? <EssayReader essay={selectedEssay} onBack={resetHome}/> : <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="eyebrow">WRITING BY AADI</p><h1 id="hero-title">The<br/><em>Laboratory.</em></h1><p className="hero-description">Essays and notes.</p></div>
        <div className="hero-art" aria-hidden="true"><span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/><span className="art-sun"/><Feather className="art-feather" size={47} strokeWidth={0.8}/><span className="art-caption">AADI · WRITING</span></div>
        <a className="hero-scroll" href="#writing">Browse writing <ArrowRight size={15}/></a>
      </section>

      <section id="writing" className="library section-wrap" aria-labelledby="library-title">
        <div className="library-heading"><div><p className="eyebrow">NOTEBOOK</p><h2 id="library-title">Writing</h2></div><span className="essay-count">{visibleEssays.length.toString().padStart(2, '0')} {visibleEssays.length === 1 ? 'PIECE' : 'PIECES'}</span></div>
        {loading ? <div className="loading-state" aria-live="polite">Loading writing…</div> : visibleEssays.length ? <div className="essay-grid">{visibleEssays.map((essay, index) => <EssayCard key={essay.id} essay={essay} index={index} onClick={() => openEssay(essay)}/>)}</div> : <div className="empty-state"><BookOpen size={20}/><h3>{connectionError ? 'Writing is temporarily unavailable.' : 'No published writing yet.'}</h3>{connectionError && <p>Please try again later.</p>}{!isSupabaseConfigured && <span className="connection-note">Writing will appear here when the notebook is connected.</span>}</div>}
      </section>

      <section className="about section-wrap" id="about"><div className="about-mark"><Feather size={21} strokeWidth={1.4}/></div><div><p className="eyebrow">ABOUT AADI</p><h2>I want to write about the things we take for granted and forget are special.</h2><p className="about-text">I made The Laboratory as a place to experiment with new ideas and methods of life.</p><p className="about-credit">The website was made using ChatGPT. All the writing and pictures are my original work. AI was not involved in creating them.</p></div><a className="about-link" href="#main">Back to the top <ArrowUpRight size={15}/></a></section>
    </>}</main>
    <footer className="footer"><button className="footer-brand" onClick={resetHome}>The Laboratory <span>by Aadi</span></button><nav aria-label="Footer navigation"><a href={view === 'essay' ? '/#writing' : '#writing'}>Writing</a><a href={view === 'essay' ? '/#about' : '#about'}>About</a><button onClick={() => { setShowReadingTools(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Reading comfort <Type size={13}/></button></nav><span className="footer-copy">© {new Date().getFullYear()} AADI</span></footer>
  </div>
}

function EssayCard({ essay, index, onClick }: { essay: Essay; index: number; onClick: () => void }) {
  return <button className={`essay-card essay-card-${index % 3}`} onClick={onClick}><div className="essay-card-top"><span>{essay.id === 'local-demo' ? 'LOCAL DEMO · NOT PUBLISHED' : essay.tags[0] ?? 'WRITING'}</span><span>{new Date(essay.published_at).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span></div>{essay.image_url && <img className="essay-card-image" src={essay.image_url} alt=""/>}<h3>{essay.title}</h3>{essay.subtitle && <p className="essay-subtitle">{essay.subtitle}</p>}<p className="essay-excerpt">{essay.excerpt}</p><div className="essay-card-bottom"><span>{essay.reading_minutes ?? 5} MIN READ</span><span className="card-arrow"><ArrowUpRight size={17}/></span></div></button>
}

function EssayReader({ essay, onBack }: { essay: Essay; onBack: () => void }) {
  return <article className="reader section-wrap"><button className="back-link" onClick={onBack}><ArrowLeft size={16}/> All writing</button><header className="reader-head">{essay.id === 'local-demo' && <p className="demo-banner">LOCAL DEMO · NOT PUBLISHED</p>}<p className="eyebrow">{essay.id === 'local-demo' ? 'SAMPLE POST' : essay.tags.join(' · ') || 'WRITING'}</p><h1>{essay.title}</h1>{essay.subtitle && <p className="reader-subtitle">{essay.subtitle}</p>}<div className="reader-meta"><span>{new Date(essay.published_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}</span><span>·</span><span>{essay.reading_minutes ?? 5} MIN READ</span></div></header>{essay.image_url && <figure className="reader-figure"><img src={essay.image_url} alt={essay.image_alt ?? ''}/>{essay.id === 'local-demo' && <figcaption>Sample illustration for local preview</figcaption>}</figure>}{essay.excerpt && <p className="reader-excerpt">{essay.excerpt}</p>}<div className="reader-body">{renderMarkdown(essay.body)}</div><div className="reader-end">✳ <span>END</span> ✳</div><button className="text-link" onClick={onBack}>All writing <ArrowRight size={15}/></button></article>
}

export default App
