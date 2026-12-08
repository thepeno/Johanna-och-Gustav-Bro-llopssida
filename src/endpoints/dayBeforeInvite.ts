import type { PayloadHandler, Where } from 'payload'
import { dayBeforeLink } from '@/lib/dayBeforeLink'
import { dayBeforeInvite as inviteEmail, t } from '@/lib/i18n'
import { HOME_SLUG } from '@/collections/Pages'

// Guests who replied before the form asked about the day before: no answer and
// not emailed yet. Everyone counts, also those who can't come to the wedding.
const waiting: Where = {
  and: [
    { or: [{ dayBefore: { exists: false } }, { dayBefore: { equals: null } }] },
    { or: [{ dayBeforeAskedAt: { exists: false } }, { dayBeforeAskedAt: { equals: null } }] },
  ],
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// GET  /api/rsvps/day-before-invite → who would get the email
// POST /api/rsvps/day-before-invite → email them a one-click link (src/app/(frontend)/dagen-innan)
// Admins only. Each guest is marked with dayBeforeAskedAt, so pressing it again
// only reaches people who replied since.
export const dayBeforeInvite: PayloadHandler = async (req) => {
  if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { payload } = req

  const { docs } = await payload.find({ collection: 'rsvps', where: waiting, pagination: false, sort: 'createdAt', depth: 0, req })
  const recipients = docs.map((d) => ({ id: d.id, name: d.name, email: d.email }))
  if (req.method !== 'POST') return Response.json({ recipients })

  // Without a mail adapter nothing would be sent, but everyone would be marked as asked
  if (payload.email.name === 'console' && process.env.NODE_ENV === 'production') {
    return Response.json({ error: 'Email is not set up (RESEND_API_KEY missing)' }, { status: 503 })
  }

  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const couple = `${settings.partnerOne} & ${settings.partnerTwo}`
  const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || new URL(req.url ?? '', 'http://localhost:3000').origin

  // The question and note as the editors wrote them, in each language
  const block = async (lang: 'sv' | 'en') => {
    const { docs: pages } = await payload.find({
      collection: 'pages',
      where: { slug: { equals: HOME_SLUG } },
      depth: 0,
      limit: 1,
      locale: lang,
      fallbackLocale: 'sv',
      req,
    })
    return pages[0]?.layout.find((b) => b.blockType === 'rsvp')
  }
  const blocks = { sv: await block('sv'), en: await block('en') }
  if (!blocks.sv?.askDayBefore) {
    return Response.json({ error: 'Switch on "Ask about the day before" in the RSVP block first' }, { status: 409 })
  }

  const sent: string[] = []
  const failed: string[] = []
  for (const doc of docs) {
    const lang = doc.language === 'en' ? 'en' : 'sv'
    const locale = lang === 'en' ? 'en-GB' : 'sv-SE'
    const rsvpBlock = blocks[lang] ?? blocks.sv
    try {
      const message = inviteEmail(locale, {
        name: doc.name,
        question: rsvpBlock.dayBeforeQuestion || t(locale).dayBefore,
        note: rsvpBlock.dayBeforeNote,
        link: await dayBeforeLink(baseUrl, doc.id),
        couple,
      })
      await payload.sendEmail({ to: doc.email, replyTo: settings.contactEmail || undefined, ...message })
      if (payload.email.name === 'console') payload.logger.info({ msg: `Email body (not sent)\nTo: ${doc.email}\n\n${message.text}` })
      await payload.update({ collection: 'rsvps', id: doc.id, data: { dayBeforeAskedAt: new Date().toISOString() }, req })
      sent.push(doc.name)
    } catch (err) {
      payload.logger.error({ err, msg: `Day-before email to ${doc.email} failed` })
      failed.push(doc.name)
    }
    await pause(600) // Resend allows a couple of emails a second
  }
  return Response.json({ sent, failed })
}
