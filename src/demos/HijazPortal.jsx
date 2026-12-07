import { useEffect, useRef, useState } from 'react'
import logo from '../assets/orgs/hijaz.webp'
import QrCode from './qr'
import './HijazPortal.css'

// A short, self-playing tour of the Markaz Al-Hijaz internal portal (markazalhijaz.org),
// in Indonesian like the real one: the dashboard in three languages, certificates issued
// from Excel, a QR scan that proves one is genuine, branded short links, the form builder
// and the activity history with roles and a recycle bin. The tabs jump to any part.
// Demo data only.

const STEP = 460 // ms per small step inside a scene
const SCENES = [
  { id: 'portal', tab: 'Portal', url: 'markazalhijaz.org/id/internal', steps: 9 },
  { id: 'cert', tab: 'Sertifikat', url: 'markazalhijaz.org/internal/sertifikat', steps: 10 },
  { id: 'verify', tab: 'Verifikasi', url: 'markazalhijaz.org/verify/7Q4K2M', steps: 9 },
  { id: 'link', tab: 'Tautan', url: 'markazalhijaz.org/internal/tautan', steps: 9 },
  { id: 'form', tab: 'Formulir', url: 'markazalhijaz.org/internal/formulir', steps: 9 },
  { id: 'log', tab: 'Riwayat', url: 'markazalhijaz.org/internal/riwayat', steps: 10 },
]

const TITLES = {
  id: ['Portal Internal', 'Pilih dasbor yang ingin dibuka.'],
  en: ['Internal portal', 'Choose a dashboard to open.'],
  ar: ['البوابة الداخلية', 'اختر لوحة التحكم.'],
}
const TILES = [
  ['Sertifikat', 'QR terverifikasi', '#24406f'],
  ['Formulir', 'Kuis & unggahan', '#5b84c4'],
  ['Tautan', 'QR berlogo', '#2c4f86'],
  ['Berita', 'Tiga bahasa', '#33496f'],
  ['Donasi', 'Detail donatur', '#3f7f7a'],
  ['Kontrol Akses', 'Peran admin', '#6b5bb5'],
]

