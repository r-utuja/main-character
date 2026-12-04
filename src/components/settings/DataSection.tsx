import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import { db } from '../../lib/firebase'
import { toast } from '../../lib/toast'
import { Button } from '../ui/Button'
import { SettingCard } from './fields'

const EXPORT_COLLECTIONS = ['days', 'labels', 'rituals', 'tasks', 'plans', 'sessions', 'expenses', 'parked', 'weeks', 'months', 'habits', 'tickets', 'sprints', 'epics']

async function exportJson(uid: string) {
  try {
    const out: Record<string, unknown> = {}
    out.user = (await getDoc(doc(db, 'users', uid))).data() ?? null
    for (const name of EXPORT_COLLECTIONS) {
      const snap = await getDocs(collection(db, 'users', uid, name))
      out[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]))
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `main-character-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    console.error(err)
    toast("couldn't export right now. check your connection?")
  }
}

export function DataSection() {
  const { user, signOut } = useAuth()
  return (
    <>
      <SettingCard title="export" hint="everything you've saved, as one JSON file.">
        {() => (
          <div>
            <Button variant="ghost" onClick={() => user && void exportJson(user.uid)}>
              export all data (JSON)
            </Button>
          </div>
        )}
      </SettingCard>
      <SettingCard title="account" hint={`signed in as ${user?.email ?? 'you'}`}>
        {() => (
          <div>
            <Button variant="ghost" onClick={() => void signOut()}>
              sign out
            </Button>
          </div>
        )}
      </SettingCard>
    </>
  )
}
