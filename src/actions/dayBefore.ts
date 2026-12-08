'use server'

import { getPayloadClient } from '@/lib/data'
import { validDayBeforeToken } from '@/lib/dayBeforeLink'
import { t } from '@/lib/i18n'

export type DayBeforeState =
  | { status: 'idle' }
  | { status: 'saved'; answer: 'yes' | 'no' }
  | { status: 'error'; message: string }

// The answer from the personal link in the day-before email. The signed token
// stands in for the site password; the page itself only reads, so link
// scanners in mail clients can't answer for the guest.
export async function answerDayBefore(_prev: DayBeforeState, formData: FormData): Promise<DayBeforeState> {
  const id = formData.get('r')
  const answer = formData.get('answer')
  const ui = t(formData.get('locale')?.toString())
  if (!(await validDayBeforeToken(id, formData.get('t'))) || (answer !== 'yes' && answer !== 'no')) {
    return { status: 'error', message: ui.dayBeforeBadLink }
  }
  try {
    const payload = await getPayloadClient()
    await payload.update({ collection: 'rsvps', id: id as string, data: { dayBefore: answer } })
    return { status: 'saved', answer }
  } catch (err) {
    console.error('Day-before answer failed', err)
    return { status: 'error', message: ui.genericError }
  }
}
