// Export, import and delete everything under users/{uid}.
import { collection, doc, getDoc, getDocs, getDocsFromServer, writeBatch } from 'firebase/firestore'
import { COLLECTIONS, type Backup } from './data-core'
import { db } from './firebase'
import { ALL_STEPS, SCHEMA, runMigration } from './migrate'

export async function exportJson(uid: string) {
  const out: Record<string, unknown> = {}
  out.user = (await getDoc(doc(db, 'users', uid))).data() ?? null
  for (const name of COLLECTIONS) {
    const snap = await getDocs(collection(db, 'users', uid, name))
    out[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]))
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `main-character-export-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Documents in the file replace the ones with the same id. Nothing else is removed. */
export async function importBackup(uid: string, backup: Backup) {
  for (let i = 0; i < backup.docs.length; i += 400) {
    const batch = writeBatch(db)
    for (const d of backup.docs.slice(i, i + 400)) batch.set(doc(db, 'users', uid, d.collection, d.id), d.data)
    await batch.commit()
  }
  if (!backup.user) return
  // an older backup has to go through the missing migration steps again
  const version = Number(backup.user.schemaVersion) || 1
  const old = version < SCHEMA
  const redo = Object.fromEntries(ALL_STEPS.slice(version >= 2 ? 4 : 0).map((s) => [s, false]))
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', uid), { ...backup.user, ...(old ? { schemaVersion: version, migrated: redo } : {}) }, { merge: true })
  await batch.commit()
  if (old) await runMigration(uid)
}

/** Permanently removes every document. Reads from the server so nothing is missed. */
export async function deleteAllData(uid: string) {
  for (const name of COLLECTIONS) {
    const snap = await getDocsFromServer(collection(db, 'users', uid, name))
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db)
      for (const d of snap.docs.slice(i, i + 400)) batch.delete(d.ref)
      await batch.commit()
    }
  }
  const batch = writeBatch(db)
  batch.delete(doc(db, 'users', uid))
  await batch.commit()
}
