'use client';

import { Badge, Box, Button, HStack, SimpleGrid, Text } from '@chakra-ui/react';
import { LuPlay } from 'react-icons/lu';
import {
  KIND_LABELS,
  materialTotals,
  pieceState,
  pieceStats,
  type PieceState,
} from '@/lib/materials';
import { accuracyPercent, weightFor } from '@/lib/scheduling';
import { useNow } from '@/hooks/useNow';
import { PageHeader, Panel, StatTile } from '@/components/ui/layout';
import type { Material, ProgressMap } from '@/types';

const BADGES: Record<PieceState, { label: string; palette: string }> = {
  new: { label: 'Uusi', palette: 'gray' },
  learning: { label: 'Harjoittelussa', palette: 'orange' },
  known: { label: 'Hallussa', palette: 'green' },
  due: { label: 'Kertaa', palette: 'blue' },
};

export function MaterialStats({
  material,
  progress,
  ownerGenitive,
  onBack,
  onPractice,
}: {
  material: Material;
  progress: ProgressMap;
  ownerGenitive?: string;
  onBack: () => void;
  onPractice?: () => void;
}) {
  const now = useNow();
  const totals = materialTotals(material.pieces, progress, now);
  const percent = accuracyPercent(totals.correct, totals.incorrect);
  const rows = [...material.pieces].sort(
    (left, right) =>
      weightFor(progress[right.id]?.ab, now) -
      weightFor(progress[left.id]?.ab, now)
  );
  return (
    <Box>
      <PageHeader
        title={material.title}
        subtitle={
          ownerGenitive
            ? `${ownerGenitive} tulokset. Harjoittelua kaipaavat ylimpänä.`
            : 'Harjoittelua kaipaavat ylimpänä.'
        }
        onBack={onBack}
        backLabel="Aineistot"
        actions={
          onPractice ? (
            <Button
              colorPalette="orange"
              borderRadius="full"
              minH="44px"
              w={{ base: 'full', sm: 'auto' }}
              onClick={onPractice}
            >
              <LuPlay />
              Harjoittele
            </Button>
          ) : null
        }
      />
      {material.summary ? (
        <Text color="fg.muted" mt={4} whiteSpace="pre-line">
          {material.summary}
        </Text>
      ) : null}
      <SimpleGrid columns={3} gap={{ base: 2, md: 3 }} mt={5}>
        <StatTile label="Tietopaloja" value={material.pieces.length} />
        <StatTile
          label="Hallussa"
          value={`${totals.known}/${material.pieces.length}`}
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
      <Panel overflow="hidden" mt={5}>
        {rows.map((piece, index) => {
          const stats = pieceStats(progress[piece.id]);
          const badge = BADGES[pieceState(progress[piece.id], now)];
          const answered = stats.correct + stats.incorrect;
          return (
            <HStack
              key={piece.id}
              px={{ base: 4, md: 5 }}
              py={3.5}
              gap={3}
              align="flex-start"
              justify="space-between"
              borderTopWidth={index === 0 ? 0 : '1px'}
              borderColor="border.muted"
            >
              <Box minW={0}>
                <Text overflowWrap="anywhere">{piece.text}</Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  {KIND_LABELS[piece.kind]}
                  {answered > 0
                    ? ` · ${stats.correct}/${answered} oikein`
                    : ' · ei vielä kysytty'}
                </Text>
              </Box>
              <Badge
                colorPalette={badge.palette}
                variant="subtle"
                borderRadius="full"
                px={2.5}
                flexShrink={0}
              >
                {badge.label}
              </Badge>
            </HStack>
          );
        })}
      </Panel>
    </Box>
  );
}
