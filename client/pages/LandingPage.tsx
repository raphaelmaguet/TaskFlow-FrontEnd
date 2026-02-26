import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import logoImg from '@/assets/Logo.png'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f8f6ff] flex flex-col text-[#1e1535]">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="border-b border-[#e8e2f3]">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center gap-2 group">
              <img src={logoImg} alt="Laneo" className="h-9 w-auto rounded-lg" />
              <span className="font-bold text-2xl tracking-tight text-[#1e1535] group-hover:text-[#6500FF] transition-colors">
                Laneo
              </span>
            </Link>
            <nav className="hidden lg:flex items-center space-x-6">
              {['Features', 'Solutions', 'Plans', 'Pricing', 'Resources'].map((item) => (
                <button
                  key={item}
                  className="text-[#6b6280] hover:text-[#6500FF] transition-colors text-sm font-medium"
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center space-x-4">
            <Link
              to="/login"
              className="hidden sm:block font-medium text-[#6500FF] hover:text-[#5000cc] transition-colors text-sm"
            >
              Se connecter
            </Link>
            <Link
              to="/signup"
              className="bg-[#6500FF] hover:bg-[#5000cc] text-white font-semibold py-2.5 px-6 rounded transition-colors text-sm whitespace-nowrap"
            >
              Commencer gratuitement
            </Link>
          </div>
        </div>
      </header>

      {/* ── Cookie banner ─────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-[#e8e2f3] py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <p className="text-sm text-[#1e1535] pr-4">
            Nous utilisons des cookies pour améliorer votre expérience.{' '}
            <a href="#" className="text-[#6500FF] hover:underline">
              En savoir plus
            </a>
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <button className="px-3 py-1.5 border border-[#e8e2f3] rounded text-[#1e1535] hover:bg-[#f0ecfa] transition-colors bg-white font-medium text-sm">
              Nécessaires uniquement
            </button>
            <button className="px-3 py-1.5 bg-[#f0ecfa] text-[#1e1535] rounded hover:opacity-90 transition-colors flex items-center gap-1 font-medium border border-transparent text-sm">
              <Check size={16} />
              Tout accepter
            </button>
          </div>
        </div>
      </div>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <main className="flex-grow flex flex-col relative w-full">
        <div className="relative z-10 flex flex-col lg:flex-row max-w-7xl mx-auto w-full px-4 lg:px-6 pt-16 lg:pt-32 pb-20 items-center lg:items-start">
          {/* Texte gauche */}
          <div className="lg:w-1/2 w-full text-center lg:text-left mb-12 lg:mb-0 lg:pr-12">
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6 tracking-tight text-[#1e1535]">
              Organisez vos projets,<br className="hidden md:block" /> collaborez en temps réel
            </h1>
            <p className="text-xl text-[#6b6280] mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              Laneo est un outil Kanban simple et puissant — boards, colonnes, cartes, drag & drop, deadlines, et
              collaboration en temps réel.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <Link
                to="/signup"
                className="bg-[#6500FF] hover:bg-[#5000cc] text-white font-semibold text-lg py-3 px-8 rounded shadow-sm hover:shadow-md transition-all w-full sm:w-auto text-center"
              >
                Créer un compte gratuit
              </Link>
            </div>
            <div className="mt-6">
              <Link to="/login" className="text-[#6500FF] hover:underline font-medium text-sm">
                Déjà un compte ? Se connecter
              </Link>
            </div>
          </div>

          {/* Illustration droite */}
          <div className="lg:w-1/2 w-full flex justify-center lg:justify-end">
            <div className="relative w-full max-w-lg">
              <svg className="w-full h-auto drop-shadow-xl" viewBox="0 0 600 500" xmlns="http://www.w3.org/2000/svg">
                <circle cx="300" cy="250" fill="#EDE6FF" r="200" opacity="0.5" />
                <g transform="translate(100, 150)">
                  <rect fill="white" height="140" rx="8" width="220" x="0" y="0" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.05))" />
                  <rect fill="#EBECF0" height="10" rx="4" width="100" x="20" y="20" />
                  <rect fill="#F4F5F7" height="6" rx="3" width="180" x="20" y="40" />
                  <rect fill="#F4F5F7" height="6" rx="3" width="180" x="20" y="55" />
                  <rect fill="#6500FF" height="40" opacity="0.1" rx="4" width="180" x="20" y="80" />
                  <path d="M25 110 L50 90 L80 105 L110 85 L140 95 L180 85" fill="none" stroke="#6500FF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </g>
                <g transform="translate(280, 80)">
                  <rect fill="white" height="220" rx="8" width="160" x="0" y="0" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.05))" />
                  <rect fill="#FF00F4" height="50" opacity="0.12" rx="8" width="160" x="0" y="0" />
                  <rect fill="#EBECF0" height="12" rx="4" width="120" x="20" y="70" />
                  <rect fill="#6500FF" height="80" opacity="0.1" rx="4" width="120" x="20" y="100" />
                  <rect fill="white" height="20" opacity="0.5" rx="2" width="40" x="35" y="115" />
                  <rect fill="white" height="20" opacity="0.5" rx="2" width="40" x="85" y="115" />
                  <rect fill="white" height="20" opacity="0.5" rx="2" width="90" x="35" y="145" />
                </g>
                <g transform="translate(50, 320)">
                  <rect fill="white" height="100" rx="8" width="180" x="0" y="0" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.05))" />
                  <circle cx="30" cy="30" fill="#FF00F4" opacity="0.15" r="10" />
                  <rect fill="#EBECF0" height="10" rx="4" width="100" x="50" y="25" />
                  <rect fill="#F4F5F7" height="8" rx="4" width="140" x="20" y="60" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
