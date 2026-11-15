'use client';

import { Button, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react';
import { LuArrowLeft, LuRotateCcw } from 'react-icons/lu';
import { ActionBar, PageHeader, Panel, StatTile } from '@/components/ui/layout';

export type Counts = { correct: number; incorrect: number };

export type MissedItem = { key: string; prompt: string; answer: string };

/** End-of-round screen with the score and the items to practise again. */
export function RoundSummary({
  title,
  counts,
  missed,
  onRestart,
  onDone,
}: {
  title: string;
  counts: Counts;
  missed: MissedItem[];
  onRestart: () => void;
  onDone: () => void;
}) {
  const answered = counts.correct + counts.incorrect;
  const percent =
    answered === 0 ? null : Math.round((counts.correct / answered) * 100);
  const seen = new Set<string>();
  const toPractice = missed.filter(item => {
    if (seen.has(item.key)) return false;
    seen.add(item.key);
    return true;
  });
  return (
    <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
      <PageHeader
        title={title}
        subtitle={
          percent === null
            ? 'Et ehtinyt vastata yhteenkään korttiin.'
            : percent === 100
              ? 'Kaikki oikein, hienoa!'
              : `${answered} vastausta, ${percent} % oikein.`
        }
      />
      <SimpleGrid columns={3} gap={{ base: 2, md: 3 }}>
        <StatTile label="Oikein" value={counts.correct} />
        <StatTile label="Väärin" value={counts.incorrect} />
        <StatTile
          label="Osuus"
          value={percent === null ? '–' : `${percent} %`}
        />
      </SimpleGrid>
      {toPractice.length > 0 ? (
        <Panel overflow="hidden">
          <Text
            px={{ base: 4, md: 5 }}
            pt={3.5}
            pb={1}
            fontSize="sm"
            fontWeight="semibold"
            color="fg.muted"
          >
            Harjoittele vielä näitä
          </Text>
          {toPractice.map((item, index) => (
            <HStack
              key={item.key}
              px={{ base: 4, md: 5 }}
              py={2.5}
              borderTopWidth={index === 0 ? 0 : '1px'}
              borderColor="border.muted"
              gap={2}
              flexWrap="wrap"
            >
              <Text fontWeight="medium" overflowWrap="anywhere">
                {item.prompt}
              </Text>
              <Text color="fg.subtle">→</Text>
              <Text color="red.fg" overflowWrap="anywhere">
                {item.answer}
              </Text>
            </HStack>
          ))}
        </Panel>
      ) : null}
      <ActionBar>
        <HStack gap={2} flexDirection={{ base: 'column-reverse', sm: 'row' }}>
          <Button
            variant="outline"
            borderRadius="full"
            minH="52px"
            w={{ base: 'full', sm: 'auto' }}
            px={6}
            bg="bg.panel"
            onClick={onDone}
          >
            <LuArrowLeft />
            Takaisin listoihin
          </Button>
          <Button
            colorPalette="orange"
            borderRadius="full"
            minH="52px"
            w={{ base: 'full', sm: 'auto' }}
            px={8}
            autoFocus
            onClick={onRestart}
          >
            <LuRotateCcw />
            Uusi kierros
          </Button>
        </HStack>
      </ActionBar>
    </VStack>
  );
}
