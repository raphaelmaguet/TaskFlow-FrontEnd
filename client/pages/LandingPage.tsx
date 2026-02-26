import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Check,
  Layout,
  Users,
  Clock,
  Zap,
  GripVertical,
  Bell,
  Shield,
  ArrowRight,
  ChevronRight,
  Star,
  Menu,
  X,
} from 'lucide-react'
import logoImg from '@/assets/Logo.png'

/* ─── Données statiques ──────────────────────────────────────────────────── */

const FEATURES = [
  {
    id: 'boards',
    tagline: 'Boards',
    title: "Visualisez vos projets d'un seul coup d'œil",
    description:
      'Créez des boards Kanban pour chacun de vos projets. Colonnes personnalisables, drag & drop fluide — organisez votre travail exactement comme vous le souhaitez.',
    bullets: [
      'Colonnes et cartes illimitées',
      'Drag & drop intuitif',
      'Labels colorés et deadlines',
    ],
    icon: Layout,
    color: '#6500FF',
    illustration: 'board',
  },
  {
    id: 'collaboration',
    tagline: 'Collaboration',
    title: 'Travaillez ensemble, en temps réel',
    description:
      'Invitez votre équipe et collaborez instantanément. Chaque modification est synchronisée en temps réel grâce à WebSocket — plus jamais de conflits.',
    bullets: [
      'Collaboration temps réel via WebSocket',
      'Invitations par email',
      'Assignation de tâches aux membres',
    ],
    icon: Users,
    color: '#FF00F4',
    illustration: 'collab',
  },
  {
    id: 'productivity',
    tagline: 'Productivité',
    title: 'Ne ratez plus aucune deadline',
    description:
      'Gardez le contrôle avec la vue calendrier, les notifications intelligentes et les deadlines visuelles. Restez productif sans effort.',
    bullets: [
      'Vue calendrier intégrée',
      'Notifications en temps réel',
      "Rappels d'échéances automatiques",
    ],
    icon: Clock,
    color: '#00C853',
    illustration: 'calendar',
  },
] as const

const USE_CASES = [
  {
    title: 'Gestion de projet',
    description: 'Planifiez, suivez et livrez vos projets avec des boards Kanban visuels.',
    icon: Layout,
  },
  {
    title: 'Travail en équipe',
    description: 'Assignez des tâches, communiquez et synchronisez votre équipe en temps réel.',
    icon: Users,
  },
  {
    title: 'Suivi des tâches',
    description: "Deadlines, labels, priorités — tout ce qu'il faut pour ne rien oublier.",
    icon: Clock,
  },
  {
    title: 'Workflow personnalisé',
    description: 'Configurez vos colonnes et créez le workflow qui correspond à votre façon de travailler.',
    icon: Zap,
  },
] as const

const STATS = [
  { value: '100%', label: 'Gratuit' },
  { value: '∞', label: 'Boards illimités' },
  { value: '<50ms', label: 'Sync temps réel' },
  { value: '24/7', label: 'Disponibilité' },
] as const

/* ─── Illustrations SVG inline ───────────────────────────────────────────── */

