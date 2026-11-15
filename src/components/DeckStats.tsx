'use client';

import {
  Badge,
  Box,
  Button,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import { LuPlay } from 'react-icons/lu';
import {
  accuracyPercent,
  cardState,
  deckTotals,
  emptyStats,
  weightFor,
  type CardState,
} from '@/lib/scheduling';
import { useNow } from '@/hooks/useNow';
import { PageHeader, Panel, StatTile } from '@/components/ui/layout';
import type { Deck, DirectionStats, ProgressMap } from '@/types';

function SideStat({ label, stats }: { label: string; stats: DirectionStats }) {
  const answered = stats.correct + stats.incorrect;
  return (
    <HStack gap={1.5} fontSize="xs" color="fg.muted">
      <Text fontWeight="medium" color="fg">
        {label}
      </Text>
      <Text fontVariantNumeric="tabular-nums">
        {answered === 0
          ? 'ei vastauksia'
          : `${stats.correct}/${answered} oikein${stats.streak > 0 ? ` · putki ${stats.streak}` : ''}`}
      </Text>
    </HStack>
  );
}

function StatusBadge({
  state,
  percent,
}: {
  state: CardState;
  percent: number | null;
}) {
  if (state === 'due') {
    return (
      <Badge colorPalette="blue" variant="subtle" borderRadius="full" px={2.5}>
        Kertaa
      </Badge>
    );
  }
  if (state === 'known') {
    return (
      <Badge colorPalette="green" variant="subtle" borderRadius="full" px={2.5}>
        Hallussa
      </Badge>
    );
  }
  if (percent === null) {
    return (
      <Badge colorPalette="gray" variant="subtle" borderRadius="full" px={2.5}>
        Uusi
      </Badge>
    );
  }
  return (
    <Badge
      colorPalette={percent < 50 ? 'red' : 'orange'}
      variant="subtle"
      borderRadius="full"
      px={2.5}
      fontVariantNumeric="tabular-nums"
    >
      {percent} %
    </Badge>
  );
}

export function DeckStats({
  deck,
  progress,
  onBack,
  onQuiz,
  ownerGenitive,
}: {
  deck: Deck;
  progress: ProgressMap;
  onBack: () => void;
  /** Missing when a parent views someone else's results. */
  onQuiz?: () => void;
  ownerGenitive?: string;
}) {
  const now = useNow();
  const totals = deckTotals(deck.cards, progress, now);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const rows = [...deck.cards].sort((left, right) => {
    const leftStats = progress[left.id];
    const rightStats = progress[right.id];
    const leftWeight = Math.max(
      weightFor(leftStats?.ab, now),
      weightFor(leftStats?.ba, now)
    );
    const rightWeight = Math.max(
      weightFor(rightStats?.ab, now),
      weightFor(rightStats?.ba, now)
    );
    return rightWeight - leftWeight;
  });

  return (
    <VStack align="stretch" gap={5}>
      <PageHeader
        title={deck.name}
        subtitle={
          ownerGenitive
            ? `${ownerGenitive} tulokset. Heikoimmat kortit ovat ylimpänä.`
            : 'Heikoimmat kortit ovat ylimpänä.'
        }
        onBack={onBack}
        actions={
          onQuiz ? (
            <Button
              colorPalette="orange"
              borderRadius="full"
              minH="44px"
              w={{ base: 'full', sm: 'auto' }}
              onClick={onQuiz}
            >
              <LuPlay />
              Kysy tästä
            </Button>
          ) : null
        }
      />
      <SimpleGrid columns={3} gap={{ base: 2, md: 3 }}>
        <StatTile label="Kortteja" value={deck.cards.length} />
        <StatTile
          label="Hallussa"
          value={`${totals.known}/${deck.cards.length}`}
          hint={totals.due > 0 ? `${totals.due} kerrattavana` : undefined}
        />
        <StatTile
          label="Oikein"
          value={percent === null ? '–' : `${percent} %`}
          hint={
            percent === null
              ? undefined
              : `${totals.correct + totals.incorrect} vastausta`
          }
        />
      </SimpleGrid>
      <Panel overflow="hidden">
        {rows.map((card, index) => {
          const stats = progress[card.id];
          const ab = stats?.ab ?? emptyStats();
          const ba = stats?.ba ?? emptyStats();
          const state = cardState(stats, now);
          const cardPercent = accuracyPercent(
            ab.correct + ba.correct,
            ab.incorrect + ba.incorrect
          );
          return (
            <Box
              key={card.id}
              px={{ base: 4, md: 5 }}
              py={3.5}
              borderTopWidth={index === 0 ? 0 : '1px'}
              borderColor="border.muted"
            >
              <HStack justify="space-between" align="flex-start" gap={3}>
                <Box minW={0}>
                  <Text fontWeight="semibold" overflowWrap="anywhere">
                    {card.a}
                    <Text
                      as="span"
                      color="fg.subtle"
                      px={2}
                      fontWeight="normal"
                    >
                      →
                    </Text>
                    {card.b}
                  </Text>
                  <HStack gap={4} mt={1} flexWrap="wrap" rowGap={0.5}>
                    <SideStat label="A → B" stats={ab} />
                    <SideStat label="B → A" stats={ba} />
                  </HStack>
                </Box>
                <Box flexShrink={0} pt={0.5}>
                  <StatusBadge state={state} percent={cardPercent} />
                </Box>
              </HStack>
            </Box>
          );
        })}
      </Panel>
      <Text fontSize="sm" color="fg.subtle" px={1}>
        Kortti on hallussa, kun molemmat suunnat ovat menneet oikein vähintään
        kahdesti peräkkäin. Osaaminen haalistuu ajan myötä: mitä pidempi
        oikeiden vastausten putki, sitä kauemmin kortti pysyy hallussa (päivästä
        kuukauteen). Sen jälkeen kortti on kerrattavana ja tulee kyselyssä
        useammin vastaan.
      </Text>
    </VStack>
  );
}
