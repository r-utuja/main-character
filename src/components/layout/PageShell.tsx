import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { QuickCapture } from './QuickCapture'
import { Sidebar } from './Sidebar'
import { useAutoArchive } from '../../hooks/useTasks'
import { useUserDoc } from '../../hooks/useUserDoc'
import { rgbChannels } from '../../lib/palette'

/** Sidebar + main content. Below 900px the sidebar stacks on top. */
export function PageShell() {
  useAutoArchive()
  const { accent, dotGrid, reduceMotion, compact } = useUserDoc().settings.appearance

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', rgbChannels(accent))
    document.documentElement.classList.toggle('mc-still', reduceMotion)
  }, [accent, reduceMotion])

  return (
    <div className={`${dotGrid ? 'mc-dots' : 'bg-bg'} min-h-screen flex flex-col min-[900px]:flex-row`}>
      <Sidebar />
      <main className="flex-1 min-w-0 px-8 pt-6 pb-10" style={compact ? { zoom: 0.9 } : undefined}>
        <div className="mx-auto max-w-[1240px] flex flex-col gap-6">
          <Outlet />
        </div>
      </main>
      <QuickCapture />
    </div>
  )
}