function BoardIllustration() {
  return (
    <svg viewBox="0 0 560 380" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
      {/* Background */}
      <rect width="560" height="380" rx="12" fill="#f8f6ff" />
      {/* Board header */}
      <rect x="0" y="0" width="560" height="52" rx="12" fill="#6500FF" />
      <rect x="20" y="16" width="100" height="20" rx="4" fill="white" opacity="0.3" />
      <circle cx="520" cy="26" r="14" fill="white" opacity="0.2" />
      <circle cx="488" cy="26" r="14" fill="white" opacity="0.2" />
      {/* Column 1: To Do */}
      <rect x="20" y="68" width="160" height="290" rx="8" fill="#EBECF0" />
      <rect x="36" y="84" width="80" height="12" rx="4" fill="#9ca3af" />
      <rect x="36" y="108" width="128" height="64" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="48" y="120" width="80" height="8" rx="3" fill="#374151" />
      <rect x="48" y="136" width="100" height="6" rx="3" fill="#d1d5db" />
      <rect x="48" y="150" width="50" height="14" rx="7" fill="#6500FF" opacity="0.15" />
      <rect x="36" y="184" width="128" height="48" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="48" y="196" width="90" height="8" rx="3" fill="#374151" />
      <rect x="48" y="212" width="60" height="6" rx="3" fill="#d1d5db" />
      <rect x="36" y="244" width="128" height="48" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="48" y="256" width="70" height="8" rx="3" fill="#374151" />
      <rect x="48" y="272" width="100" height="6" rx="3" fill="#d1d5db" />
      {/* Column 2: In Progress */}
      <rect x="200" y="68" width="160" height="290" rx="8" fill="#EBECF0" />
      <rect x="216" y="84" width="100" height="12" rx="4" fill="#9ca3af" />
      <rect x="216" y="108" width="128" height="72" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" stroke="#6500FF" strokeWidth="2" />
      <rect x="228" y="120" width="70" height="8" rx="3" fill="#374151" />
      <rect x="228" y="136" width="104" height="6" rx="3" fill="#d1d5db" />
      <rect x="228" y="152" width="50" height="14" rx="7" fill="#FF00F4" opacity="0.15" />
      <circle cx="320" cy="164" r="10" fill="#6500FF" opacity="0.2" />
      <rect x="216" y="192" width="128" height="48" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="228" y="204" width="90" height="8" rx="3" fill="#374151" />
      <rect x="228" y="220" width="60" height="6" rx="3" fill="#d1d5db" />
      {/* Column 3: Done */}
      <rect x="380" y="68" width="160" height="290" rx="8" fill="#EBECF0" />
      <rect x="396" y="84" width="60" height="12" rx="4" fill="#9ca3af" />
      <rect x="396" y="108" width="128" height="48" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="408" y="120" width="80" height="8" rx="3" fill="#374151" />
      <rect x="408" y="136" width="40" height="14" rx="7" fill="#00C853" opacity="0.2" />
      <rect x="396" y="168" width="128" height="48" rx="6" fill="white" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.08))" />
      <rect x="408" y="180" width="60" height="8" rx="3" fill="#374151" />
      <rect x="408" y="196" width="80" height="6" rx="3" fill="#d1d5db" />
    </svg>
  )
}

function CollabIllustration() {
  return (
    <svg viewBox="0 0 560 380" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
      <rect width="560" height="380" rx="12" fill="#fdf4ff" />
      {/* Center card */}
      <rect x="140" y="80" width="280" height="180" rx="12" fill="white" filter="drop-shadow(0 4px 16px rgba(0,0,0,0.08))" />
      <rect x="168" y="108" width="140" height="14" rx="4" fill="#1e1535" />
      <rect x="168" y="132" width="224" height="8" rx="3" fill="#d1d5db" />
      <rect x="168" y="148" width="180" height="8" rx="3" fill="#d1d5db" />
      <rect x="168" y="172" width="60" height="20" rx="10" fill="#FF00F4" opacity="0.15" />
      <rect x="236" y="172" width="60" height="20" rx="10" fill="#6500FF" opacity="0.15" />
      <rect x="168" y="212" width="224" height="28" rx="6" fill="#f3f4f6" />
      <rect x="180" y="222" width="100" height="8" rx="3" fill="#9ca3af" />
      {/* Avatar 1 — typing */}
      <circle cx="100" cy="140" r="28" fill="#6500FF" />
      <text x="100" y="146" textAnchor="middle" fill="white" fontSize="18" fontWeight="700" fontFamily="Inter,sans-serif">R</text>
      <line x1="128" y1="140" x2="140" y2="150" stroke="#6500FF" strokeWidth="2" strokeDasharray="4" />
      <rect x="56" y="176" width="88" height="24" rx="12" fill="#6500FF" />
      <text x="100" y="192" textAnchor="middle" fill="white" fontSize="10" fontWeight="600" fontFamily="Inter,sans-serif">En train d'écrire…</text>
      {/* Avatar 2 */}
      <circle cx="460" cy="120" r="28" fill="#FF00F4" />
      <text x="460" y="126" textAnchor="middle" fill="white" fontSize="18" fontWeight="700" fontFamily="Inter,sans-serif">M</text>
      <line x1="432" y1="130" x2="420" y2="140" stroke="#FF00F4" strokeWidth="2" strokeDasharray="4" />
      {/* Avatar 3 */}
      <circle cx="440" cy="260" r="24" fill="#00C853" />
      <text x="440" y="266" textAnchor="middle" fill="white" fontSize="16" fontWeight="700" fontFamily="Inter,sans-serif">S</text>
      <line x1="416" y1="252" x2="410" y2="244" stroke="#00C853" strokeWidth="2" strokeDasharray="4" />
      {/* Real-time indicator */}
      <circle cx="280" cy="320" r="6" fill="#00C853" />
      <text x="296" y="324" fill="#00C853" fontSize="12" fontWeight="600" fontFamily="Inter,sans-serif">Sync en temps réel</text>
    </svg>
  )
}

