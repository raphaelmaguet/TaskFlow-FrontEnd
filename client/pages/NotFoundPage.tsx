import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 text-center">
      <h1 className="text-6xl font-bold text-muted-foreground">{t('notFound.title')}</h1>
      <p className="text-xl font-medium">{t('notFound.subtitle')}</p>
      <p className="text-muted-foreground text-sm">
        {t('notFound.message')}
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
      >
        {t('notFound.back')}
      </Link>
    </div>
  )
}
