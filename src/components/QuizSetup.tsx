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
      <Heading as="h1" size="xl">
        Kysely
      </Heading>
      <Text color="gray.600">
        {selected.length === 0
          ? 'Valitse vähintään yksi kokonaisuus.'
          : `${selected.map(deck => deck.name).join(', ')} · ${cards.length} korttia`}
      </Text>
      <Box>
        <Text fontWeight="medium" mb={2}>
          Suunta
        </Text>
        <Box display="flex" gap={2} flexWrap="wrap">
          {DIRECTIONS.map(item => (
            <Button
              key={item.id}
              borderRadius="full"
              variant={direction === item.id ? 'solid' : 'outline'}
              colorPalette={direction === item.id ? 'orange' : 'gray'}
              onClick={() => onDirection(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </Box>
      </Box>
      <Box>
        <Text fontWeight="medium" mb={2}>
          Tapa
        </Text>
        <VStack align="stretch" gap={2}>
          {MODES.map(item => (
            <Button
              key={item.id}
              justifyContent="flex-start"
              borderRadius="xl"
              variant={mode === item.id ? 'solid' : 'outline'}
              colorPalette={mode === item.id ? 'orange' : 'gray'}
              onClick={() => onMode(item.id)}
              h="auto"
              py={3}
              whiteSpace="normal"
            >
              <Box textAlign="left">
                <Text fontWeight="semibold">{item.label}</Text>
                <Text fontSize="sm" opacity={0.85}>
                  {item.hint}
                </Text>
              </Box>
            </Button>
          ))}
        </VStack>
      </Box>
      {mode === 'choice' && !choiceOk && cards.length > 0 && (
        <Text color="red.700">
          Monivalinta tarvitsee vähintään kolme korttia, joista löytyy kaksi
          erilaista väärää vastausta.
        </Text>
      )}
      <Box display="flex" gap={2}>
        <Button
          colorPalette="orange"
          borderRadius="full"
          disabled={!canStart}
          onClick={onStart}
        >
          Aloita
        </Button>
        <Button variant="ghost" borderRadius="full" onClick={onCancel}>
          Peruuta
        </Button>
      </Box>
    </VStack>
  );
}
