import { useState } from 'react'
import { Month } from '../components/review/Month'
import { Today } from '../components/review/Today'
import { Week } from '../components/review/Week'
import { pageTitleCls } from '../components/ui/formClasses'
import { Segmented } from '../components/ui/Segmented'
import { useNow } from '../hooks/useNow'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey } from '../lib/dates'

type Tab = 'today' | 'week' | 'month'

export default function Review() {
  const { settings } = useUserDoc()
  const now = useNow()
  const today = dayKey(now, settings.dayStartHour)
  const [tab, setTab] = useState<Tab>('today')

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className={pageTitleCls}>
          the <span className="text-lime">recap.</span>
        </h1>
        <Segmented
          label="Review range"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'today', label: 'today' },
            { value: 'week', label: 'week' },
            { value: 'month', label: 'month' },
          ]}
        />
      </div>
      {tab === 'today' ? <Today key={today} today={today} /> : tab === 'week' ? <Week today={today} /> : <Month today={today} />}
    </>
  )
}
