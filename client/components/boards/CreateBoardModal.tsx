import { useEffect, useRef, useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Building2, Lock, ChevronDown, Search, Loader2, ImageIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useCreateBoard } from '@/hooks/useBoards'
import { usePexels, type PexelsPhoto } from '@/hooks/usePexels'

// ── Presets arrière-plan ──────────────────────────────────────────────────────

const GRADIENT_PRESETS: { type: 'gradient'; value: string; label: string }[] = [
  {
    type: 'gradient',
    value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    label: 'Cosmos',
  },
  {
    type: 'gradient',
    value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    label: 'Aurora',
  },
  {
    type: 'gradient',
    value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    label: 'Océan',
  },
  {
    type: 'gradient',
    value: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    label: 'Forêt',
  },
]

const COLOR_PRESETS: { type: 'color'; value: string; label: string }[] = [
  { type: 'color', value: '#0079bf', label: 'Bleu' },
  { type: 'color', value: '#d29034', label: 'Orange' },
  { type: 'color', value: '#519839', label: 'Vert' },
  { type: 'color', value: '#b04632', label: 'Rouge' },
  { type: 'color', value: '#89609e', label: 'Violet' },
  { type: 'color', value: '#cd5a91', label: 'Rose' },
]

// Fusion ordonnée : gradients d'abord (indices 0-3), couleurs ensuite (4-9)
const ALL_PRESETS = [...GRADIENT_PRESETS, ...COLOR_PRESETS]

type BgSelection =
  | { mode: 'preset'; index: number }
  | { mode: 'pexels'; url: string; photographer: string }

// ── Schema ────────────────────────────────────────────────────────────────────

const Schema = z.object({
  title: z.string().min(1).max(100),
  workspace: z.string().default('Mon espace de travail'),
  visibility: z.enum(['private', 'workspace', 'public']).default('private'),
})

type FormData = z.infer<typeof Schema>

// ── Catégories Pexels populaires ──────────────────────────────────────────────

const PEXELS_SUGGESTIONS = ['Nature', 'Abstract', 'Architecture', 'Space', 'Ocean', 'Mountains', 'City', 'Minimal']

// ── Component ─────────────────────────────────────────────────────────────────

interface CreateBoardModalProps {
  onClose: () => void
}

