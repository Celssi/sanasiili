import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { type AccountRole } from '@/lib/family';

export { checkParents, MAX_PARENTS } from '@/lib/family';

const ACCOUNTS = 'sanasiiliAccounts';
const LINKS = 'sanasiiliLinks';

export type Account = {
  email: string;
  role: AccountRole;
  name: string;
  /** Parents a child has asked for, approved or not. Empty for parents. */
  parents: string[];
};

export type Link = {
  id: string;
  child: string;
  parent: string;
  childName: string;
  status: 'pending' | 'approved';
};

export function linkId(child: string, parent: string): string {
  return `${child}__${parent}`;
}

function toAccount(email: string, data: DocumentData): Account {
  return {
    email,
    role: data.role === 'parent' ? 'parent' : 'child',
    name: typeof data.name === 'string' ? data.name : '',
    parents: Array.isArray(data.parents)
      ? data.parents.filter((item: unknown) => typeof item === 'string')
      : [],
  };
}

function toLink(id: string, data: DocumentData): Link {
  return {
    id,
    child: String(data.child ?? ''),
    parent: String(data.parent ?? ''),
    childName: typeof data.childName === 'string' ? data.childName : '',
    status: data.status === 'approved' ? 'approved' : 'pending',
  };
}

/** The signed-in user's account; null until they have registered. */
export function subscribeAccount(
  email: string,
  onData: (account: Account | null) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    doc(db, ACCOUNTS, email),
    snapshot =>
      onData(snapshot.exists() ? toAccount(email, snapshot.data()) : null),
    error => onError(error)
  );
}

/** Links where `email` is the parent (`as: 'parent'`) or the child. */
export function subscribeLinks(
  email: string,
  as: 'parent' | 'child',
  onData: (links: Link[]) => void,
  onError: (error: Error) => void
) {
  const linksQuery = query(collection(db, LINKS), where(as, '==', email));
  const toLinks = (docs: { id: string; data: () => DocumentData }[]) =>
    docs.map(item => toLink(item.id, item.data()));
  return onSnapshot(
    linksQuery,
    snapshot => onData(toLinks(snapshot.docs)),
    error => onError(error)
  );
}

/** Creates the account and, for a child, a pending request to each parent. */
export async function registerAccount(input: {
  email: string;
  role: AccountRole;
  name: string;
  parents: string[];
}): Promise<void> {
  const batch = writeBatch(db);
  const parents = input.role === 'child' ? input.parents : [];
  batch.set(doc(db, ACCOUNTS, input.email), {
    role: input.role,
    name: input.name,
    parents,
    createdAt: serverTimestamp(),
  });
  for (const parent of parents) {
    batch.set(doc(db, LINKS, linkId(input.email, parent)), {
      child: input.email,
      parent,
      status: 'pending',
      childName: input.name,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

/** Replaces a child's parent list, adding and removing requests to match. */
export async function updateParents(account: Account, next: string[]) {
  const batch = writeBatch(db);
  batch.update(doc(db, ACCOUNTS, account.email), {
    parents: next,
    updatedAt: serverTimestamp(),
  });
  const before = new Set(account.parents);
  const after = new Set(next);
  for (const parent of next.filter(item => !before.has(item))) {
    batch.set(doc(db, LINKS, linkId(account.email, parent)), {
      child: account.email,
      parent,
      status: 'pending',
      childName: account.name,
      createdAt: serverTimestamp(),
    });
  }
  for (const parent of account.parents.filter(item => !after.has(item))) {
    batch.delete(doc(db, LINKS, linkId(account.email, parent)));
  }
  await batch.commit();
}

export async function approveLink(id: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, LINKS, id), {
    status: 'approved',
    approvedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Declines a request or ends an approved link. */
export async function removeLink(id: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, LINKS, id));
  await batch.commit();
}
