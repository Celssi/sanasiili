'use client';

import {
  Box,
  Button,
  Checkbox,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuChartColumn,
  LuPencil,
  LuPlay,
  LuPlus,
  LuSparkles,
  LuX,
} from 'react-icons/lu';
import { accuracyPercent, deckTotals } from '@/lib/scheduling';
import {
  ActionBar,
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
} from '@/components/ui/layout';
import type { NameForms } from '@/lib/family';
import type { Deck, ProgressMap } from '@/types';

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
  onToggle?: () => void;
  onEdit: () => void;
  onStats: () => void;
  /** Missing when the viewer manages someone else's lists. */
  onQuiz?: () => void;
}) {
  const totals = deckTotals(deck.cards, progress);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const total = deck.cards.length;
  const done = total > 0 && totals.known === total;

  return (
    <Panel
      p={{ base: 4, md: 5 }}
      borderColor={checked ? 'orange.700' : 'border'}
      outline={checked ? '1px solid' : 'none'}
      outlineColor="orange.700"
      transition="border-color 0.15s, box-shadow 0.15s"
      _hover={{ shadow: 'raised' }}
    >
      <HStack align="flex-start" gap={3}>
        {onToggle ? (
          <Checkbox.Root
            checked={checked}
            onCheckedChange={onToggle}
            colorPalette="orange"
            size="lg"
            p={2.5}
            m={-2.5}
            mt={-2}
            cursor="pointer"
          >
            <Checkbox.HiddenInput aria-label={`Valitse ${deck.name}`} />
            <Checkbox.Control borderRadius="md" cursor="pointer" />
          </Checkbox.Root>
        ) : null}
        <VStack align="stretch" gap={3} flex="1" minW={0}>
          <Box>
            <Text
              fontWeight="semibold"
              fontSize="lg"
              lineHeight="short"
              overflowWrap="anywhere"
            >
              {deck.name}
            </Text>
            <Text color="fg.muted" fontSize="sm" mt={0.5}>
              {total} {total === 1 ? 'kortti' : 'korttia'}
              {percent === null
                ? ' · ei vielä kerrattu'
                : ` · ${percent} % oikein`}
            </Text>
          </Box>
          <Box>
            <ProgressBar
              value={totals.known}
              max={total}
              tone={done ? 'green' : 'orange'}
            />
            <Text fontSize="xs" color="fg.subtle" mt={1.5}>
              {done ? 'Kaikki hallussa' : `${totals.known}/${total} hallussa`}
            </Text>
          </Box>
          <HStack gap={2}>
            {onQuiz ? (
              <Button
                colorPalette="orange"
                borderRadius="full"
                minH="44px"
                flex={{ base: 1, sm: '0 0 auto' }}
                px={5}
                onClick={onQuiz}
              >
                <LuPlay />
                Kysy
              </Button>
            ) : (
              <Button
                variant="outline"
                borderRadius="full"
                minH="44px"
                flex={{ base: 1, sm: '0 0 auto' }}
                px={5}
                borderColor="border.emphasized"
                onClick={onStats}
              >
                <LuChartColumn />
                Tulokset
              </Button>
            )}
            <IconButton
              aria-label={`Muokkaa: ${deck.name}`}
              title="Muokkaa"
              variant="outline"
              borderRadius="full"
              boxSize="44px"
              borderColor="border.emphasized"
              onClick={onEdit}
            >
              <LuPencil />
            </IconButton>
            {onQuiz ? (
              <IconButton
                aria-label={`Tilastot: ${deck.name}`}
                title="Tilastot"
                variant="outline"
                borderRadius="full"
                boxSize="44px"
                borderColor="border.emphasized"
                onClick={onStats}
              >
                <LuChartColumn />
              </IconButton>
            ) : null}
          </HStack>
        </VStack>
      </HStack>
    </Panel>
  );
}

function EmptyState({
  owner,
  onCreate,
}: {
  owner: NameForms | null;
  onCreate: () => void;
}) {
  return (
    <Panel p={{ base: 6, md: 10 }} textAlign="center">
      <Flex
        boxSize="56px"
        mx="auto"
        mb={4}
        borderRadius="2xl"
        bg="orange.subtle"
        color="orange.800"
        align="center"
        justify="center"
        fontSize="2xl"
      >
        <LuSparkles />
      </Flex>
      <Text fontWeight="semibold" fontSize="lg">
        Ei vielä kokonaisuuksia
      </Text>
      <Text color="fg.muted" mt={1} maxW="sm" mx="auto">
        {owner
          ? `Luo ensimmäinen sanalista ${owner.allative}.`
          : 'Luo ensimmäinen sanalista.'}{' '}
        Kirjoita yksi kortti per rivi, esimerkiksi{' '}
        <Text as="span" fontFamily="mono" color="fg">
          kissa;cat
        </Text>
        .
      </Text>
      <Button
        colorPalette="orange"
        borderRadius="full"
        minH="44px"
        mt={5}
        onClick={onCreate}
      >
        <LuPlus />
        Luo kokonaisuus
      </Button>
    </Panel>
  );
}

