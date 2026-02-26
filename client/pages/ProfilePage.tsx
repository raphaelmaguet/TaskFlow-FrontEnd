import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera, User, Mail, Calendar, Crown } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/authContext'
import api from '@/lib/api'
import type { UserDTO } from '@/types/api'

const ProfileSchema = z.object({
  name: z.string().min(1, 'Le nom est requis').max(100),
  avatarUrl: z.string().url('URL invalide').max(2000).optional().or(z.literal('')),
})

type ProfileForm = z.infer<typeof ProfileSchema>

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [saving, setSaving] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatarUrl)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      name: user?.name ?? '',
      avatarUrl: user?.avatarUrl ?? '',
    },
  })

  const watchedAvatar = watch('avatarUrl')

  async function onSubmit(data: ProfileForm) {
    setSaving(true)
    try {
      await api.patch('/api/users/me', {
        name: data.name,
        avatarUrl: data.avatarUrl || null,
      })
      await refreshUser()
      toast.success('Profil mis à jour')
    } catch {
      toast.error('Impossible de mettre à jour le profil')
    } finally {
      setSaving(false)
    }
  }

  function handleAvatarUrlBlur() {
    const url = watchedAvatar
    if (url && url.startsWith('http')) {
      setAvatarPreview(url)
    } else {
      setAvatarPreview(undefined)
    }
  }

  if (!user) return null

  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const memberSince = new Date(user.createdAt).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto py-10 px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Mon profil</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gérez vos informations personnelles
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Avatar Section */}
          <div className="flex items-center gap-6">
            <div className="relative">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Avatar"
                  className="w-24 h-24 rounded-full object-cover border-4 border-border shadow-md"
                  onError={() => setAvatarPreview(undefined)}
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/15 border-4 border-border shadow-md flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary">{initials}</span>
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-md">
                <Camera className="h-4 w-4 text-primary-foreground" />
              </div>
            </div>
            <div>
              <h2 className="text-lg font-semibold">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Crown className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400 capitalize">
                  {user.subscriptionTier}
                </span>
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-5 bg-card border border-border rounded-xl p-6">
            {/* Name */}
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                Nom complet
              </label>
              <input
                id="profile-name"
                type="text"
                {...register('name')}
                className={cn(
                  'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                  errors.name && 'border-destructive'
                )}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            {/* Email (read-only) */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                Adresse e-mail
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
              />
              <p className="text-xs text-muted-foreground">
                L'adresse e-mail est gérée par votre fournisseur d'authentification
              </p>
            </div>

            {/* Avatar URL */}
            <div className="space-y-1.5">
              <label htmlFor="profile-avatar" className="text-sm font-medium flex items-center gap-2">
                <Camera className="h-4 w-4 text-muted-foreground" />
                URL de l'avatar
              </label>
              <input
                id="profile-avatar"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                {...register('avatarUrl')}
                onBlur={handleAvatarUrlBlur}
                className={cn(
                  'w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
                  errors.avatarUrl && 'border-destructive'
                )}
              />
              {errors.avatarUrl && (
                <p className="text-xs text-destructive">{errors.avatarUrl.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Collez l'URL d'une image pour personnaliser votre avatar
              </p>
            </div>
          </div>

          {/* Info Card */}
          <div className="bg-muted/50 border border-border rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-semibold">Informations du compte</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Membre depuis</p>
                <p className="font-medium flex items-center gap-1.5 mt-0.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {memberSince}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Abonnement</p>
                <p className="font-medium capitalize mt-0.5">{user.subscriptionTier}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Statut</p>
                <p className="font-medium mt-0.5 flex items-center gap-1.5">
                  <span className={cn(
                    'w-2 h-2 rounded-full',
                    user.isActive ? 'bg-emerald-500' : 'bg-red-500'
                  )} />
                  {user.isActive ? 'Actif' : 'Inactif'}
                </p>
              </div>
              {user.isAdmin && (
                <div>
                  <p className="text-muted-foreground">Rôle</p>
                  <p className="font-medium mt-0.5">Administrateur</p>
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!isDirty || saving}
              className="px-6 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
