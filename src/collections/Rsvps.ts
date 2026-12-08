import type { CollectionConfig } from 'payload'
import { exportRsvps } from '@/endpoints/exportRsvps'
import { dayBeforeInvite } from '@/endpoints/dayBeforeInvite'
import { sendRsvpEmails } from '@/hooks/rsvpEmails'

// Guest replies. Guests never talk to this collection directly: the public form
// goes through a server action (src/actions/rsvp.ts) that validates and writes
// with the Local API, so every access rule here is "logged-in admins only".
export const Rsvps: CollectionConfig = {
  slug: 'rsvps',
  labels: { singular: 'RSVP', plural: 'RSVPs' },
  admin: {
    group: 'Guests',
    useAsTitle: 'name',
    defaultColumns: ['name', 'attending', 'dayBefore', 'partySize', 'email', 'language', 'createdAt'],
    listSearchableFields: ['name', 'email', 'guestNames'],
    components: {
      beforeListTable: ['@/components/admin/ExportRsvpsButton#ExportRsvpsButton', '@/components/admin/DayBeforeInviteButton#DayBeforeInviteButton'],
    },
  },
  endpoints: [
    { path: '/export', method: 'get', handler: exportRsvps },
    { path: '/day-before-invite', method: 'get', handler: dayBeforeInvite },
    { path: '/day-before-invite', method: 'post', handler: dayBeforeInvite },
  ],
  hooks: { afterChange: [sendRsvpEmails] },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'language',
      type: 'select',
      defaultValue: 'sv',
      options: [
        { label: 'Svenska', value: 'sv' },
        { label: 'English', value: 'en' },
      ],
      admin: { position: 'sidebar', readOnly: true, description: 'The language the guest replied in; their confirmation email uses it.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'email', type: 'email', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'attending',
          type: 'select',
          required: true,
          options: [
            { label: 'Kommer', value: 'yes' },
            { label: 'Kommer inte', value: 'no' },
          ],
          admin: { width: '50%' },
        },
        { name: 'partySize', type: 'number', min: 1, defaultValue: 1, admin: { width: '50%' } },
      ],
    },
    {
      name: 'dayBefore',
      type: 'select',
      label: 'The day before',
      options: [
        { label: 'Kommer', value: 'yes' },
        { label: 'Kommer inte', value: 'no' },
      ],
      admin: { description: 'Only asked when the RSVP form has "Ask about the day before" switched on' },
    },
    {
      name: 'dayBeforeAskedAt',
      type: 'date',
      label: 'Asked about the day before',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
        description: 'When the "Will you come the day before?" email went out. Nobody is emailed twice.',
      },
    },
    { name: 'guestNames', type: 'textarea', admin: { description: 'Names of everyone covered by this reply' } },
    { name: 'dietary', type: 'textarea', label: 'Dietary requirements / allergies' },
    { name: 'song', type: 'text', label: 'Song request' },
    { name: 'message', type: 'textarea' },
    {
      name: 'source',
      type: 'text',
      admin: { position: 'sidebar', readOnly: true, description: 'IP hash of the submission' },
    },
  ],
  timestamps: true,
}
