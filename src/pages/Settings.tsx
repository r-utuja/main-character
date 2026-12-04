import type { ComponentType } from 'react'
import { NavLink, Navigate, useParams } from 'react-router-dom'
import { DataSection } from '../components/settings/DataSection'
import { BoardSection, DaySection, MoneySection, PomodoroSection, ProfileSection } from '../components/settings/GeneralSections'
import { LabelsSection } from '../components/settings/LabelsSection'
import { AppearanceSection, MvdSection, ReviewSection, ShortcutsSection } from '../components/settings/MoreSections'
import { RitualsSection } from '../components/settings/RitualsSection'

const SECTIONS: { id: string; name: string; Body: ComponentType }[] = [
  { id: 'profile', name: 'profile', Body: ProfileSection },
  { id: 'day', name: 'day & time', Body: DaySection },
  { id: 'labels', name: 'labels', Body: LabelsSection },
  { id: 'rituals', name: 'rituals', Body: RitualsSection },
  { id: 'pomodoro', name: 'pomodoro', Body: PomodoroSection },
  { id: 'board', name: 'board', Body: BoardSection },
  { id: 'money', name: 'money', Body: MoneySection },
  { id: 'mvd', name: 'minimum viable day', Body: MvdSection },
  { id: 'review', name: 'review', Body: ReviewSection },
  { id: 'appearance', name: 'appearance', Body: AppearanceSection },
  { id: 'data', name: 'data', Body: DataSection },
  { id: 'shortcuts', name: 'keyboard shortcuts', Body: ShortcutsSection },
]

export default function Settings() {
  const { section } = useParams()
  const current = SECTIONS.find((s) => s.id === (section ?? SECTIONS[0].id))
  if (!current) return <Navigate to="/settings" replace />

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1 className="m-0 font-display text-[60px] leading-[0.92] font-extrabold tracking-[-0.04em]">
          make it <span className="text-lime">yours.</span>
        </h1>
        <span className="text-[15px] text-muted">every change saves as you go.</span>
      </div>

      <div className="flex flex-col md:flex-row md:items-start gap-[22px]">
        <nav aria-label="Settings sections" className="flex flex-row flex-wrap md:flex-col gap-1 md:w-[200px] md:shrink-0">
          {SECTIONS.map((s) => (
            <NavLink
              key={s.id}
              to={`/settings/${s.id}`}
              className={`flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold no-underline ${
                s.id === current.id ? 'bg-text text-ink hover:text-ink' : 'text-muted hover:bg-surface hover:text-text'
              }`}
            >
              {s.name}
            </NavLink>
          ))}
        </nav>
        <div className="flex-1 min-w-0 max-w-[760px] flex flex-col gap-[18px]">
          <current.Body />
        </div>
      </div>
    </>
  )
}