function Overview({
  decks,
  progress,
}: {
  decks: Deck[];
  progress: ProgressMap;
}) {
  const cards = decks.flatMap(deck => deck.cards);
  const totals = deckTotals(cards, progress);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const answers = totals.correct + totals.incorrect;
  return (
    <SimpleGrid columns={3} gap={{ base: 2, md: 3 }}>
      <StatTile label="Kortteja" value={cards.length} />
      <StatTile label="Hallussa" value={totals.known} />
      <StatTile
        label="Oikein"
        value={percent === null ? '–' : `${percent} %`}
        hint={answers > 0 ? `${answers} vastausta` : undefined}
      />
    </SimpleGrid>
  );
}

export function DeckList({
  decks,
  progress,
  selectedIds,
  onToggle,
  onToggleAll,
  onClearSelection,
  onCreate,
  onEdit,
  onStats,
  onQuiz,
  onQuizSelected,
  owner,
}: {
  decks: Deck[];
  progress: ProgressMap;
  selectedIds: string[];
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onClearSelection: () => void;
  onCreate: () => void;
  onEdit: (id: string) => void;
  onStats: (id: string) => void;
  onQuiz: (id: string) => void;
  onQuizSelected: () => void;
  /** Set when a parent is managing someone else's lists. */
  owner: NameForms | null;
}) {
  const studying = owner === null;
  const selected = new Set(selectedIds);
  const allSelected = decks.length > 0 && selected.size === decks.length;
  const selectedCards = decks
    .filter(deck => selected.has(deck.id))
    .reduce((sum, deck) => sum + deck.cards.length, 0);

  return (
    <VStack align="stretch" gap={5}>
      <PageHeader
        title={owner ? `${owner.genitive} kokonaisuudet` : 'Kokonaisuudet'}
        subtitle={
          owner
            ? `Voit lisätä ja muokata ${owner.genitive} listoja ja katsoa hänen tuloksiaan.`
            : 'Omat sanalistasi ja tuloksesi.'
        }
        actions={
          decks.length > 0 ? (
            <Button
              colorPalette="orange"
              borderRadius="full"
              minH="44px"
              w={{ base: 'full', sm: 'auto' }}
              onClick={onCreate}
            >
              <LuPlus />
              Uusi kokonaisuus
            </Button>
          ) : null
        }
      />
      {decks.length === 0 ? (
        <EmptyState owner={owner} onCreate={onCreate} />
      ) : (
        <>
          <Overview decks={decks} progress={progress} />
          {studying ? (
            <HStack justify="space-between" gap={3} mt={1}>
              <Text fontSize="sm" color="fg.muted">
                Valitse useampi, niin voit kerrata ne yhdessä.
              </Text>
              {decks.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  borderRadius="full"
                  flexShrink={0}
                  color="orange.800"
                  onClick={onToggleAll}
                >
                  {allSelected ? 'Poista valinnat' : 'Valitse kaikki'}
                </Button>
              ) : null}
            </HStack>
          ) : null}
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
            {decks.map(deck => (
              <DeckCard
                key={deck.id}
                deck={deck}
                progress={progress}
                checked={selected.has(deck.id)}
                onToggle={studying ? () => onToggle(deck.id) : undefined}
                onEdit={() => onEdit(deck.id)}
                onStats={() => onStats(deck.id)}
                onQuiz={studying ? () => onQuiz(deck.id) : undefined}
              />
            ))}
          </SimpleGrid>
        </>
      )}
      {studying && selectedIds.length > 0 && (
        <ActionBar alwaysFixed>
          <HStack gap={2}>
            <IconButton
              aria-label="Tyhjennä valinnat"
              variant="outline"
              borderRadius="full"
              boxSize="48px"
              bg="bg.panel"
              borderColor="border.emphasized"
              onClick={onClearSelection}
            >
              <LuX />
            </IconButton>
            <Button
              flex="1"
              size="lg"
              colorPalette="orange"
              borderRadius="full"
              minH="48px"
              shadow="raised"
              onClick={onQuizSelected}
            >
              <LuPlay />
              Kysy valituista ({selectedIds.length})
              <Text
                as="span"
                fontWeight="normal"
                opacity={0.8}
                display={{ base: 'none', sm: 'inline' }}
              >
                · {selectedCards} korttia
              </Text>
            </Button>
          </HStack>
        </ActionBar>
      )}
    </VStack>
  );
}
