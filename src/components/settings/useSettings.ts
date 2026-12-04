import { doc, updateDoc } from 'firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import { useUserDoc } from '../../hooks/useUserDoc'
import { db } from '../../lib/firebase'
import { safeWrite } from '../../lib/write'

/** Settings that live on the user document. Dotted keys update nested fields. */
export function useSettings() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const save = (data: Record<string, unknown>) => {
    if (user) void safeWrite(() => updateDoc(doc(db, 'users', user.uid), data))
  }
  return { settings, save, uid: user?.uid }
}
