'use client';

import { Box, Button, Heading, HStack, Text, VStack } from '@chakra-ui/react';
import { accuracyPercent, deckTotals } from '@/lib/scheduling';
import type { Deck, ProgressMap } from '@/types';

export function DeckList({
  decks,
  progress,
  selectedIds,
  onToggle,
  onToggleAll,
  onCreate,
  onEdit,
  onStats,
  onQuiz,
  onQuizSelected,
}: {
  decks: Deck[];
  progress: ProgressMap;
  selectedIds: string[];
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onCreate: () => void;
  onEdit: (id: string) => void;
  onStats: (id: string) => void;
  onQuiz: (id: string) => void;
  onQuizSelected: () => void;
}) {
  const selected = new Set(selectedIds);
  const allSelected = decks.length > 0 && selected.size === decks.length;

  return (
    <VStack align="stretch" gap={4}>
      <HStack justify="space-between" gap={3} flexWrap="wrap">
        <Heading as="h1" size="xl">
          Kokonaisuudet
        </Heading>
        <Button colorPalette="orange" borderRadius="full" onClick={onCreate}>
          Uusi kokonaisuus
        </Button>
      </HStack>
      <Text color="gray.600">
        Listat ovat yhteisiä. Oikeat ja väärät vastaukset sekä kertauspaino ovat
        henkilökohtaisia.
      </Text>
      {decks.length > 0 && (
        <HStack justify="space-between" gap={3} flexWrap="wrap">
          <Button variant="ghost" size="sm" onClick={onToggleAll}>
            {allSelected ? 'Poista valinnat' : 'Valitse kaikki'}
          </Button>
          <Button
            variant="outline"
            borderRadius="full"
            disabled={selectedIds.length === 0}
            onClick={onQuizSelected}
          >
            Kysy valituista ({selectedIds.length})
          </Button>
        </HStack>
      )}
      {decks.length === 0 && (
        <Box
          bg="bg.panel"
          borderWidth="1px"
          borderColor="blackAlpha.100"
          borderRadius="2xl"
          p={6}
        >
          <Text>
            Ei vielä kokonaisuuksia. Lisää ensimmäinen lista, yksi kortti per
            rivi muodossa A-puoli;B-puoli.
          </Text>
        </Box>
      )}
      {decks.map(deck => {
        const totals = deckTotals(deck.cards, progress);
        const percent = accuracyPercent(totals.correct, totals.incorrect);
        const checked = selected.has(deck.id);
        return (
          <Box
            key={deck.id}
            bg="bg.panel"
            borderWidth="1px"
            borderColor={checked ? 'orange.700' : 'blackAlpha.100'}
            borderRadius="2xl"
            p={4}
          >
            <HStack align="flex-start" gap={3}>
              <input
                type="checkbox"
                checked={checked}
                aria-label={`Valitse ${deck.name}`}
                onChange={() => onToggle(deck.id)}
                style={{ width: 20, height: 20, marginTop: 4 }}
              />
              <VStack align="stretch" gap={3} flex="1">
                <Box>
                  <Text fontWeight="semibold" fontSize="lg">
                    {deck.name}
                  </Text>
                  <Text color="gray.600" fontSize="sm">
                    {deck.cards.length} korttia
                    {percent === null
                      ? ' · ei vielä vastauksia'
                      : ` · oikein ${percent}%`}
                    {` · hallussa ${totals.known}/${deck.cards.length}`}
                  </Text>
                </Box>
                <HStack gap={2} flexWrap="wrap">
                  <Button
                    size="sm"
                    borderRadius="full"
                    onClick={() => onQuiz(deck.id)}
                  >
                    Kysy
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    borderRadius="full"
                    onClick={() => onEdit(deck.id)}
                  >
                    Muokkaa
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    borderRadius="full"
                    onClick={() => onStats(deck.id)}
                  >
                    Tilastot
                  </Button>
                </HStack>
              </VStack>
            </HStack>
          </Box>
        );
      })}
    </VStack>
  );
}
