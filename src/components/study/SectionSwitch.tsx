'use client';

import type { ReactNode } from 'react';
import { Button, HStack } from '@chakra-ui/react';
import { LuBookOpen, LuLanguages } from 'react-icons/lu';
import type { Section } from '@/components/study/types';

export function SectionSwitch({
  section,
  onSection,
}: {
  section: Section;
  onSection: (section: Section) => void;
}) {
  const options: { id: Section; label: string; icon: ReactNode }[] = [
    { id: 'decks', label: 'Sanalistat', icon: <LuLanguages /> },
    { id: 'materials', label: 'Aineistot', icon: <LuBookOpen /> },
  ];
  return (
    <HStack
      role="group"
      aria-label="Osio"
      gap={0}
      mb={{ base: 5, md: 6 }}
      borderBottomWidth="1px"
      borderColor="border"
    >
      {options.map(option => {
        const active = option.id === section;
        return (
          <Button
            key={option.id}
            variant="ghost"
            borderRadius="0"
            px={4}
            minH="44px"
            mb="-1px"
            borderBottomWidth="2px"
            borderColor={active ? 'orange.solid' : 'transparent'}
            color={active ? 'fg' : 'fg.muted'}
            fontWeight={active ? 'semibold' : 'medium'}
            aria-pressed={active}
            onClick={() => onSection(option.id)}
          >
            {option.icon}
            {option.label}
          </Button>
        );
      })}
    </HStack>
  );
}
