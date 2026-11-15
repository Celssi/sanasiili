'use client';

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { accuracyPercent, deckTotals } from '@/lib/scheduling';
import type { Deck, ProgressMap } from '@/types';

function Meter({ value, max }: { value: number; max: number }) {
  const percent = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <Box
      h="6px"
      bg="orange.100"
      borderRadius="full"
      overflow="hidden"
      aria-hidden
    >
      <Box h="full" w={`${percent}%`} bg="orange.700" borderRadius="full" />
    </Box>
  );
}

function DeckCard({
  deck,
  progress,
  checked,
  onToggle,
  onEdit,
  onStats,
  onQuiz,
}: {
  deck: Deck;
  progress: ProgressMap;
  checked: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onStats: () => void;
  onQuiz: () => void;
}) {
  const totals = deckTotals(deck.cards, progress);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const summary =
    percent === null
      ? 'Ei vielä vastauksia'
      : `Oikein ${percent}% · hallussa ${totals.known}/${deck.cards.length}`;

  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderColor={checked ? 'orange.700' : 'blackAlpha.100'}
      borderRadius="2xl"
      p={3}
      shadow="xs"
    >
      <HStack align="flex-start" gap={1}>
        <Box
          as="label"
          display="flex"
          alignItems="center"
          justifyContent="center"
          boxSize="44px"
          flexShrink={0}
          borderRadius="xl"
          cursor="pointer"
        >
          <input
            type="checkbox"
            checked={checked}
            aria-label={`Valitse ${deck.name}`}
            onChange={onToggle}
            style={{ width: 22, height: 22, accentColor: '#9a3412' }}
          />
        </Box>
        <VStack align="stretch" gap={3} flex="1" minW={0} py={1.5} pr={1}>
          <Box>
            <Text fontWeight="semibold" fontSize="lg" lineHeight="short">
              {deck.name}
            </Text>
            <Text color="gray.600" fontSize="sm" mt={1}>
              {deck.cards.length} korttia · {summary}
            </Text>
          </Box>
          <Meter value={totals.known} max={deck.cards.length} />
          <Flex gap={2} wrap="wrap">
            <Button
              size="sm"
              borderRadius="full"
              minH="44px"
              flex={{ base: '1 1 100%', sm: '0 0 auto' }}
              colorPalette="orange"
              onClick={onQuiz}
            >
              Kysy
            </Button>
            <Button
              size="sm"
              variant="outline"
              borderRadius="full"
              minH="44px"
              flex="1"
              onClick={onEdit}
            >
              Muokkaa
            </Button>
            <Button
              size="sm"
              variant="ghost"
              borderRadius="full"
              minH="44px"
              flex="1"
              onClick={onStats}
            >
              Tilastot
            </Button>
          </Flex>
        </VStack>
      </HStack>
    </Box>
  );
}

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
    <VStack align="stretch" gap={4} pb={selectedIds.length > 0 ? 24 : 0}>
      <Flex
        direction={{ base: 'column', sm: 'row' }}
        justify="space-between"
        align={{ sm: 'flex-end' }}
        gap={3}
      >
        <Box>
          <Heading as="h1" size="2xl" letterSpacing="-0.03em">
            Kokonaisuudet
          </Heading>
          <Text color="gray.600" mt={1}>
            Listat ovat yhteisiä. Kertaus ja tilastot ovat omiasi.
          </Text>
        </Box>
        <Button
          colorPalette="orange"
          borderRadius="full"
          minH="44px"
          w={{ base: 'full', sm: 'auto' }}
          onClick={onCreate}
        >
          Uusi kokonaisuus
        </Button>
      </Flex>
      {decks.length > 0 && (
        <HStack>
          <Button variant="ghost" size="sm" minH="40px" onClick={onToggleAll}>
            {allSelected ? 'Poista valinnat' : 'Valitse kaikki'}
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
          <Text fontWeight="medium" mb={1}>
            Ei vielä kokonaisuuksia
          </Text>
          <Text color="gray.600">
            Lisää ensimmäinen lista. Yksi kortti per rivi, muodossa
            A-puoli;B-puoli.
          </Text>
        </Box>
      )}
      {decks.map(deck => (
        <DeckCard
          key={deck.id}
          deck={deck}
          progress={progress}
          checked={selected.has(deck.id)}
          onToggle={() => onToggle(deck.id)}
          onEdit={() => onEdit(deck.id)}
          onStats={() => onStats(deck.id)}
          onQuiz={() => onQuiz(deck.id)}
        />
      ))}
      {selectedIds.length > 0 && (
        <Box
          position="fixed"
          left={0}
          right={0}
          bottom={0}
          zIndex={20}
          px={4}
          pt={3}
          pb="max(0.75rem, env(safe-area-inset-bottom))"
          bg="bg.canvas"
          borderTopWidth="1px"
          borderColor="blackAlpha.100"
        >
          <Box maxW="3xl" mx="auto">
            <Button
              w="full"
              size="lg"
              colorPalette="orange"
              borderRadius="full"
              onClick={onQuizSelected}
            >
              Kysy valituista ({selectedIds.length})
            </Button>
          </Box>
        </Box>
      )}
    </VStack>
  );
}
