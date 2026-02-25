/**
 * Tests unitaires — lib/utils.ts
 * Vérifie la fonction cn() (classname merger Tailwind).
 */
import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn()', () => {
  it('retourne une chaîne vide sans arguments', () => {
    expect(cn()).toBe('')
  })

  it('fusionne plusieurs classes simples', () => {
    expect(cn('foo', 'bar', 'baz')).toBe('foo bar baz')
  })

  it('ignore les valeurs falsy (undefined, false, null)', () => {
    expect(cn('foo', undefined, false, null, 'bar')).toBe('foo bar')
  })

  it('applique les classes conditionnelles (objet)', () => {
    expect(cn({ active: true, disabled: false })).toBe('active')
    expect(cn({ active: false, disabled: true })).toBe('disabled')
  })

  it('fusionne des classes Tailwind conflictuelles — la dernière gagne', () => {
    // tailwind-merge résout les conflits : p-4 remplace p-2
    expect(cn('p-2', 'p-4')).toBe('p-4')
  })

  it('combine classes conditionnelles et classes simples', () => {
    expect(cn('text-sm', { 'font-bold': true, 'text-red-500': false }, 'mt-2')).toBe(
      'text-sm font-bold mt-2',
    )
  })
})
