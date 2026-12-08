'use client'

import React, { useActionState } from 'react'
import { answerDayBefore, type DayBeforeState } from '@/actions/dayBefore'
import type { Ui } from '@/lib/i18n'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

type Props = { ui: Ui; locale: string; rsvpId: string; token: string; current: 'yes' | 'no' | null }

// Two buttons, one click. The guest can change their mind by picking again.
export function DayBeforeForm({ ui, locale, rsvpId, token, current }: Props) {
  const [state, action, pending] = useActionState<DayBeforeState, FormData>(answerDayBefore, { status: 'idle' })
  const answer = state.status === 'saved' ? state.answer : current

  return (
    <form action={action} className="mt-10 flex flex-col items-center gap-6">
      <input type="hidden" name="r" value={rsvpId} />
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="locale" value={locale} />
      <div className="flex flex-wrap justify-center gap-x-12 gap-y-3">
        {(['yes', 'no'] as const).map((value) => (
          <Button
            key={value}
            as="button"
            type="submit"
            name="answer"
            value={value}
            disabled={pending}
            aria-pressed={answer === value}
            className={cn(answer && answer !== value && 'opacity-60')}
          >
            {value === 'yes' ? ui.dayBeforeYes : ui.dayBeforeNo}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="min-h-[3em]">
        {state.status === 'saved' && <p className="statement">{state.answer === 'yes' ? ui.dayBeforeThanksYes : ui.dayBeforeThanksNo}</p>}
        {state.status === 'error' && (
          <p className="label text-error" role="alert">
            {state.message}
          </p>
        )}
        {state.status === 'idle' && current && (
          <p>
            {ui.dayBeforeAnswered} {current === 'yes' ? ui.dayBeforeYes : ui.dayBeforeNo}. {ui.dayBeforeChange}
          </p>
        )}
      </div>
    </form>
  )
}
