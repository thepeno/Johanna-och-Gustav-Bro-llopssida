'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { getHomePage, getLang, getPayloadClient, getSiteSettings } from '@/lib/data'
import { t } from '@/lib/i18n'
import { rsvpIsOpen } from '@/blocks/Rsvp/shared'
import { GUEST_COOKIE, hasGuestAccess } from '@/lib/guestAccess'
import { clientKey, createLimiter } from '@/lib/rateLimit'

export type RsvpState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | {
      status: 'error'
      message: string
      fieldErrors?: Record<string, string[] | undefined>
      /** What the guest typed, so the form can refill itself after React resets it */
      values?: Record<string, string>
    }

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().max(200),
  attending: z.enum(['yes', 'no']),
  dayBefore: z.enum(['yes', 'no']).optional(),
  partySize: z.coerce.number().int().min(1).max(10).default(1),
  guestNames: z.string().trim().max(1000).optional(),
  dietary: z.string().trim().max(1000).optional(),
  song: z.string().trim().max(200).optional(),
  message: z.string().trim().max(2000).optional(),
  // Honeypot: real browsers leave it empty, bots fill it
  website: z.string().max(0).optional(),
})

const tooMany = createLimiter(5, 10 * 60_000) // 5 replies / 10 min / IP

export async function submitRsvp(_prev: RsvpState, formData: FormData): Promise<RsvpState> {
  const settings = await getSiteSettings()
  const ui = t(settings?.locale)
  // Server actions can be posted to any path, so don't rely on the proxy alone
  if (!(await hasGuestAccess((await cookies()).get(GUEST_COOKIE)?.value))) {
    return { status: 'error', message: ui.genericError }
  }

  const raw = Object.fromEntries(formData.entries())
  const values = Object.fromEntries(
    Object.entries(raw).filter(
      (e): e is [string, string] => typeof e[1] === 'string' && e[0] !== 'website',
    ),
  )
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return {
      status: 'error',
      message: ui.genericError,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }
  const data = parsed.data
  if (data.website) return { status: 'success', message: '' } // silently drop bots

  const page = await getHomePage()
  const block = page?.layout.find((b) => b.blockType === 'rsvp')
  if (!block || !rsvpIsOpen(block.deadline)) return { status: 'error', message: ui.closed, values }
  if (block.askDayBefore && !data.dayBefore) {
    return { status: 'error', message: ui.dayBeforeMissing, fieldErrors: { dayBefore: [ui.dayBeforeRequired] }, values }
  }
  const maxParty = block.maxPartySize ?? 2
  const partySize = data.attending === 'yes' ? Math.min(data.partySize, maxParty) : 1

  const ipHash = await clientKey()
  if (tooMany(ipHash)) return { status: 'error', message: ui.tooMany, values }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'rsvps',
      data: {
        name: data.name,
        email: data.email,
        attending: data.attending,
        dayBefore: block.askDayBefore ? data.dayBefore : undefined,
        partySize,
        guestNames: partySize > 1 ? data.guestNames : undefined,
        dietary: block.askDietary ? data.dietary : undefined,
        song: block.askSong ? data.song : undefined,
        message: block.askMessage ? data.message : undefined,
        source: ipHash,
        language: await getLang(),
      },
    })
    return { status: 'success', message: block.successMessage || 'Tack!' }
  } catch (err) {
    console.error('RSVP create failed', err)
    return { status: 'error', message: ui.genericError, values }
  }
}
