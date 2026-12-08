import { sameString, sign } from '@/lib/guestAccess'

// Personal link in the "will you come the day before?" email. It carries the
// RSVP id and an HMAC of it, so the guest answers with one click and without
// the site password, and nobody can answer for someone else by changing the id.

export const DAY_BEFORE_PATH = '/dagen-innan'

// 32 hex characters (128 bits) is plenty and keeps the link short in a mail
const tokenFor = async (rsvpId: string) => (await sign(rsvpId, 'day-before')).slice(0, 32)

export async function dayBeforeLink(baseUrl: string, rsvpId: string) {
  const url = new URL(DAY_BEFORE_PATH, baseUrl)
  url.searchParams.set('r', rsvpId)
  url.searchParams.set('t', await tokenFor(rsvpId))
  return url.toString()
}

export async function validDayBeforeToken(rsvpId: unknown, token: unknown) {
  if (typeof rsvpId !== 'string' || typeof token !== 'string' || !/^[a-f0-9]{24}$/i.test(rsvpId)) return false
  return sameString(token, await tokenFor(rsvpId))
}
