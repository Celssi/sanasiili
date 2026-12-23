'use client';

import { useEffect, useState } from 'react';
import { Button, HStack, Text } from '@chakra-ui/react';
import { ParentRequests } from '@/components/FamilyPage';
import { CheersBanner } from '@/components/CheersBanner';
import { subscribeCheers, type Cheer } from '@/lib/cheers';
import type { Account, Link } from '@/lib/accounts';

export function FamilyBanner({
  account,
  links,
  cheers,
  onOpen,
}: {
  account: Account;
  links: Link[];
  cheers: Cheer[];
  onOpen: () => void;
}) {
  return account.role === 'parent' ? (
    <ParentRequests links={links} />
  ) : (
    <>
      <CheersBanner cheers={cheers} />
      <ChildPendingNotice links={links} onOpen={onOpen} />
    </>
  );
}

/** Cheers sent to a child account; parents receive none. */
export function useCheers(account: Account) {
  const [cheers, setCheers] = useState<Cheer[]>([]);
  useEffect(() => {
    if (account.role !== 'child') return;
    return subscribeCheers(account.email, 'to', setCheers, err =>
      console.warn('Cheers unavailable', err)
    );
  }, [account.email, account.role]);
  return cheers;
}

/** Reminds a child that a parent has not approved the request yet. */
function ChildPendingNotice({
  links,
  onOpen,
}: {
  links: Link[];
  onOpen: () => void;
}) {
  const pending = links.filter(link => link.status === 'pending');
  if (pending.length === 0) return null;
  return (
    <HStack
      bg="orange.subtle"
      borderRadius="xl"
      px={4}
      py={3}
      mb={5}
      gap={3}
      justify="space-between"
      flexWrap="wrap"
    >
      <Text fontSize="sm">
        Odottaa vanhemman hyväksyntää:{' '}
        {pending.map(link => link.parent).join(', ')}
      </Text>
      <Button size="xs" variant="ghost" borderRadius="full" onClick={onOpen}>
        Vanhemmat
      </Button>
    </HStack>
  );
}