function CalendarIllustration() {
  return (
    <svg viewBox="0 0 560 380" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
      <rect width="560" height="380" rx="12" fill="#f0fdf4" />
      {/* Calendar frame */}
      <rect x="40" y="30" width="480" height="320" rx="10" fill="white" filter="drop-shadow(0 4px 16px rgba(0,0,0,0.06))" />
      {/* Month header */}
      <rect x="40" y="30" width="480" height="50" rx="10" fill="#f9fafb" />
      <rect x="220" y="47" width="120" height="16" rx="4" fill="#374151" />
      {/* Day labels */}
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
        <text key={i} x={80 + i * 66} y="100" textAnchor="middle" fill="#9ca3af" fontSize="12" fontWeight="600" fontFamily="Inter,sans-serif">{d}</text>
      ))}
      {/* Grid */}
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 7 }, (_, col) => {
          const day = row * 7 + col - 1
          if (day < 1 || day > 31) return null
          const x = 54 + col * 66
          const y = 112 + row * 46
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={y} width="52" height="38" rx="4" fill={day === 15 ? '#6500FF' : day === 22 ? '#FF00F4' : 'transparent'} opacity={day === 15 || day === 22 ? 0.1 : 1} />
              <text x={x + 8} y={y + 16} fill={day === 15 ? '#6500FF' : day === 22 ? '#FF00F4' : '#374151'} fontSize="12" fontWeight={day === 15 || day === 22 ? '700' : '500'} fontFamily="Inter,sans-serif">{day}</text>
              {day === 15 && <rect x={x + 4} y={y + 24} width="44" height="8" rx="4" fill="#6500FF" opacity="0.6" />}
              {day === 22 && <rect x={x + 4} y={y + 24} width="30" height="8" rx="4" fill="#FF00F4" opacity="0.6" />}
              {day === 8 && <rect x={x + 4} y={y + 24} width="20" height="8" rx="4" fill="#00C853" opacity="0.5" />}
            </g>
          )
        }),
      )}
    </svg>
  )
}

const ILLUSTRATION_MAP: Record<string, () => JSX.Element> = {
  board: BoardIllustration,
  collab: CollabIllustration,
  calendar: CalendarIllustration,
}

/* ─── Composant principal ────────────────────────────────────────────────── */

