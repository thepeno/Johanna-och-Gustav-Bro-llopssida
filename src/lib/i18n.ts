// UI strings that are not editorial content (editors change content in the CMS;
// these follow Site settings → locale).
export const ui = {
  'sv-SE': {
    menu: 'Meny',
    close: 'Stäng',
    scroll: 'Scrolla',
    name: 'Namn',
    email: 'E-post',
    attending: 'Kommer du?',
    yes: 'Ja, jag kommer',
    no: 'Tyvärr, jag kan inte',
    partySize: 'Antal personer',
    guestNames: 'Namn på alla gäster i sällskapet',
    dietary: 'Allergier eller specialkost',
    song: 'En låt som får dig ut på dansgolvet',
    message: 'Hälsning till oss',
    send: 'Skicka svar',
    sending: 'Skickar…',
    deadline: 'Svara senast',
    optional: 'frivilligt',
    genericError: 'Något gick fel. Försök igen om en stund.',
    tooMany: 'För många försök. Vänta några minuter.',
    closed: 'Svarstiden har gått ut.',
    dayBefore: 'Kommer du dagen innan?',
    dayBeforeYes: 'Ja, gärna',
    dayBeforeNo: 'Nej, tyvärr',
    dayBeforeRequired: 'Svara ja eller nej.',
    dayBeforeMissing: 'Svara på om du kommer dagen innan.',
    hello: 'Hej',
    dayBeforeThanksYes: 'Vad roligt! Vi ses dagen innan.',
    dayBeforeThanksNo: 'Tack för att du svarade!',
    dayBeforeAnswered: 'Ditt svar:',
    dayBeforeChange: 'Ändrat dig? Välj igen.',
    dayBeforeBadLink: 'Länken fungerar inte. Kontrollera att hela länken från mejlet kom med.',
    mapLink: 'Visa på karta',
    daysLeft: 'kvar',
    gateIntro: 'Skriv lösenordet från inbjudan för att se sidan.',
    gatePassword: 'Lösenord',
    gateShow: 'Visa lösenordet',
    gateSubmit: 'Öppna sidan',
    gateChecking: 'Kontrollerar…',
    gateWrong: 'Fel lösenord. Kontrollera stavningen och försök igen.',
  },
  'en-GB': {
    menu: 'Menu',
    close: 'Close',
    scroll: 'Scroll',
    name: 'Name',
    email: 'Email',
    attending: 'Will you be there?',
    yes: 'Yes, I will attend',
    no: "Sadly, I can't make it",
    partySize: 'Number of guests',
    guestNames: 'Names of everyone in your party',
    dietary: 'Allergies or dietary requirements',
    song: 'A song that gets you dancing',
    message: 'A note for us',
    send: 'Send reply',
    sending: 'Sending…',
    deadline: 'Reply by',
    optional: 'optional',
    genericError: 'Something went wrong. Please try again shortly.',
    tooMany: 'Too many attempts. Please wait a few minutes.',
    closed: 'Replies are closed.',
    dayBefore: 'Will you join us the day before?',
    dayBeforeYes: 'Yes, gladly',
    dayBeforeNo: "No, I can't",
    dayBeforeRequired: 'Please answer yes or no.',
    dayBeforeMissing: 'Please let us know if you’ll join us the day before.',
    hello: 'Hi',
    dayBeforeThanksYes: 'Wonderful! See you the day before.',
    dayBeforeThanksNo: 'Thank you for letting us know!',
    dayBeforeAnswered: 'Your answer:',
    dayBeforeChange: 'Changed your mind? Just pick again.',
    dayBeforeBadLink: 'This link doesn’t work. Check that the whole link from the email came through.',
    mapLink: 'Open map',
    daysLeft: 'to go',
    gateIntro: 'Enter the password from your invitation to see the page.',
    gatePassword: 'Password',
    gateShow: 'Show password',
    gateSubmit: 'Open the page',
    gateChecking: 'Checking…',
    gateWrong: 'Wrong password. Check the spelling and try again.',
  },
} as const

export type Locale = keyof typeof ui
export type Ui = (typeof ui)[Locale]

const asLocale = (locale?: string | null): Locale => (locale && locale in ui ? locale : 'sv-SE') as Locale

export const t = (locale?: string | null): Ui => ui[asLocale(locale)]

// Confirmation sent to the guest right after they reply (plain text).
type RsvpEmailVars = {
  name: string
  attending: boolean
  /** Also coming the day before (only set when the form asked) */
  dayBefore?: boolean
  couple: string
  date: string
  contact?: string | null
}
const rsvpEmail: Record<Locale, (v: RsvpEmailVars) => { subject: string; text: string }> = {
  'sv-SE': ({ name, attending, dayBefore, couple, date, contact }) => ({
    subject: `Tack för ditt svar – ${couple}`,
    text: [
      `Hej ${name}!`,
      '',
      attending
        ? `Vad roligt att du kommer! Vi ses ${date}.`
        : `Tack för att du hörde av dig. Vi kommer att sakna dig ${date}.`,
      ...(dayBefore ? ['Och så ses vi redan dagen innan!'] : []),
      '',
      contact ? `Behöver du ändra något? Mejla oss på ${contact}.` : 'Behöver du ändra något? Svara på det här mejlet.',
      '',
      `Varma hälsningar,`,
      couple,
    ].join('\n'),
  }),
  'en-GB': ({ name, attending, dayBefore, couple, date, contact }) => ({
    subject: `Thank you for your reply – ${couple}`,
    text: [
      `Hi ${name}!`,
      '',
      attending
        ? `We're so glad you can make it! See you on ${date}.`
        : `Thank you for letting us know. We'll miss you on ${date}.`,
      ...(dayBefore ? ['And we’ll see you the day before, too!'] : []),
      '',
      contact ? `Need to change anything? Email us at ${contact}.` : 'Need to change anything? Just reply to this email.',
      '',
      'With love,',
      couple,
    ].join('\n'),
  }),
}

export const rsvpConfirmation = (locale: string | null | undefined, vars: RsvpEmailVars) =>
  rsvpEmail[asLocale(locale)](vars)

// Sent once to guests who replied before the form asked about the day before.
type DayBeforeInviteVars = { name: string; question: string; note?: string | null; link: string; couple: string }
const dayBeforeEmail: Record<Locale, (v: DayBeforeInviteVars) => { subject: string; text: string }> = {
  'sv-SE': ({ name, question, note, link, couple }) => ({
    subject: `Kommer du dagen innan? – ${couple}`,
    text: [
      `Hej ${name}!`,
      '',
      'Tack för ditt svar på inbjudan! Nu bjuder vi också in till kvällen innan bröllopet.',
      ...(note ? ['', note] : []),
      '',
      `${question} Svara med ett klick här:`,
      link,
      '',
      'Varma hälsningar,',
      couple,
    ].join('\n'),
  }),
  'en-GB': ({ name, question, note, link, couple }) => ({
    subject: `Will you join us the day before? – ${couple}`,
    text: [
      `Hi ${name}!`,
      '',
      'Thank you for replying to our invitation! We’re now also inviting you to the evening before the wedding.',
      ...(note ? ['', note] : []),
      '',
      `${question} Answer with one click here:`,
      link,
      '',
      'With love,',
      couple,
    ].join('\n'),
  }),
}

export const dayBeforeInvite = (locale: string | null | undefined, vars: DayBeforeInviteVars) =>
  dayBeforeEmail[asLocale(locale)](vars)