function Portal({ s }) {
  const lang = s < 3 ? 'id' : s < 6 ? 'en' : 'ar'
  const [title, sub] = TITLES[lang]
  return (
    <div className="hp-portal">
      <div className="hp-hero" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang}>
        <strong key={lang}>{title}</strong>
        <span key={`${lang}s`}>{sub}</span>
      </div>
      <div className="hp-langs">
        {['id', 'en', 'ar'].map((l) => <i key={l} className={l === lang ? 'on' : ''}>{l.toUpperCase()}</i>)}
      </div>
      <div className="hp-tiles">
        {TILES.map(([name, note, color], i) => (
          <div key={name} className={`hp-tile ${s >= 7 && i === 0 ? 'picked' : ''}`} style={{ '--d': `${i * 70}ms` }}>
            <b style={{ background: color }} />
            <strong>{name}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>
    </div>
  )
}

const ROWS = [['Aisyah Putri', 'Bahasa Arab Dasar'], ['Budi Santoso', 'Bahasa Arab Dasar'], ['Citra Lestari', 'Bahasa Arab Lanjut'], ['Dimas Pratama', 'Bahasa Arab Lanjut']]

function Cert({ s }) {
  const made = Math.min(120, Math.max(0, (s - 1) * 24))
  return (
    <div className="hp-cert">
      <div className="hp-sheet">
        <div className="hp-sheet-head"><span>peserta.xlsx</span><em>120 baris</em></div>
        {ROWS.map(([n, p], i) => (
          <div key={n} className={`hp-row ${s >= 1 && s - 1 >= i ? 'done' : ''}`}><span>{n}</span><span>{p}</span></div>
        ))}
      </div>
      <div className="hp-arrow" aria-hidden="true">→</div>
      <div className="hp-out">
        <p className="hp-count"><strong>{made}</strong> sertifikat dibuat</p>
        <div className="hp-bar"><i style={{ width: `${(made / 120) * 100}%` }} /></div>
        <div className={`hp-mini ${s >= 6 ? 'show' : ''}`}>
          <p className="hp-mini-org">Markaz Al-Hijaz</p>
          <p className="hp-mini-title">Sertifikat</p>
          <p className="hp-mini-name">Aisyah Putri</p>
          <div className="hp-mini-foot">
            <span className="hp-ok">✓ Tanda tangan</span>
            <span className="hp-ok">✓ Stempel</span>
            <QrCode className="hp-mini-qr" />
          </div>
        </div>
      </div>
    </div>
  )
}

function Verify({ s }) {
  const ok = s >= 4
  return (
    <div className="hp-verify">
      <div className="hp-phone">
        {!ok ? (
          <div className="hp-cam">
            <p>Arahkan ke kode QR</p>
            <div className={`hp-finder ${s >= 2 ? 'locked' : ''}`}>
              <QrCode className="hp-qr-big" />
              <span className="hp-beam" />
            </div>
          </div>
        ) : (
          <div className="hp-genuine">
            <div className="hp-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
            <strong>Sertifikat Asli</strong>
            <small>Terverifikasi · Markaz Al-Hijaz</small>
            <dl>
              <dt>Nama</dt><dd>Aisyah Putri</dd>
              <dt>Program</dt><dd>Bahasa Arab Dasar</dd>
              <dt>Kode</dt><dd>7Q4K2M</dd>
            </dl>
          </div>
        )}
      </div>
      <p className="hp-side">Siapa pun bisa memindai QR di sertifikat cetak.<br />Datanya dicek langsung dari database.</p>
    </div>
  )
}

const SLUG = 'daftar-2027'
const BARS = [3, 5, 4, 7, 6, 9, 8]

function Link({ s }) {
  const typed = SLUG.slice(0, Math.min(SLUG.length, s * 3))
  const clicks = Math.max(0, (s - 3) * 87)
  return (
    <div className="hp-link">
      <div className="hp-input"><span>markazalhijaz.org/s/</span><b>{typed}</b><i className="hp-caret" /></div>
      <div className="hp-link-body">
        <div className={`hp-qr-card ${s >= 3 ? 'show' : ''}`}>
          <QrCode className="hp-qr-logo" logo={logo} />
          <small>QR dengan logo · siap cetak</small>
        </div>
        <div className="hp-stats">
          <p><strong>{clicks}</strong> klik</p>
          <div className="hp-bars">
            {BARS.map((h, i) => <i key={i} style={{ height: s >= 4 ? `${h * 10}%` : '4%', transitionDelay: `${i * 60}ms` }} />)}
          </div>
          <small>7 hari terakhir</small>
        </div>
      </div>
    </div>
  )
}

const FIELDS = [
  ['Nama lengkap', 'text'],
  ['Arti كِتَابٌ ?', 'quiz'],
  ['Unggah KTP', 'file'],
]

function Form({ s }) {
  return (
    <div className="hp-form">
      <div className="hp-form-card">
        <p className="hp-form-title">Pendaftaran Kelas Bahasa Arab</p>
        {FIELDS.map(([label, kind], i) => (
          <div key={label} className={`hp-field ${s >= i + 1 ? 'show' : ''}`}>
            <label>{label}</label>
            {kind === 'text' && <span className="hp-box">Aisyah Putri</span>}
            {kind === 'quiz' && <span className="hp-opts"><i className={s >= 5 ? 'right' : ''}>Buku</i><i>Pena</i></span>}
            {kind === 'file' && <span className="hp-box hp-file">ktp.jpg · 240 KB ✓</span>}
          </div>
        ))}
      </div>
      <div className={`hp-pdf ${s >= 6 ? 'show' : ''}`}>
        <b>PDF</b>
        <div><strong>Jawaban siap dicetak</strong><small>Skor kuis 1/1 · berkas terlampir</small></div>
      </div>
    </div>
  )
}

const LOG = [
  ['Admin', 'menerbitkan 120 sertifikat', 'baru saja'],
  ['Editor', 'memperbarui berita “Wisuda 2026”', '2 mnt'],
  ['Editor', 'menghapus formulir lama', '5 mnt'],
]

function Log({ s }) {
  const restored = s >= 6
  return (
    <div className="hp-log">
      <div className="hp-roles">
        <span>Kontrol akses</span>
        <i className="r-admin">Admin</i><i className="r-editor">Editor</i><i className="r-view">Peninjau</i>
      </div>
      <ul>
        {LOG.map(([who, what, when], i) => (
          <li key={what} className={`${s >= i + 1 ? 'show' : ''} ${i === 2 && restored ? 'restored' : ''}`}>
            <i className={who === 'Admin' ? 'r-admin' : 'r-editor'}>{who}</i>
            <span>{i === 2 && restored ? 'memulihkan formulir dari “Baru dihapus”' : what}</span>
            <em>{when}</em>
          </li>
        ))}
      </ul>
      <p className={`hp-bin ${s >= 4 ? 'show' : ''}`}>🗑 Baru dihapus: semua yang dihapus bisa dipulihkan</p>
    </div>
  )
}

const VIEWS = { portal: Portal, cert: Cert, verify: Verify, link: Link, form: Form, log: Log }

export default function HijazPortal() {
  const box = useRef(null)
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [scene, setScene] = useState(0)
  const [step, setStep] = useState(still ? 99 : 0)
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.3 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (still || !onScreen) return undefined
    const id = setTimeout(() => {
      if (step + 1 >= SCENES[scene].steps) {
        setScene((n) => (n + 1) % SCENES.length)
        setStep(0)
      } else setStep(step + 1)
    }, STEP)
    return () => clearTimeout(id)
  }, [scene, step, still, onScreen])

  const go = (i) => {
    setScene(i)
    setStep(still ? 99 : 0)
  }
  const { id, url } = SCENES[scene]
  const View = VIEWS[id]

  return (
    <div ref={box} className="hp" lang="id">
      <div className="hp-chrome">
        <span /><span /><span />
        <em key={url}>{url}</em>
      </div>
      <div className="hp-top">
        <img src={logo} alt="" />
        <div><strong>Markaz Al-Hijaz</strong><small>Portal internal</small></div>
      </div>
      <div className="hp-stage" aria-live="polite">
        <div className="hp-scene" key={id}>
          <View s={step} />
        </div>
      </div>
      <nav className="hp-tabs" aria-label="Bagian portal">
        {SCENES.map((sc, i) => (
          <button key={sc.id} type="button" className={i === scene ? 'on' : ''} onClick={() => go(i)} aria-pressed={i === scene}>
            {sc.tab}
            {i === scene && !still && <i style={{ animationDuration: `${sc.steps * STEP}ms` }} />}
          </button>
        ))}
      </nav>
    </div>
  )
}
