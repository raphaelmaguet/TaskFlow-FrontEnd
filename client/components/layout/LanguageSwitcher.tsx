import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGS } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  /** 'dropdown' = bouton + menu déroulant, 'inline' = drapeaux côte à côte */
  variant?: 'dropdown' | 'inline'
  className?: string
}

export default function LanguageSwitcher({ variant = 'dropdown', className }: LanguageSwitcherProps) {
  const { i18n } = useTranslation()
  const currentLang = SUPPORTED_LANGS.find((l) => l.code === i18n.language) ?? SUPPORTED_LANGS[0]

  if (variant === 'inline') {
    return (
      <div className={cn('flex items-center gap-1', className)}>
        {SUPPORTED_LANGS.map((lang) => (
          <button
            key={lang.code}
            onClick={() => i18n.changeLanguage(lang.code)}
            title={lang.label}
            className={cn(
              'text-sm px-2 py-1 rounded-md transition-colors',
              lang.code === i18n.language
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            )}
          >
            {lang.flag}
          </button>
        ))}
      </div>
    )
  }

  // Dropdown variant
  return (
    <div className={cn('relative group', className)}>
      <button
        className="flex items-center gap-1.5 text-sm px-2 py-1.5 rounded-md hover:bg-muted transition-colors"
        aria-label="Change language"
      >
        <span>{currentLang.flag}</span>
        <span className="hidden sm:inline text-xs text-muted-foreground">{currentLang.code.toUpperCase()}</span>
      </button>

      <div className="absolute right-0 top-full mt-1 w-36 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
        {SUPPORTED_LANGS.map((lang) => (
          <button
            key={lang.code}
            onClick={() => i18n.changeLanguage(lang.code)}
            className={cn(
              'w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors first:rounded-t-lg last:rounded-b-lg',
              lang.code === i18n.language && 'bg-primary/5 text-primary font-medium',
            )}
          >
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
