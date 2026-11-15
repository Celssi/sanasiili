'use client';

import { Box, Button, Heading, HStack, Text, VStack } from '@chakra-ui/react';
import { accuracyPercent, emptyStats, weightFor } from '@/lib/scheduling';
import type { Deck, DirectionStats, ProgressMap } from '@/types';

function SideLine({ label, stats }: { label: string; stats: DirectionStats }) {
  return (
    <HStack justify="space-between" gap={3} fontSize="sm">
      <Text fontWeight="medium">{label}</Text>
      <Text color="gray.600" textAlign="right">
        {stats.correct} oikein, {stats.incorrect} väärin, putki {stats.streak}
      </Text>
    </HStack>
  );
}

export function DeckStats({
  deck,
  progress,
  onBack,
}: {
  deck: Deck;
  progress: ProgressMap;
  onBack: () => void;
}) {
  const rows = [...deck.cards].sort((left, right) => {
    const leftStats = progress[left.id];
    const rightStats = progress[right.id];
    const leftWeight = Math.max(
      weightFor(leftStats?.ab),
      weightFor(leftStats?.ba)
    );
    const rightWeight = Math.max(
      weightFor(rightStats?.ab),
      weightFor(rightStats?.ba)
    );
    return rightWeight - leftWeight;
  });

  return (
    <VStack align="stretch" gap={4}>
      <HStack justify="space-between" align="flex-start" gap={3}>
        <Heading as="h1" size="2xl" letterSpacing="-0.03em" minW={0}>
          {deck.name}
        </Heading>
        <Button
          variant="ghost"
          borderRadius="full"
          minH="40px"
          flexShrink={0}
          onClick={onBack}
        >
          Takaisin
        </Button>
      </HStack>
      <Text color="gray.600">
        Heikoimmat sanat ovat ylimpänä. Hallussa tarkoittaa, että molemmat
        suunnat ovat menneet oikein vähintään kahdesti peräkkäin.
      </Text>
      {rows.map(card => {
        const stats = progress[card.id];
        const ab = stats?.ab ?? emptyStats();
        const ba = stats?.ba ?? emptyStats();
        const known = ab.streak >= 2 && ba.streak >= 2;
        const percent = accuracyPercent(
          ab.correct + ba.correct,
          ab.incorrect + ba.incorrect
        );
        return (
          <Box
            key={card.id}
            bg="bg.panel"
            borderWidth="1px"
            borderColor={known ? 'green.200' : 'blackAlpha.100'}
            borderRadius="2xl"
            p={4}
          >
            <HStack justify="space-between" align="flex-start" gap={3} mb={3}>
              <Text fontWeight="semibold" minW={0}>
                {card.a}
                <Text as="span" color="gray.400" px={1.5}>
                  ·
                </Text>
                {card.b}
              </Text>
              <Text
                fontSize="xs"
                fontWeight="medium"
                flexShrink={0}
                bg={known ? 'green.50' : 'orange.50'}
                color={known ? 'green.800' : 'orange.900'}
                borderRadius="full"
                px={2.5}
                py={1}
              >
                {known ? 'Hallussa' : percent === null ? 'Uusi' : `${percent}%`}
              </Text>
            </HStack>
            <VStack align="stretch" gap={1}>
              <SideLine label="A → B" stats={ab} />
              <SideLine label="B → A" stats={ba} />
            </VStack>
          </Box>
        );
      })}
    </VStack>
  );
}
