import type { Block } from 'payload'
import { headingFields, sectionFields } from '@/fields/section'

export const Rsvp: Block = {
  slug: 'rsvp',
  interfaceName: 'RsvpBlock',
  labels: { singular: 'RSVP form', plural: 'RSVP forms' },
  fields: [
    ...sectionFields,
    ...headingFields,
    { name: 'intro', type: 'richText', localized: true },
    {
      type: 'row',
      fields: [
        {
          name: 'deadline',
          type: 'date',
          admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Form closes after this day' },
        },
        {
          name: 'maxPartySize',
          type: 'number',
          defaultValue: 2,
          min: 1,
          max: 10,
          admin: { width: '50%', description: 'How many people one reply may cover' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'askDietary', type: 'checkbox', defaultValue: true, admin: { width: '33%' } },
        { name: 'askSong', type: 'checkbox', defaultValue: true, admin: { width: '33%' } },
        { name: 'askMessage', type: 'checkbox', defaultValue: true, admin: { width: '33%' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'The day before',
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'askDayBefore',
          type: 'checkbox',
          defaultValue: false,
          label: 'Ask about the day before',
          admin: { description: 'Adds a yes/no question to the form. The answer shows in the RSVP list, the export and the emails.' },
        },
        {
          name: 'dayBeforeQuestion',
          type: 'text',
          localized: true,
          admin: {
            description: 'e.g. "Kommer du dagen innan, fredag 13 augusti?" Empty shows "Kommer du dagen innan?"',
            condition: (_, siblingData) => Boolean(siblingData?.askDayBefore),
          },
        },
        {
          name: 'dayBeforeNote',
          type: 'textarea',
          localized: true,
          admin: {
            description: 'Short text under the question, e.g. what the evening is and the dress code. Line breaks are kept.',
            condition: (_, siblingData) => Boolean(siblingData?.askDayBefore),
          },
        },
      ],
    },
    {
      name: 'successMessage',
      type: 'textarea', localized: true,
      defaultValue: 'Tack! Vi har tagit emot ditt svar.',
    },
    {
      name: 'closedMessage',
      type: 'textarea', localized: true,
      defaultValue: 'Sista svarsdag har passerat. Hör av dig direkt till oss om något ändrats.',
    },
  ],
}
