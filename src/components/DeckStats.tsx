'use client';

import { Box, Button, Heading, HStack, Text, VStack } from '@chakra-ui/react';
import { accuracyPercent, emptyStats, weightFor } from '@/lib/scheduling';
import type { Deck, ProgressMap } from '@/types';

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
      <HStack justify="space-between" gap={3}>
        <Heading as="h1" size="xl">
          {deck.name}
        </Heading>
        <Button variant="ghost" borderRadius="full" onClick={onBack}>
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
        const percent = accuracyPercent(
          ab.correct + ba.correct,
          ab.incorrect + ba.incorrect
        );
        return (
          <Box
            key={card.id}
            bg="bg.panel"
            borderWidth="1px"
            borderColor="blackAlpha.100"
            borderRadius="2xl"
            p={4}
          >
            <Text fontWeight="semibold">
              {card.a} · {card.b}
            </Text>
            <Text color="gray.600" fontSize="sm" mt={1}>
              A:sta B:hen {ab.correct} oikein, {ab.incorrect} väärin, putki{' '}
              {ab.streak}
            </Text>
            <Text color="gray.600" fontSize="sm">
              B:stä A:han {ba.correct} oikein, {ba.incorrect} väärin, putki{' '}
              {ba.streak}
            </Text>
            <Text fontSize="sm" mt={1}>
              {percent === null ? 'Ei vastauksia' : `Oikein ${percent}%`}
            </Text>
          </Box>
        );
      })}
    </VStack>
  );
}