export default function LandingPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function handleGetStarted(e: React.FormEvent) {
    e.preventDefault()
    navigate(email ? `/signup?email=${encodeURIComponent(email)}` : '/signup')
  }

  return (
    <div className="min-h-screen flex flex-col text-[#1e1535]">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-[#e8e2f3]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group shrink-0">
              <img src={logoImg} alt="Laneo" className="h-8 w-auto rounded-lg" />
              <span className="font-bold text-xl tracking-tight text-[#1e1535] group-hover:text-[#6500FF] transition-colors">
                Laneo
              </span>
            </Link>
            <nav className="hidden lg:flex items-center gap-1">
              {['Fonctionnalités', "Cas d'usage", 'Tarifs'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(/['\s]/g, '-')}`}
                  className="text-[#6b6280] hover:text-[#6500FF] transition-colors text-sm font-medium px-3 py-2 rounded-md hover:bg-[#f0ecfa]"
                >
                  {item}
                </a>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="hidden sm:block font-medium text-[#6500FF] hover:text-[#5000cc] transition-colors text-sm px-4 py-2"
            >
              Se connecter
            </Link>
            <Link
              to="/signup"
              className="hidden sm:inline-flex bg-[#6500FF] hover:bg-[#5000cc] text-white font-semibold py-2 px-5 rounded-lg transition-colors text-sm"
            >
              Commencer gratuitement
            </Link>
            <button
              className="lg:hidden p-2 text-[#6b6280] hover:text-[#1e1535]"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#e8e2f3] bg-white px-4 py-4 space-y-2">
            {['Fonctionnalités', "Cas d'usage", 'Tarifs'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(/['\s]/g, '-')}`}
                className="block text-[#6b6280] hover:text-[#6500FF] text-sm font-medium py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item}
              </a>
            ))}
            <div className="pt-2 border-t border-[#e8e2f3] flex flex-col gap-2">
              <Link to="/login" className="text-[#6500FF] font-medium text-sm py-2">
                Se connecter
              </Link>
              <Link
                to="/signup"
                className="bg-[#6500FF] text-white font-semibold py-2.5 px-5 rounded-lg text-sm text-center"
              >
                Commencer gratuitement
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#f0ecfa] via-[#f8f6ff] to-white" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[#6500FF] opacity-[0.04] rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 lg:px-8 pt-16 md:pt-24 pb-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight text-[#1e1535] mb-6">
              Laneo rassemble toutes vos tâches,{' '}
              <span className="bg-gradient-to-r from-[#6500FF] to-[#FF00F4] bg-clip-text text-transparent">
                vos équipes et vos outils
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-[#6b6280] mb-10 max-w-2xl mx-auto leading-relaxed">
              Que vous gériez un projet d{"'"}équipe ou vos tâches personnelles, Laneo est l{"'"}outil Kanban simple et
              puissant qui s{"'"}adapte à votre façon de travailler. Inscrivez-vous — c{"'"}est gratuit.
            </p>

            {/* Email CTA form */}
            <form
              onSubmit={handleGetStarted}
              className="flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Votre adresse email"
                className="flex-1 w-full sm:w-auto px-4 py-3.5 rounded-lg border border-[#d5cde8] bg-white text-[#1e1535] placeholder:text-[#a09bb0] focus:outline-none focus:ring-2 focus:ring-[#6500FF] focus:border-transparent text-sm"
              />
              <button
                type="submit"
                className="w-full sm:w-auto bg-[#6500FF] hover:bg-[#5000cc] text-white font-semibold py-3.5 px-8 rounded-lg transition-colors text-sm whitespace-nowrap flex items-center justify-center gap-2"
              >
                C'est parti ! <ArrowRight size={16} />
              </button>
            </form>
          </div>

          {/* Hero product mockup */}
          <div className="mt-16 max-w-5xl mx-auto">
            <div className="rounded-xl overflow-hidden shadow-2xl shadow-[#6500FF]/10 border border-[#e8e2f3]">
              <BoardIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats banner ───────────────────────────────────────────────────── */}
      <section className="bg-white py-12 border-y border-[#e8e2f3]">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-3xl md:text-4xl font-extrabold text-[#6500FF] mb-1">{s.value}</div>
              <div className="text-sm text-[#6b6280] font-medium">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Feature sections (alternating) ─────────────────────────────────── */}
      <section id="fonctionnalités" className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-[#6500FF] font-semibold text-sm mb-2 tracking-wide uppercase">
              Fonctionnalités
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-[#1e1535] tracking-tight">
              Tout ce dont vous avez besoin{' '}
              <span className="bg-gradient-to-r from-[#6500FF] to-[#FF00F4] bg-clip-text text-transparent">
                pour réussir
              </span>
            </h2>
          </div>

          <div className="space-y-24 md:space-y-32">
            {FEATURES.map((f, i) => {
              const Illust = ILLUSTRATION_MAP[f.illustration]
              const isReversed = i % 2 === 1
              return (
                <div
                  key={f.id}
                  className={`flex flex-col ${isReversed ? 'lg:flex-row-reverse' : 'lg:flex-row'} gap-12 lg:gap-20 items-center`}
                >
                  {/* Text */}
                  <div className="lg:w-1/2 space-y-6">
                    <div
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: `${f.color}15`, color: f.color }}
                    >
                      <f.icon size={14} />
                      {f.tagline}
                    </div>
                    <h3 className="text-2xl md:text-3xl font-bold text-[#1e1535] leading-tight tracking-tight">
                      {f.title}
                    </h3>
                    <p className="text-[#6b6280] text-base leading-relaxed">{f.description}</p>
                    <ul className="space-y-3">
                      {f.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-3 text-sm text-[#374151]">
                          <div
                            className="mt-0.5 rounded-full p-0.5"
                            style={{ backgroundColor: `${f.color}20` }}
                          >
                            <Check size={12} style={{ color: f.color }} />
                          </div>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {/* Illustration */}
                  <div className="lg:w-1/2 w-full">
                    <div className="rounded-xl overflow-hidden shadow-lg border border-[#e8e2f3]">
                      <Illust />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Use cases ──────────────────────────────────────────────────────── */}
      <section id="cas-d-usage" className="py-20 md:py-28 bg-gradient-to-b from-[#f8f6ff] to-white">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-[#FF00F4] font-semibold text-sm mb-2 tracking-wide uppercase">
              Cas d'usage
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-[#1e1535] tracking-tight">
              Un outil conçu pour{' '}
              <span className="bg-gradient-to-r from-[#FF00F4] to-[#6500FF] bg-clip-text text-transparent">
                chaque équipe
              </span>
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {USE_CASES.map((uc) => (
              <div
                key={uc.title}
                className="group bg-white rounded-xl p-6 border border-[#e8e2f3] hover:border-[#6500FF]/30 hover:shadow-lg hover:shadow-[#6500FF]/5 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-lg bg-[#f0ecfa] flex items-center justify-center mb-4 group-hover:bg-[#6500FF] transition-colors">
                  <uc.icon size={22} className="text-[#6500FF] group-hover:text-white transition-colors" />
                </div>
                <h3 className="font-semibold text-[#1e1535] mb-2">{uc.title}</h3>
                <p className="text-sm text-[#6b6280] leading-relaxed">{uc.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Highlights strip ───────────────────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: GripVertical, title: 'Drag & Drop', desc: 'Déplacez vos cartes entre colonnes en un geste' },
            {
              icon: Bell,
              title: 'Notifications',
              desc: 'Restez informé de chaque changement en temps réel',
            },
            { icon: Shield, title: 'Sécurisé', desc: 'Authentification Supabase & données chiffrées' },
            { icon: Star, title: 'Open & Gratuit', desc: 'Toutes les fonctionnalités, sans limite' },
          ].map((h) => (
            <div key={h.title} className="text-center">
              <div className="w-12 h-12 rounded-xl bg-[#6500FF]/10 flex items-center justify-center mx-auto mb-3">
                <h.icon size={22} className="text-[#6500FF]" />
              </div>
              <h4 className="font-semibold text-[#1e1535] mb-1">{h.title}</h4>
              <p className="text-xs text-[#6b6280] leading-relaxed">{h.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────────────────────── */}
      <section id="tarifs" className="relative overflow-hidden py-24 md:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-[#6500FF] to-[#4a00b3]" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-80 h-80 bg-[#FF00F4] rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center px-4 lg:px-8">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight mb-6">
            Prêt à mieux organiser votre travail&nbsp;?
          </h2>
          <p className="text-lg text-white/80 mb-10 max-w-xl mx-auto leading-relaxed">
            Rejoignez Laneo dès maintenant — c'est gratuit, sans carte bancaire, et prêt en quelques secondes.
          </p>
          <form
            onSubmit={handleGetStarted}
            className="flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Votre adresse email"
              className="flex-1 w-full sm:w-auto px-4 py-3.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/40 focus:border-transparent text-sm backdrop-blur"
            />
            <button
              type="submit"
              className="w-full sm:w-auto bg-white hover:bg-gray-100 text-[#6500FF] font-semibold py-3.5 px-8 rounded-lg transition-colors text-sm whitespace-nowrap flex items-center justify-center gap-2"
            >
              Commencer gratuitement <ChevronRight size={16} />
            </button>
          </form>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="bg-[#1e1535] text-white/70">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-4">
                <img src={logoImg} alt="Laneo" className="h-8 w-auto rounded-lg" />
                <span className="font-bold text-lg text-white">Laneo</span>
              </Link>
              <p className="text-sm leading-relaxed text-white/50">
                L'outil Kanban simple et puissant pour organiser vos projets et collaborer en temps réel.
              </p>
            </div>

            {/* Produit */}
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Produit</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#fonctionnalités" className="hover:text-white transition-colors">Fonctionnalités</a></li>
                <li><a href="#cas-d-usage" className="hover:text-white transition-colors">Cas d'usage</a></li>
                <li><a href="#tarifs" className="hover:text-white transition-colors">Tarifs</a></li>
              </ul>
            </div>

            {/* Ressources */}
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Ressources</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Guide de démarrage</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Changelog</a></li>
              </ul>
            </div>

            {/* Légal */}
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Légal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Mentions légales</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Politique de confidentialité</a></li>
                <li><a href="#" className="hover:text-white transition-colors">CGU</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-white/40">© {new Date().getFullYear()} Laneo. Tous droits réservés.</p>
            <div className="flex items-center gap-4">
              <a href="#" className="text-white/40 hover:text-white transition-colors" aria-label="Twitter">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
              </a>
              <a href="#" className="text-white/40 hover:text-white transition-colors" aria-label="GitHub">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
