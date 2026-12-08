// Add the day before and the dress code to the live page without touching
// anything else: a "Dagen innan" event first in the schedule, the dress-code
// text after the schedule, and the day-before question on the RSVP form. Then
// the English for exactly those, from english.ts. Running it twice changes
// nothing. Back up first: npx tsx --env-file=.env src/seed/backup.ts day-before
// Run: npx tsx --env-file=.env src/seed/apply-day-before.ts
import { getPayload } from 'payload'
import config from '../payload.config'
import { HOME_SLUG } from '@/collections/Pages'
import type { Page } from '@/payload-types'
import { dressCode, layout as seedLayout } from './content'
import { english } from './english'

type Block = Page['layout'][number]
type Event = NonNullable<Extract<Block, { blockType: 'schedule' }>['events']>[number]

const payload = await getPayload({ config })
const context = { disableRevalidate: true }
const en = (sv: string) => {
  if (!(sv in english)) throw new Error(`No English for: ${sv}`)
  return english[sv]
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const seed = seedLayout({ hero: '' }) as any[]
const dayBefore = seed.find((b) => b.blockType === 'schedule').events[0] as Event
const rsvpSeed = seed.find((b) => b.blockType === 'rsvp')

const load = async (locale: 'sv' | 'en') => {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: HOME_SLUG } },
    locale,
    fallbackLocale: false,
    depth: 0,
    limit: 1,
  })
  if (!docs[0]) throw new Error('No home page')
  return docs[0]
}

// 1. Swedish: add what's missing
const sv = await load('sv')
const changes: string[] = []
let layout: Block[] = sv.layout.map((block) => {
  if (block.blockType === 'schedule' && !block.events?.some((e) => e.title === dayBefore.title)) {
    changes.push('schedule: "Dagen innan" event')
    return { ...block, events: [dayBefore, ...(block.events ?? [])] }
  }
  if (block.blockType === 'rsvp' && !block.askDayBefore) {
    changes.push('RSVP form: day-before question')
    return {
      ...block,
      askDayBefore: true,
      dayBeforeQuestion: rsvpSeed.dayBeforeQuestion,
      dayBeforeNote: rsvpSeed.dayBeforeNote,
    }
  }
  return block
})
if (!layout.some((b) => b.anchor === dressCode.anchor)) {
  const at = layout.findIndex((b) => b.blockType === 'schedule') + 1 || layout.length
  layout = [...layout.slice(0, at), dressCode as Block, ...layout.slice(at)]
  changes.push('dress-code section after the schedule')
}
if (!changes.length) {
  console.log('Already applied, nothing to do.')
  process.exit(0)
}
await payload.update({ collection: 'pages', id: sv.id, locale: 'sv', data: { layout }, context })

// 2. English for the new items only (matched by id after the Swedish save)
const svAfter = await load('sv')
const enDoc = await load('en')
const enLayout = enDoc.layout.map((block, i) => {
  const s = svAfter.layout[i]
  if (block.blockType === 'schedule' && s.blockType === 'schedule') {
    return {
      ...block,
      events: (block.events ?? []).map((e, j) => {
        const se = s.events![j]
        if (se.title !== dayBefore.title || e.title) return e
        return { ...e, title: en(se.title), time: en(se.time), description: se.description ? en(se.description) : e.description }
      }),
    }
  }
  if (block.blockType === 'rsvp' && s.blockType === 'rsvp' && s.askDayBefore) {
    return {
      ...block,
      dayBeforeQuestion: block.dayBeforeQuestion || (s.dayBeforeQuestion ? en(s.dayBeforeQuestion) : null),
      dayBeforeNote: block.dayBeforeNote || (s.dayBeforeNote ? en(s.dayBeforeNote) : null),
    }
  }
  if (block.blockType === 'text' && s.blockType === 'text' && s.anchor === dressCode.anchor && !block.text) {
    return { ...block, label: en(s.label!), text: en(s.text) }
  }
  return block
})
await payload.update({ collection: 'pages', id: sv.id, locale: 'en', data: { layout: enLayout }, context })

console.log(`Added in Swedish and English: ${changes.join('; ')}.`)
process.exit(0)
