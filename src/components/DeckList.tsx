'use client';

import {
  Box,
  Button,
  Checkbox,
  Flex,
  Heading,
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
import { useNow } from '@/hooks/useNow';
import { groupBySubject, NO_SUBJECT_LABEL, subjectsOf } from '@/lib/subjects';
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
  const now = useNow();
  const totals = deckTotals(deck.cards, progress, now);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const total = deck.cards.length;
  const done = total > 0 && totals.known === total;

  return (
    <Panel
      p={{ base: 4, md: 5 }}
      borderColor={checked ? 'orange.solid' : 'border'}
      outline={checked ? '1px solid' : 'none'}
      outlineColor="orange.solid"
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
              {totals.due > 0 ? ` · ${totals.due} kerrattavana` : ''}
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
        color="orange.fg"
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
  const now = useNow();
  const totals = deckTotals(cards, progress, now);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const answers = totals.correct + totals.incorrect;
  return (
    <SimpleGrid columns={3} gap={{ base: 2, md: 3 }}>
      <StatTile label="Kortteja" value={cards.length} />
      <StatTile
        label="Hallussa"
        value={totals.known}
        hint={totals.due > 0 ? `${totals.due} kerrattavana` : undefined}
      />
      <StatTile
        label="Oikein"
        value={percent === null ? '–' : `${percent} %`}
        hint={answers > 0 ? `${answers} vastausta` : undefined}
      />
    </SimpleGrid>
  );
}

function SubjectFilter({
  subjects,
  value,
  onChange,
}: {
  subjects: string[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const options: { id: string | null; label: string }[] = [
    { id: null, label: 'Kaikki' },
    ...subjects.map(subject => ({ id: subject, label: subject })),
  ];
  return (
    <HStack
      role="group"
      aria-label="Oppiaine"
      gap={1.5}
      overflowX="auto"
      mx={-4}
      px={4}
      pb={1}
      css={{ scrollbarWidth: 'none' }}
    >
      {options.map(option => {
        const active = option.id === value;
        return (
          <Button
            key={option.id ?? 'all'}
            size="sm"
            flexShrink={0}
            borderRadius="full"
            variant={active ? 'solid' : 'outline'}
            colorPalette={active ? 'orange' : 'gray'}
            bg={active ? undefined : 'bg.panel'}
            borderColor="border.emphasized"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </Button>
        );
      })}
    </HStack>
  );
}

function GroupHeader({
  subject,
  decks,
  onQuizAll,
}: {
  subject: string;
  decks: Deck[];
  onQuizAll?: () => void;
}) {
  const cards = decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  return (
    <HStack justify="space-between" gap={3} mt={2}>
      <Box minW={0}>
        <Heading
          as="h2"
          fontSize="lg"
          fontWeight="semibold"
          letterSpacing="-0.02em"
          truncate
        >
          {subject || NO_SUBJECT_LABEL}
        </Heading>
        <Text fontSize="xs" color="fg.subtle">
          {decks.length} {decks.length === 1 ? 'lista' : 'listaa'} · {cards}{' '}
          korttia
        </Text>
      </Box>
      {onQuizAll && decks.length > 1 ? (
        <Button
          variant="ghost"
          size="sm"
          borderRadius="full"
          flexShrink={0}
          color="orange.fg"
          onClick={onQuizAll}
        >
          <LuPlay />
          Kysy kaikista
        </Button>
      ) : null}
    </HStack>
  );
}

function ListHeader({
  owner,
  hasDecks,
  onCreate,
}: {
  owner: NameForms | null;
  hasDecks: boolean;
  onCreate: () => void;
}) {
  return (
    <PageHeader
      title={owner ? `${owner.genitive} kokonaisuudet` : 'Kokonaisuudet'}
      subtitle={
        owner
          ? `Voit lisätä ja muokata ${owner.genitive} listoja ja katsoa hänen tuloksiaan.`
          : 'Omat sanalistasi ja tuloksesi.'
      }
      actions={
        hasDecks ? (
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
  );
}

/** Which decks are shown under the current subject filter. */
function visibleDecks(decks: Deck[], filter: string | null) {
  const subjects = subjectsOf(decks);
  const active = filter !== null && subjects.includes(filter) ? filter : null;
  return {
    subjects,
    active,
    visible:
      active === null ? decks : decks.filter(deck => deck.subject === active),
  };
}

function toggledSelection(selectedIds: string[], id: string): string[] {
  return selectedIds.includes(id)
    ? selectedIds.filter(item => item !== id)
    : [...selectedIds, id];
}

function toggledVisible(selectedIds: string[], visibleIds: string[]): string[] {
  const selected = new Set(selectedIds);
  const visible = new Set(visibleIds);
  const allSelected =
    visibleIds.length > 0 && visibleIds.every(id => selected.has(id));
  return allSelected
    ? selectedIds.filter(id => !visible.has(id))
    : [...new Set([...selectedIds, ...visibleIds])];
}

export function DeckList({
  decks,
  progress,
  selectedIds,
  subjectFilter,
  onSubjectFilter,
  onSelectedIds,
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
  /** null shows every subject. */
  subjectFilter: string | null;
  onSubjectFilter: (subject: string | null) => void;
  onSelectedIds: (ids: string[]) => void;
  onCreate: () => void;
  onEdit: (id: string) => void;
  onStats: (id: string) => void;
  onQuiz: (ids: string[]) => void;
  onQuizSelected: () => void;
  /** Set when a parent is managing someone else's lists. */
  owner: NameForms | null;
}) {
  const studying = owner === null;
  const {
    subjects,
    active: activeFilter,
    visible,
  } = visibleDecks(decks, subjectFilter);
  const groups = groupBySubject(visible);
  const showGroupHeaders = groups.length > 1 || subjects.length > 0;
  const selected = new Set(selectedIds);
  const visibleIds = visible.map(deck => deck.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every(id => selected.has(id));
  const selectedCards = decks
    .filter(deck => selected.has(deck.id))
    .reduce((sum, deck) => sum + deck.cards.length, 0);
  const toggle = (id: string) =>
    onSelectedIds(toggledSelection(selectedIds, id));
  const toggleVisible = () =>
    onSelectedIds(toggledVisible(selectedIds, visibleIds));

  return (
    <VStack align="stretch" gap={5}>
      <ListHeader
        owner={owner}
        hasDecks={decks.length > 0}
        onCreate={onCreate}
      />
      {decks.length === 0 ? (
        <EmptyState owner={owner} onCreate={onCreate} />
      ) : (
        <>
          {subjects.length > 1 ? (
            <SubjectFilter
              subjects={subjects}
              value={activeFilter}
              onChange={onSubjectFilter}
            />
          ) : null}
          <Overview decks={visible} progress={progress} />
          {studying ? (
            <HStack justify="space-between" gap={3}>
              <Text fontSize="sm" color="fg.muted">
                Valitse useampi, niin voit kerrata ne yhdessä.
              </Text>
              {visible.length > 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  borderRadius="full"
                  flexShrink={0}
                  color="orange.fg"
                  onClick={toggleVisible}
                >
                  {allVisibleSelected ? 'Poista valinnat' : 'Valitse kaikki'}
                </Button>
              ) : null}
            </HStack>
          ) : null}
          {groups.map(group => (
            <VStack key={group.subject || 'none'} align="stretch" gap={3}>
              {showGroupHeaders ? (
                <GroupHeader
                  subject={group.subject}
                  decks={group.decks}
                  onQuizAll={
                    studying
                      ? () => onQuiz(group.decks.map(deck => deck.id))
                      : undefined
                  }
                />
              ) : null}
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                {group.decks.map(deck => (
                  <DeckCard
                    key={deck.id}
                    deck={deck}
                    progress={progress}
                    checked={selected.has(deck.id)}
                    onToggle={studying ? () => toggle(deck.id) : undefined}
                    onEdit={() => onEdit(deck.id)}
                    onStats={() => onStats(deck.id)}
                    onQuiz={studying ? () => onQuiz([deck.id]) : undefined}
                  />
                ))}
              </SimpleGrid>
            </VStack>
          ))}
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
              onClick={() => onSelectedIds([])}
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
