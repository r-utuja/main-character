// Pure checks for an exported backup file.
export const COLLECTIONS = ['days', 'labels', 'rituals', 'tasks', 'entries', 'goals', 'milestones', 'plans', 'sessions', 'expenses', 'parked', 'weeks', 'months', 'habits', 'tickets', 'sprints', 'epics']

export type Doc = Record<string, unknown>

export interface Backup {
  user: Doc | null
  docs: { collection: string; id: string; data: Doc }[]
}

const isDoc = (v: unknown): v is Doc => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Reads an export file. null when it isn't one. Unknown collections and malformed entries are skipped. */
export function parseBackup(text: string): Backup | null {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!isDoc(raw)) return null
  const docs: Backup['docs'] = []
  for (const name of COLLECTIONS) {
    const group = raw[name]
    if (!isDoc(group)) continue
    for (const [id, data] of Object.entries(group)) if (isDoc(data) && id && !id.includes('/')) docs.push({ collection: name, id, data })
  }
  const user = isDoc(raw.user) ? raw.user : null
  return user || docs.length ? { user, docs } : null
}
