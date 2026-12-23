'use client';

import { useEffect, useState } from 'react';
import { nameForms } from '@/lib/family';
import { subscribeLinks, type Account, type Link } from '@/lib/accounts';

/** Children whose parent link this account has approved. */
function approvedChildren(account: Account, links: Link[]) {
  if (account.role !== 'parent') return [];
  return links
    .filter(link => link.status === 'approved')
    .map(link => ({ email: link.child, name: link.childName }));
}

/**
 * Family links and whose lists are on screen. Falls back to the own lists
 * if a parent link is removed meanwhile.
 */
export function useFamily(account: Account) {
  const email = account.email;
  // Parents see their links as parent; children see theirs as child.
  const [links, setLinks] = useState<Link[]>([]);
  const [chosenOwner, setOwner] = useState(email);
  useEffect(
    () =>
      subscribeLinks(email, account.role, setLinks, err =>
        console.warn('Family links unavailable', err)
      ),
    [email, account.role]
  );
  const children = approvedChildren(account, links);
  const child = children.find(item => item.email === chosenOwner) ?? null;
  const owner = child?.email ?? email;
  return {
    links,
    children,
    child,
    owner,
    managed: child ? nameForms(child.name) : null,
    isOwn: owner === email,
    // A child with an approved parent leaves level and goal to the parent.
    levelLocked:
      owner === email &&
      account.role === 'child' &&
      links.some(link => link.status === 'approved'),
    setOwner,
  };
}
