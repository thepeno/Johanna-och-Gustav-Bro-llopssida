import type { Metadata } from 'next'
import Image from 'next/image'
import React from 'react'
import { HOME_SLUG } from '@/collections/Pages'
import { getPayloadClient, intlLocale } from '@/lib/data'
import { validDayBeforeToken } from '@/lib/dayBeforeLink'
import { t } from '@/lib/i18n'
import { DayBeforeForm } from './Form'
import sheep from '../../../../public/card/sheep.png'

// Opened from the personal link in the day-before email (src/endpoints/dayBeforeInvite.ts).
// Not behind the guest password: the signed token in the link is the key. It is
// in the language the guest replied in, not the one in the browser's cookie.
export const metadata: Metadata = { robots: { index: false, follow: false } }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function DayBeforePage({ searchParams }: Props) {
  const { r, t: token } = await searchParams
  const payload = await getPayloadClient()
  const valid = await validDayBeforeToken(r, token)
  const rsvp = valid ? await payload.findByID({ collection: 'rsvps', id: r as string, depth: 0, disableErrors: true }) : null
  const lang = rsvp?.language === 'en' ? 'en' : 'sv'
  const locale = intlLocale(lang)
  const ui = t(locale)

  const [settings, home] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0, locale: lang, fallbackLocale: 'sv' }),
    payload.find({ collection: 'pages', where: { slug: { equals: HOME_SLUG } }, depth: 0, limit: 1, locale: lang, fallbackLocale: 'sv' }),
  ])
  const block = home.docs[0]?.layout.find((b) => b.blockType === 'rsvp')

  return (
    <main lang={lang} className="theme-ivory flex min-h-svh flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex w-full max-w-md flex-col items-center">
        <Image src={sheep} alt="" priority sizes="10rem" className="card-in h-auto w-40" />
        <p className="names card-in mt-8" style={{ '--i': 1 } as React.CSSProperties}>
          {settings.partnerOne} + {settings.partnerTwo}
        </p>
        {rsvp && token ? (
          <div className="card-in mt-12 w-full" style={{ '--i': 2 } as React.CSSProperties}>
            <h1 className="label">
              {ui.hello} {rsvp.name}!
            </h1>
            <p className="statement mt-6">{block?.dayBeforeQuestion || ui.dayBefore}</p>
            {block?.dayBeforeNote && <p className="mt-4 whitespace-pre-line">{block.dayBeforeNote}</p>}
            <DayBeforeForm ui={ui} locale={locale} rsvpId={rsvp.id} token={String(token)} current={rsvp.dayBefore ?? null} />
          </div>
        ) : (
          <p className="card-in mt-12" role="alert" style={{ '--i': 2 } as React.CSSProperties}>
            {ui.dayBeforeBadLink}
          </p>
        )}
      </div>
    </main>
  )
}
