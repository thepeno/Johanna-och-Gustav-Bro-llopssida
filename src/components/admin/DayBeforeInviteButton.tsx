'use client'

import React, { useEffect, useState } from 'react'

type Recipient = { id: string; name: string; email: string }

// Shown above the RSVP list. Emails everyone who replied before the form asked
// about the day before a one-click link to answer (src/endpoints/dayBeforeInvite.ts).
export function DayBeforeInviteButton() {
  const [recipients, setRecipients] = useState<Recipient[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [result, setResult] = useState('')

  useEffect(() => {
    fetch('/api/rsvps/day-before-invite', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : { recipients: [] }))
      .then((data) => setRecipients(data.recipients ?? []))
      .catch(() => setRecipients([]))
  }, [status])

  if (!recipients?.length && status === 'idle') return null

  const send = async () => {
    const names = recipients!.map((r) => `• ${r.name} (${r.email})`).join('\n')
    if (!window.confirm(`Skicka mejlet "Kommer du dagen innan?" till ${recipients!.length} st?\n\n${names}`)) return
    setStatus('sending')
    try {
      const res = await fetch('/api/rsvps/day-before-invite', { method: 'POST', credentials: 'include' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || res.statusText)
      setResult(
        `Skickat till ${data.sent.length} st.` + (data.failed.length ? ` Misslyckades: ${data.failed.join(', ')}.` : ''),
      )
      setStatus('done')
    } catch (err) {
      setResult(`Kunde inte skicka: ${err instanceof Error ? err.message : String(err)}`)
      setStatus('error')
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 'var(--base)', marginBottom: 'var(--base)' }}>
      {result && <span>{result}</span>}
      {!!recipients?.length && (
        <button type="button" className="btn btn--style-primary btn--size-small" disabled={status === 'sending'} onClick={send} style={{ margin: 0 }}>
          {status === 'sending' ? 'Skickar…' : `Fråga om dagen innan (${recipients.length})`}
        </button>
      )}
    </div>
  )
}
