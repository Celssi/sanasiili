import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

const CHEERS = 'sanasiiliCheers';

/** A short message of encouragement from a parent to a child. */
export type Cheer = {
  id: string;
  from: string;
  fromName: string;
  to: string;
  text: string;
  sentAt: number;
  read: boolean;
};

function millis(value: unknown): number {
  const stamp = value as { toMillis?: () => number } | null | undefined;
  // A pending server timestamp is null locally; treat it as just now.
  return typeof stamp?.toMillis === 'function' ? stamp.toMillis() : Date.now();
}

function toCheer(id: string, data: DocumentData): Cheer {
  return {
    id,
    from: String(data.from ?? ''),
    fromName: typeof data.fromName === 'string' ? data.fromName : '',
    to: String(data.to ?? ''),
    text: typeof data.text === 'string' ? data.text : '',
    sentAt: millis(data.sentAt),
    read: Boolean(data.readAt),
  };
}

/** Cheers to `email` (`as: 'to'`) or sent by them (`as: 'from'`), newest first. */
export function subscribeCheers(
  email: string,
  as: 'to' | 'from',
  onData: (cheers: Cheer[]) => void,
  onError: (error: Error) => void
) {
  const cheersQuery = query(collection(db, CHEERS), where(as, '==', email));
  return onSnapshot(
    cheersQuery,
    snapshot =>
      onData(
        snapshot.docs
          .map(item => toCheer(item.id, item.data()))
          .sort((left, right) => right.sentAt - left.sentAt)
      ),
    error => onError(error)
  );
}

export async function sendCheer(input: {
  from: string;
  fromName: string;
  to: string;
  text: string;
}): Promise<void> {
  await addDoc(collection(db, CHEERS), {
    from: input.from,
    fromName: input.fromName,
    to: input.to,
    text: input.text,
    sentAt: serverTimestamp(),
  });
}

export async function markCheerRead(id: string): Promise<void> {
  await updateDoc(doc(db, CHEERS, id), { readAt: serverTimestamp() });
}

export async function deleteCheer(id: string): Promise<void> {
  await deleteDoc(doc(db, CHEERS, id));
}
