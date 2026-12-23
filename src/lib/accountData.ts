import { deleteUser, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Account } from '@/lib/accounts';
import {
  accountExportFilename,
  accountExportJson,
  buildAccountExport,
} from '@/lib/accountExport';
import { downloadBlob } from '@/lib/downloadFile';
import type { Deck, Material, ProgressMap } from '@/types';

const DECKS = 'sanasiiliDecks';
const MATERIALS = 'sanasiiliMaterials';
const PROGRESS = 'sanasiiliProgress';
const SETTINGS = 'sanasiiliSettings';
const ACTIVITY = 'sanasiiliActivity';
const ACCOUNTS = 'sanasiiliAccounts';
const LINKS = 'sanasiiliLinks';
const CHEERS = 'sanasiiliCheers';

async function loadDecks(owner: string): Promise<Deck[]> {
  const snap = await getDocs(
    query(collection(db, DECKS), where('owner', '==', owner))
  );
  return snap.docs.map(item => {
    const data = item.data();
    return {
      id: item.id,
      name: typeof data.name === 'string' ? data.name : 'Nimetön',
      subject: typeof data.subject === 'string' ? data.subject : '',
      cards: Array.isArray(data.cards) ? data.cards : [],
    };
  });
}

async function loadMaterials(owner: string): Promise<Material[]> {
  const snap = await getDocs(
    query(collection(db, MATERIALS), where('owner', '==', owner))
  );
  return snap.docs.map(item => {
    const data = item.data();
    return {
      id: item.id,
      subject: typeof data.subject === 'string' ? data.subject : '',
      title: typeof data.title === 'string' ? data.title : 'Nimetön',
      summary: typeof data.summary === 'string' ? data.summary : '',
      pieces: Array.isArray(data.pieces) ? data.pieces : [],
    };
  });
}

async function loadProgress(email: string): Promise<ProgressMap> {
  const snap = await getDocs(collection(db, PROGRESS, email, 'cards'));
  const progress: ProgressMap = {};
  for (const item of snap.docs) {
    const data = item.data();
    progress[item.id] = {
      deckId: typeof data.deckId === 'string' ? data.deckId : '',
      ab: data.ab ?? {
        correct: 0,
        incorrect: 0,
        streak: 0,
        lastCorrectAt: null,
      },
      ba: data.ba ?? {
        correct: 0,
        incorrect: 0,
        streak: 0,
        lastCorrectAt: null,
      },
    };
  }
  return progress;
}

async function deleteQuery(
  path: string,
  field: string,
  value: string
): Promise<void> {
  const snap = await getDocs(
    query(collection(db, path), where(field, '==', value))
  );
  await Promise.all(snap.docs.map(item => deleteDoc(item.ref)));
}

async function deleteSubcollection(
  parent: string,
  id: string,
  child: string
): Promise<void> {
  const snap = await getDocs(collection(db, parent, id, child));
  await Promise.all(snap.docs.map(item => deleteDoc(item.ref)));
}

/** Downloads the signed-in user's decks, materials and progress as JSON. */
export async function exportAccountData(account: Account): Promise<number> {
  const [decks, materials, progress] = await Promise.all([
    loadDecks(account.email),
    loadMaterials(account.email),
    loadProgress(account.email),
  ]);
  const payload = buildAccountExport({ account, decks, materials, progress });
  downloadBlob(
    new Blob([accountExportJson(payload)], {
      type: 'application/json;charset=utf-8',
    }),
    accountExportFilename(account.email)
  );
  return decks.length + materials.length;
}

/**
 * Removes the signed-in user's Sanasiili data and Firebase account.
 * A parent does not delete a child's lists; those stay with the child.
 */
export async function deleteAccountData(
  user: User,
  account: Account
): Promise<void> {
  const email = account.email;
  await deleteQuery(DECKS, 'owner', email);
  await deleteQuery(MATERIALS, 'owner', email);
  await deleteQuery(LINKS, 'child', email);
  await deleteQuery(LINKS, 'parent', email);
  await deleteQuery(CHEERS, 'to', email);
  await deleteQuery(CHEERS, 'from', email);
  await deleteSubcollection(PROGRESS, email, 'cards');
  await deleteSubcollection(ACTIVITY, email, 'days');
  await Promise.all(
    [PROGRESS, SETTINGS, ACTIVITY, ACCOUNTS].map(async path => {
      const ref = doc(db, path, email);
      const snap = await getDoc(ref);
      if (snap.exists()) await deleteDoc(ref);
    })
  );
  await deleteUser(user);
}
