import { notes as fallback } from './pages-story.js'

export const notes = import.meta.glob('./personal.js', { base: '../../../private', eager: true })['./personal.js']?.default ?? fallback
export const tributes =
  import.meta.glob('./keepsakes/ornaments.json', { base: '../../../private', eager: true })['./keepsakes/ornaments.json']?.default ?? []
export const media = import.meta.glob('./keepsakes/*.{jpg,jpeg,webp,png,m4a,mp3,mp4}', {
  base: '../../../private',
  eager: true,
  query: '?url',
  import: 'default',
})
