import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { deleteAllData, exportJson, importBackup } from '../../lib/data'
import { parseBackup, type Backup } from '../../lib/data-core'
import { toast } from '../../lib/toast'
import { safeWrite } from '../../lib/write'
import { Button } from '../ui/Button'
import { SettingCard } from './fields'
import { inputCls } from './inputCls'

export function DataSection() {
  const { user, signOut } = useAuth()
  const [pending, setPending] = useState<Backup | null>(null)
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const uid = user?.uid

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    const backup = parseBackup(await file.text())
    if (!backup) toast("that doesn't look like a main character export.")
    setPending(backup)
  }

  const runImport = async (saved: () => void) => {
    if (!uid || !pending) return
    setBusy(true)
    const ok = await safeWrite(() => importBackup(uid, pending), "couldn't import. check your connection?")
    setBusy(false)
    if (ok) {
      setPending(null)
      saved()
    }
  }

  const wipe = async () => {
    if (!uid || word !== 'delete') return
    setBusy(true)
    const ok = await safeWrite(() => deleteAllData(uid), "couldn't delete everything. you need to be online.")
    setBusy(false)
    if (!ok) return
    try {
      localStorage.removeItem('mc.timer')
    } catch {
      /* nothing to clear */
    }
    await signOut()
  }

  return (
    <>
      <SettingCard title="export" hint="everything you've saved, as one JSON file.">
        {() => (
          <Button variant="ghost" className="self-start" onClick={() => uid && void safeWrite(() => exportJson(uid), "couldn't export right now. check your connection?")}>
            export all data (JSON)
          </Button>
        )}
      </SettingCard>

      <SettingCard title="import" hint="items in the file replace the ones with the same id. nothing else is removed.">
        {(saved) => (
          <>
            <input type="file" accept="application/json,.json" aria-label="choose export file" onChange={(e) => void pickFile(e.target.files?.[0])} className="text-sm text-muted" />
            {pending && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">{pending.docs.length} items ready.</span>
                <Button disabled={busy} onClick={() => void runImport(saved)}>
                  import them
                </Button>
              </div>
            )}
          </>
        )}
      </SettingCard>

      <SettingCard title="delete all my data" hint="permanent. export first if you might want it back. type “delete” to confirm.">
        {() => (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void wipe()
            }}
          >
            <input value={word} onChange={(e) => setWord(e.target.value)} aria-label="type delete to confirm" placeholder="delete" className={`${inputCls} w-40`} />
            <Button type="submit" variant="ghost" disabled={word !== 'delete' || busy}>
              delete everything
            </Button>
          </form>
        )}
      </SettingCard>

      <SettingCard title="account" hint={`signed in as ${user?.email ?? 'you'}`}>
        {() => (
          <Button variant="ghost" className="self-start" onClick={() => void signOut()}>
            sign out
          </Button>
        )}
      </SettingCard>
    </>
  )
}
