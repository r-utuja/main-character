// Firestore writes for tracked time blocks.
import { collection, deleteDoc, doc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { pieceTimes, type Piece } from './timeline'
import { safeWrite } from './write'
import type { Entry } from '../types'

export type BlockData = Pick<Entry, 'labelId' | 'source'> & { note?: string; sessionId?: string }

/** Save a placed block. The first piece keeps `id`; a block running into another day gets one entry per day. */
export function saveBlock(uid: string, pieces: Piece[], data: BlockData, dayStartHour: number, id?: string) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    const col = collection(db, 'users', uid, 'entries')
    pieces.forEach((piece, i) => {
      const ref = i === 0 && id ? doc(col, id) : doc(col)
      const note = data.note?.trim()
      batch.set(ref, {
        date: piece.date,
        ...pieceTimes(piece, dayStartHour),
        labelId: data.labelId || null,
        source: data.source,
        ...(note ? { note } : {}),
        ...(data.sessionId ? { sessionId: data.sessionId } : {}),
      })
    })
    await batch.commit()
  })
}

export function deleteEntry(uid: string, id: string) {
  void safeWrite(() => deleteDoc(doc(db, 'users', uid, 'entries', id)))
}
