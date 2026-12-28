import dawnArt from '@/assets/year-review-dawn.webp'
import dayArt from '@/assets/year-review-day.webp'
import eveningArt from '@/assets/year-review.webp'
import nightArt from '@/assets/year-review-night.webp'
import type { YearReviewArchetype } from '@/lib/yearReview'

export type SceneThemeId = 'dawn' | 'day' | 'evening' | 'night'

export type SceneTheme = {
  id: SceneThemeId
  image: string
  paper: string
  cardBg: string
  border: string
  ink: string
  muted: string
  accent: string
  sealBg: string
  sealBorder: string
  bar: string
  barPeak: string
  barEmpty: string
  mistLeft: string
  mistMid: string
  moteColor: string
  buttonBg: string
  buttonHover: string
}

export const SCENE_THEMES: Record<SceneThemeId, SceneTheme> = {
  dawn: {
    id: 'dawn',
    image: dawnArt,
    paper: '#fbf4e4',
    cardBg: '#f3ead6',
    border: '#e5d8bf',
    ink: '#16423d',
    muted: '#6c6454',
    accent: '#c25732',
    sealBg: 'rgba(194, 87, 50, 0.10)',
    sealBorder: '#b8482a',
    bar: '#5a948a',
    barPeak: '#d96a3f',
    barEmpty: '#ddd5c2',
    mistLeft: 'rgba(251, 244, 228, 0.88)',
    mistMid: 'rgba(251, 244, 228, 0.56)',
    moteColor: 'rgba(217, 134, 72, 0.42)',
    buttonBg: '#205c56',
    buttonHover: '#15443f',
  },
  day: {
    id: 'day',
    image: dayArt,
    paper: '#faf6ea',
    cardBg: '#f0ebdd',
    border: '#e2dac6',
    ink: '#153f3a',
    muted: '#5e6b62',
    accent: '#b55630',
    sealBg: 'rgba(181, 86, 48, 0.10)',
    sealBorder: '#ad4827',
    bar: '#4e8a7f',
    barPeak: '#d6683c',
    barEmpty: '#d8d4c5',
    mistLeft: 'rgba(250, 246, 234, 0.88)',
    mistMid: 'rgba(250, 246, 234, 0.56)',
    moteColor: 'rgba(78, 138, 127, 0.36)',
    buttonBg: '#1e5b53',
    buttonHover: '#14433d',
  },
  evening: {
    id: 'evening',
    image: eveningArt,
    paper: '#fdf7eb',
    cardBg: '#efeadd',
    border: '#e6decd',
    ink: '#153f3d',
    muted: '#606e65',
    accent: '#b14d2f',
    sealBg: 'rgba(177, 77, 47, 0.10)',
    sealBorder: '#b14428',
    bar: '#528882',
    barPeak: '#df7046',
    barEmpty: '#d5cfc0',
    mistLeft: 'rgba(253, 242, 221, 0.86)',
    mistMid: 'rgba(253, 242, 221, 0.52)',
    moteColor: 'rgba(223, 112, 70, 0.38)',
    buttonBg: '#205c56',
    buttonHover: '#14443f',
  },
  night: {
    id: 'night',
    image: nightArt,
    paper: '#eef3f6',
    cardBg: '#e1e9ef',
    border: '#cfdbe3',
    ink: '#142c3f',
    muted: '#536778',
    accent: '#b86824',
    sealBg: 'rgba(184, 104, 36, 0.11)',
    sealBorder: '#a85a20',
    bar: '#4c748d',
    barPeak: '#cf8030',
    barEmpty: '#c8d4dd',
    mistLeft: 'rgba(235, 241, 245, 0.88)',
    mistMid: 'rgba(235, 241, 245, 0.55)',
    moteColor: 'rgba(207, 145, 64, 0.44)',
    buttonBg: '#1c4460',
    buttonHover: '#133247',
  },
}

export const SCENE_THEME_ORDER: SceneThemeId[] = ['dawn', 'day', 'evening', 'night']

export function sceneForArchetype(archetype: YearReviewArchetype): SceneThemeId {
  if (archetype === 'timeless') return 'day'
  return archetype
}
