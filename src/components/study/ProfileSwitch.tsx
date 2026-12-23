'use client';

import { Button, HStack } from '@chakra-ui/react';
import { nameForms } from '@/lib/family';

export function ProfileSwitch({
  email,
  owners,
  owner,
  onOwner,
}: {
  email: string;
  owners: { email: string; name: string }[];
  owner: string;
  onOwner: (owner: string) => void;
}) {
  const options = [email, ...owners.map(item => item.email)];
  const names = new Map(owners.map(item => [item.email, item.name]));
  return (
    <HStack
      role="group"
      aria-label="Kenen listat"
      gap={1}
      p={1}
      mb={{ base: 5, md: 6 }}
      bg="bg.subtle"
      borderRadius="full"
      w={{ base: 'full', sm: 'fit-content' }}
    >
      {options.map(item => {
        const active = item === owner;
        return (
          <Button
            key={item}
            size="sm"
            flex={{ base: 1, sm: 'none' }}
            px={4}
            borderRadius="full"
            variant={active ? 'solid' : 'ghost'}
            bg={active ? 'bg.panel' : 'transparent'}
            color={active ? 'fg' : 'fg.muted'}
            shadow={active ? 'card' : 'none'}
            _hover={{ bg: active ? 'bg.panel' : 'bg.muted' }}
            aria-pressed={active}
            onClick={() => onOwner(item)}
          >
            {item === email
              ? 'Omat listat'
              : `${nameForms(names.get(item) ?? item).genitive} listat`}
          </Button>
        );
      })}
    </HStack>
  );
}
