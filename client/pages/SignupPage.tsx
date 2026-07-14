import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { ID, OAuthProvider } from 'appwrite'
import { account } from '@/lib/appwrite'
import { useAuth } from '@/lib/authContext'
import { cn } from '@/lib/utils'
import logoImg from '@/assets/Logo.png'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'

export default function SignupPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { establishSession } = useAuth()
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [appleLoading, setAppleLoading] = useState(false)

  const SignupSchema = z
    .object({
      email: z.string().email(t('signup.invalidEmail')),
      password: z.string().min(8, t('signup.minPassword')),
      confirm: z.string().min(1, t('signup.confirmRequired')),
    })
    .refine((d) => d.password === d.confirm, {
      message: t('signup.passwordMismatch'),
      path: ['confirm'],
    })

  type SignupForm = z.infer<typeof SignupSchema>

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<SignupForm>({
    resolver: zodResolver(SignupSchema),
    defaultValues: {
      email: searchParams.get('email') ?? '',
    },
  })

  async function onSubmit(data: SignupForm) {
    setLoading(true)
    try {
      await account.create(ID.unique(), data.email, data.password)
      await account.createEmailPasswordSession(data.email, data.password)
      await establishSession()

      const redirect = searchParams.get('redirect')
      navigate(redirect ? decodeURIComponent(redirect) : '/dashboard', { replace: true })
    } catch (err) {
      const code = (err as { code?: number; type?: string })?.code
      const type = (err as { code?: number; type?: string })?.type
      if (code === 409 || type === 'user_already_exists') {
        setError('email', { message: t('signup.emailTaken') })
      } else {
        toast.error((err as { message?: string })?.message ?? t('signup.networkError'))
      }
    } finally {
      setLoading(false)
    }
  }

  function handleGoogleSignup() {
    setGoogleLoading(true)
    try {
      const redirect = searchParams.get('redirect')
      const target = redirect ? decodeURIComponent(redirect) : '/dashboard'
      const successUrl = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(target)}`
      const failureUrl = `${window.location.origin}/signup`
      account.createOAuth2Session(OAuthProvider.Google, successUrl, failureUrl)
    } catch {
      toast.error(t('signup.googleError'))
      setGoogleLoading(false)
    }
  }

  function handleAppleSignup() {
    setAppleLoading(true)
    try {
      const redirect = searchParams.get('redirect')
      const target = redirect ? decodeURIComponent(redirect) : '/dashboard'
      const successUrl = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(target)}`
      const failureUrl = `${window.location.origin}/signup`
      account.createOAuth2Session(OAuthProvider.Apple, successUrl, failureUrl)
    } catch {
      toast.error(t('signup.appleError'))
      setAppleLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-8 bg-background">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex flex-col items-center gap-2">
            <img src={logoImg} alt="Laneo" className="h-12 w-auto rounded-lg" />
            <span className="font-bold text-2xl text-primary">Laneo</span>
          </Link>
          <p className="text-muted-foreground text-sm mt-1">{t('signup.tagline')}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Apple OAuth */}
          <button
            type="button"
            onClick={handleAppleSignup}
            disabled={appleLoading}
            className="w-full flex items-center justify-center gap-3 rounded-md border bg-card px-4 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.29-.03-.015-.06-.045-.226-.045-.4 0-1.13.565-2.244 1.19-2.99.75-.9 2.06-1.6 3.06-1.64.017.114.05.303.05.406l.199-.006zm4.565 15.71c-.03.06-.463 1.58-1.518 3.12-.925 1.35-1.9 2.7-3.43 2.73-1.5.03-1.99-.89-3.71-.89-1.72 0-2.26.87-3.68.92-1.47.05-2.59-1.46-3.52-2.8-1.9-2.75-3.37-7.79-1.41-11.19.97-1.68 2.71-2.75 4.6-2.78 1.44-.03 2.79.97 3.67.97.87 0 2.5-1.2 4.22-1.02.72.03 2.73.29 4.02 2.2-.104.065-2.4 1.4-2.37 4.18.033 3.32 2.92 4.42 2.95 4.44z" />
            </svg>
            {appleLoading ? t('signup.appleLoading') : t('signup.appleButton')}
          </button>

          {/* Google OAuth */}
          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 rounded-md border bg-card px-4 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            {googleLoading ? t('signup.googleLoading') : t('signup.googleButton')}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">{t('signup.or')}</span>
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">
              {t('signup.email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              {...register('email')}
              className={cn(
                'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                errors.email && 'border-destructive focus:ring-destructive'
              )}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">
              {t('signup.password')}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              className={cn(
                'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                errors.password && 'border-destructive focus:ring-destructive'
              )}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          {/* Confirm */}
          <div className="space-y-1">
            <label htmlFor="confirm" className="text-sm font-medium">
              {t('signup.confirmPassword')}
            </label>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              {...register('confirm')}
              className={cn(
                'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                errors.confirm && 'border-destructive focus:ring-destructive'
              )}
            />
            {errors.confirm && (
              <p className="text-xs text-destructive">{errors.confirm.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? t('signup.submitting') : t('signup.submit')}
          </button>
        </form>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t('signup.hasAccount')}{' '}
            <Link to="/login" className="text-primary hover:underline">
              {t('signup.login')}
            </Link>
          </p>
          <LanguageSwitcher variant="inline" />
        </div>
      </div>
    </div>
  )
}
