import type { ReactNode } from 'react'

const P = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const PATHS: Record<string, ReactNode> = {
  move: <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />,
  breathe: <path d="M3 9h11a3 3 0 1 0-3-3M3 15h14a3 3 0 1 1-3 3M3 12h7" />,
  piano: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M8 5v8M12 5v8M16 5v8M8 13v6M12 13v6M16 13v6" /></>,
  language: <><path d="M4 5h16v11H10l-5 4v-4H4z" /><path d="M9.5 13l2.5-5.5 2.5 5.5M10.4 11h3.2" /></>,
  read: <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" />,
  dot: <circle cx="12" cy="12" r="7" />,
  water: <path d="M12 3.5s6.5 7 6.5 11a6.5 6.5 0 0 1-13 0c0-4 6.5-11 6.5-11z" />,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" /></>,
  heart: <path d="M12 20s-8-4.8-8-10.8a4.2 4.2 0 0 1 8-1.8 4.2 4.2 0 0 1 8 1.8c0 6-8 10.8-8 10.8z" />,
  pen: <path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3.5 3.5L8.5 19zM14 6.5l3.5 3.5" />,
  code: <path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5l-3 14" />,
  food: <path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17.5 21V3C15 4.5 14 7 14 10.5V14h3.5" />,
  pill: <><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M9.5 9.5l5 5" /></>,
  leaf: <path d="M5 19C4 10 10 4.5 20 4.5c0 9.5-5.5 15.5-14 14M5 19.5c2-4.5 5-7.5 9-9.5" />,
  music: <><path d="M9 18V5.5l11-2V16" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  nophone: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M4 4l16 16" /></>,
  coin: <><circle cx="12" cy="12" r="8.5" /><path d="M9 8h6M9 11h6M10 8c4 0 4 6 0 6h-1l5 3.5" /></>,
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  star: <path d="M12 3.5l2.6 5.5 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z" />,
}

// eslint-disable-next-line react-refresh/only-export-components
export const RITUAL_ICONS = Object.keys(PATHS)

export function RitualIcon({ icon }: { icon: string }) {
  return <svg {...P}>{PATHS[icon] ?? PATHS.dot}</svg>
}
