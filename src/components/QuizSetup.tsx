'use client';

import { Box, Button, Heading, Text, VStack } from '@chakra-ui/react';
import { choiceAvailable, type StudyCard } from '@/lib/scheduling';
import type { Deck, DirectionMode, StudyMode } from '@/types';

const DIRECTIONS: { id: DirectionMode; label: string }[] = [
  { id: 'ab', label: 'A:sta B:hen' },
  { id: 'ba', label: 'B:stä A:han' },
  { id: 'mixed', label: 'Sekaisin' },
];

const MODES: { id: StudyMode; label: string; hint: string }[] = [
  {
    id: 'type',
    label: 'Kirjoita',
    hint: 'Kirjoita vastaus itse.',
  },
  {
    id: 'think',
    label: 'Ajattele',
    hint: 'Mieti vastaus ja merkitse se itse.',
  },
  {
    id: 'choice',
    label: 'Monivalinta',
    hint: 'Kolme vaihtoehtoa, joista kaksi on muista korteista.',
  },
];

export function QuizSetup({
  decks,
  selectedIds,
  direction,
  mode,
  onDirection,
  onMode,
  onStart,
  onCancel,
}: {
  decks: Deck[];
  selectedIds: string[];
  direction: DirectionMode;
  mode: StudyMode;
  onDirection: (direction: DirectionMode) => void;
  onMode: (mode: StudyMode) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const selectedIdSet = new Set(selectedIds);
  const selected = decks.filter(deck => selectedIdSet.has(deck.id));
  const cards: StudyCard[] = selected.flatMap(deck =>
    deck.cards.map(card => ({ ...card, deckId: deck.id }))
  );
  const choiceOk = mode !== 'choice' || choiceAvailable(cards, direction);
  const canStart = cards.length > 0 && choiceOk;

  return (
    <VStack align="stretch" gap={5}>
      <Box>
        <Heading as="h1" size="2xl" letterSpacing="-0.03em">
          Kysely
        </Heading>
        <Text color="gray.600" mt={1}>
          {selected.length === 0
            ? 'Valitse vähintään yksi kokonaisuus.'
            : `${selected.map(deck => deck.name).join(', ')} · ${cards.length} korttia`}
        </Text>
      </Box>
      <Box>
        <Text fontWeight="medium" mb={2}>
          Suunta
        </Text>
        <Box
          display="grid"
          gridTemplateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }}
          gap={2}
        >
          {DIRECTIONS.map(item => {
            const active = direction === item.id;
            return (
              <Button
                key={item.id}
                borderRadius="xl"
                minH="48px"
                variant="outline"
                bg={active ? 'orange.50' : 'bg.panel'}
                borderColor={active ? 'orange.700' : 'blackAlpha.200'}
                color="gray.900"
                onClick={() => onDirection(item.id)}
                aria-pressed={active}
              >
                {item.label}
              </Button>
            );
          })}
        </Box>
      </Box>
      <Box>
        <Text fontWeight="medium" mb={2}>
          Tapa
        </Text>
        <VStack align="stretch" gap={2}>
          {MODES.map(item => {
            const active = mode === item.id;
            return (
              <Button
                key={item.id}
                justifyContent="flex-start"
                borderRadius="xl"
                variant="outline"
                bg={active ? 'orange.50' : 'bg.panel'}
                borderColor={active ? 'orange.700' : 'blackAlpha.200'}
                color="gray.900"
                onClick={() => onMode(item.id)}
                h="auto"
                minH="64px"
                py={3}
                px={4}
                whiteSpace="normal"
                aria-pressed={active}
              >
                <Box textAlign="left">
                  <Text fontWeight="semibold">{item.label}</Text>
                  <Text fontSize="sm" color="gray.600" fontWeight="normal">
                    {item.hint}
                  </Text>
                </Box>
              </Button>
            );
          })}
        </VStack>
      </Box>
      {mode === 'choice' && !choiceOk && cards.length > 0 && (
        <Text color="red.700">
          Monivalinta tarvitsee vähintään kolme korttia, joista löytyy kaksi
          erilaista väärää vastausta.
        </Text>
      )}
      <Box display="flex" flexDirection={{ base: 'column', sm: 'row' }} gap={2}>
        <Button
          colorPalette="orange"
          borderRadius="full"
          minH="48px"
          disabled={!canStart}
          onClick={onStart}
        >
          Aloita
        </Button>
        <Button
          variant="ghost"
          borderRadius="full"
          minH="48px"
          onClick={onCancel}
        >
          Peruuta
        </Button>
      </Box>
    </VStack>
  );
}