export default function CreateBoardModal({ onClose }: CreateBoardModalProps) {
  const { t } = useTranslation()
  const createBoard = useCreateBoard()
  const dialogRef = useRef<HTMLDivElement>(null)

  // Arrière-plan sélectionné (preset ou photo Pexels)
  const [bgSelection, setBgSelection] = useState<BgSelection>({ mode: 'preset', index: 0 })

  // Onglet actif dans le sélecteur d'arrière-plan
  const [bgTab, setBgTab] = useState<'presets' | 'photos'>('presets')

  // Recherche Pexels
  const [pexelsQuery, setPexelsQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  // Debounce de 400ms
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(pexelsQuery), 400)
    return () => clearTimeout(t)
  }, [pexelsQuery])

  const { photos, loading: pexelsLoading, hasMore, loadMore } = usePexels(debouncedQuery)

  // Infinite scroll dans la grille Pexels
  const photosContainerRef = useRef<HTMLDivElement>(null)
  const handlePhotosScroll = useCallback(() => {
    const el = photosContainerRef.current
    if (!el) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) loadMore()
  }, [loadMore])

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(Schema),
    defaultValues: { title: '', workspace: 'Mon espace de travail', visibility: 'private' },
  })

  const titleValue = watch('title')

  // Ferme la modale sur Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Focus sur le premier input à l'ouverture
  useEffect(() => {
    const input = dialogRef.current?.querySelector<HTMLInputElement>('input[type="text"]')
    input?.focus()
  }, [])

  // Calcul du background final pour preview + submit
  function getBackground(): { type: 'color' | 'gradient' | 'image'; value: string } {
    if (bgSelection.mode === 'pexels') {
      return { type: 'image', value: bgSelection.url }
    }
    const preset = ALL_PRESETS[bgSelection.index]
    return { type: preset.type, value: preset.value }
  }

  async function onSubmit(data: FormData) {
    await createBoard.mutateAsync({
      title: data.title,
      background: getBackground(),
    })
    onClose()
  }

  function getPreviewStyle(): React.CSSProperties {
    const bg = getBackground()
    if (bg.type === 'image') {
      return { backgroundImage: `url(${bg.value})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    }
    if (bg.type === 'gradient') {
      return { background: bg.value }
    }
    return { backgroundColor: bg.value }
  }

  return (
    // Overlay
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-board-title"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-4xl bg-[#192633] rounded-xl shadow-2xl flex flex-col md:flex-row overflow-hidden border border-slate-700/50 max-h-[90vh]"
      >

        {/* ── Colonne gauche : visuel ──────────────────────────────────────── */}
        <div className="w-full md:w-5/12 p-6 md:p-8 bg-[#15202b] flex flex-col gap-5 overflow-y-auto">

          {/* Preview du board */}
          <div className="flex flex-col gap-2">
            <div
              className="w-full aspect-video rounded-lg relative shadow-lg overflow-hidden ring-1 ring-white/10 transition-all duration-300"
              style={getPreviewStyle()}
            >
              {/* Mini interface Kanban simulée */}
              <div className="absolute inset-0 bg-black/10 flex flex-col p-3">
                <div
                  className="w-1/3 h-2 rounded-full mb-3"
                  style={{ backgroundColor: 'rgba(255,255,255,0.4)' }}
                />
                {titleValue && (
                  <p className="text-white/80 text-[10px] font-semibold truncate mb-2 leading-none">
                    {titleValue}
                  </p>
                )}
                <div className="flex gap-2 flex-1 items-start">
                  <div className="w-1/4 h-3/4 bg-[#101922]/80 rounded border border-white/5" />
                  <div className="w-1/4 h-1/2 bg-[#101922]/80 rounded border border-white/5" />
                  <div className="w-1/4 h-2/3 bg-[#101922]/80 rounded border border-white/5" />
                </div>
              </div>
            </div>
            <p className="text-center text-xs text-slate-400 font-medium">
              Aperçu du board
              {bgSelection.mode === 'pexels' && (
                <span className="block text-[10px] text-slate-500 mt-0.5">
                  {t('createBoard.photoBy', { photographer: bgSelection.photographer })}
                </span>
              )}
            </p>
          </div>

          {/* Onglets : Presets / Photos */}
          <div className="flex items-center bg-[#111a22] rounded-lg p-1 gap-1">
            <button type="button" onClick={() => setBgTab('presets')}
              className={cn('flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors',
                bgTab === 'presets'
                  ? 'bg-[#233648] text-white'
                  : 'text-slate-400 hover:text-white'
              )}>
              {t('createBoard.colors')}
            </button>
            <button type="button" onClick={() => setBgTab('photos')}
              className={cn('flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1',
                bgTab === 'photos'
                  ? 'bg-[#233648] text-white'
                  : 'text-slate-400 hover:text-white'
              )}>
              <ImageIcon className="h-3 w-3" />{t('createBoard.photos')}
            </button>
          </div>

          {/* ── Onglet Presets ──────────────────────────────────────────────── */}
          {bgTab === 'presets' && (
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold text-slate-300">{t('createBoard.background')}</p>

              {/* Gradients (4 vignettes) */}
              <div className="grid grid-cols-4 gap-2">
                {GRADIENT_PRESETS.map((preset, i) => (
                  <button
                    key={i}
                    type="button"
                    title={preset.label}
                    onClick={() => setBgSelection({ mode: 'preset', index: i })}
                    className={cn(
                      'aspect-square rounded transition-all hover:opacity-90',
                      bgSelection.mode === 'preset' && bgSelection.index === i
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-[#15202b]'
                        : 'hover:opacity-80',
                    )}
                    style={{ background: preset.value }}
                  />
                ))}
              </div>

              {/* Couleurs unies (6 pastilles) */}
              <div className="grid grid-cols-6 gap-3">
                {COLOR_PRESETS.map((preset, i) => (
                  <button
                    key={i}
                    type="button"
                    title={preset.label}
                    onClick={() => setBgSelection({ mode: 'preset', index: GRADIENT_PRESETS.length + i })}
                    className={cn(
                      'w-8 h-8 rounded transition-all hover:opacity-80',
                      bgSelection.mode === 'preset' && bgSelection.index === GRADIENT_PRESETS.length + i
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-[#15202b]'
                        : '',
                    )}
                    style={{ backgroundColor: preset.value }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Onglet Photos Pexels ───────────────────────────────────────── */}
          {bgTab === 'photos' && (
            <div className="flex flex-col gap-3">
              {/* Recherche */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder={t('createBoard.searchPhotos')}
                  value={pexelsQuery}
                  onChange={(e) => setPexelsQuery(e.target.value)}
                  className="w-full bg-[#111a22] border border-slate-600 rounded-lg py-2 pl-8 pr-3 text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>

              {/* Suggestions rapides */}
              <div className="flex flex-wrap gap-1.5">
                {PEXELS_SUGGESTIONS.map((s) => (
                  <button key={s} type="button"
                    onClick={() => setPexelsQuery(s)}
                    className={cn(
                      'text-[10px] font-medium px-2 py-0.5 rounded-full border transition-colors',
                      pexelsQuery === s
                        ? 'bg-primary/20 border-primary/50 text-primary'
                        : 'bg-[#111a22] border-slate-600 text-slate-400 hover:text-white hover:border-slate-400'
                    )}>
                    {s}
                  </button>
                ))}
              </div>

              {/* Grille photos */}
              <div
                ref={photosContainerRef}
                onScroll={handlePhotosScroll}
                className="grid grid-cols-3 gap-1.5 max-h-[200px] overflow-y-auto rounded-lg pr-0.5"
              >
                {photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setBgSelection({ mode: 'pexels', url: photo.src.landscape, photographer: photo.photographer })}
                    className={cn(
                      'aspect-video rounded overflow-hidden relative group transition-all',
                      bgSelection.mode === 'pexels' && bgSelection.url === photo.src.landscape
                        ? 'ring-2 ring-primary ring-offset-1 ring-offset-[#15202b]'
                        : 'hover:opacity-90',
                    )}
                  >
                    <img
                      src={photo.src.small}
                      alt={`Photo par ${photo.photographer}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-end p-1">
                      <span className="text-[8px] text-white/0 group-hover:text-white/80 truncate transition-colors">
                        {photo.photographer}
                      </span>
                    </div>
                  </button>
                ))}

                {pexelsLoading && (
                  <div className="col-span-3 flex justify-center py-4">
                    <Loader2 className="h-5 w-5 text-slate-400 animate-spin" />
                  </div>
                )}

                {!pexelsLoading && photos.length === 0 && (
                  <p className="col-span-3 text-xs text-slate-500 text-center py-6">
                    {debouncedQuery ? t('common.noResults') : t('common.loading')}
                  </p>
                )}
              </div>

              {/* Attribution Pexels */}
              <p className="text-[10px] text-slate-500 text-center">
                {t('createBoard.pexelsAttrib')} <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-300">Pexels</a>
              </p>
            </div>
          )}
        </div>

        {/* ── Colonne droite : formulaire ──────────────────────────────────── */}
        <div className="w-full md:w-7/12 p-6 md:p-10 flex flex-col relative bg-[#192633]">

          {/* Bouton fermer */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>

          <h2 id="create-board-title" className="text-2xl font-bold text-white mb-6">
            {t('createBoard.title')}
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 flex-1">

            {/* Titre du board */}
            <div>
              <label htmlFor="board-title" className="block text-sm font-medium text-slate-300 mb-2">
                {t('createBoard.boardTitle')} <span className="text-red-400">*</span>
              </label>
              <input
                id="board-title"
                type="text"
                autoComplete="off"
                placeholder={t('createBoard.boardTitlePlaceholder')}
                {...register('title')}
                className={cn(
                  'w-full bg-[#111a22] border rounded-lg py-2.5 px-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent transition-all outline-none text-sm',
                  errors.title ? 'border-red-500' : 'border-slate-600',
                )}
              />
              {errors.title && (
                <p className="text-red-400 text-xs mt-1">{errors.title.message}</p>
              )}
            </div>

            {/* Workspace */}
            <div>
              <label htmlFor="board-workspace" className="block text-sm font-medium text-slate-300 mb-2">
                {t('createBoard.workspace')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <select
                  id="board-workspace"
                  {...register('workspace')}
                  className="w-full bg-[#111a22] border border-slate-600 rounded-lg py-2.5 pl-10 pr-10 text-white focus:ring-2 focus:ring-primary focus:border-transparent appearance-none cursor-pointer transition-all hover:bg-[#15202b] text-sm outline-none"
                >
                  <option value="Mon espace de travail">{t('createBoard.myWorkspace')}</option>
                  <option value="Équipe Marketing">{t('createBoard.teamMarketing')}</option>
                  <option value="Projets personnels">{t('createBoard.personalProjects')}</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Visibilité */}
            <div>
              <label htmlFor="board-visibility" className="block text-sm font-medium text-slate-300 mb-2">
                {t('createBoard.visibility')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <select
                  id="board-visibility"
                  {...register('visibility')}
                  className="w-full bg-[#111a22] border border-slate-600 rounded-lg py-2.5 pl-10 pr-10 text-white focus:ring-2 focus:ring-primary focus:border-transparent appearance-none cursor-pointer transition-all hover:bg-[#15202b] text-sm outline-none"
                >
                  <option value="private">{t('createBoard.private')}</option>
                  <option value="workspace">{t('createBoard.workspaceVis')}</option>
                  <option value="public">{t('createBoard.public')}</option>
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2 ml-1">
                {t('createBoard.visibilityHint')}
              </p>
            </div>

            {/* Spacer */}
            <div className="flex-grow" />

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-700/50">
              <button
                type="button"
                onClick={onClose}
                className="text-sm font-medium text-slate-400 hover:text-white transition-colors px-3 py-2 rounded hover:bg-white/5"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || createBoard.isPending}
                className="bg-primary hover:bg-primary/90 text-white text-sm font-semibold py-2 px-6 rounded-lg shadow-lg shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {createBoard.isPending ? t('createBoard.creating') : t('createBoard.create')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
