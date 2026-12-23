'use client';

import {
  Box,
  Button,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuBookOpen,
  LuChartBar,
  LuPencil,
  LuPlay,
  LuPlus,
} from 'react-icons/lu';
import { materialTotals } from '@/lib/materials';
import { groupBySubject } from '@/lib/subjects';
import { useNow } from '@/hooks/useNow';
import {
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
} from '@/components/ui/layout';
import type { NameForms } from '@/lib/family';
import type { Material, ProgressMap } from '@/types';

function MaterialCard({
  material,
  progress,
  onPractice,
  onStats,
  onEdit,
}: {
  material: Material;
  progress: ProgressMap;
  onPractice?: () => void;
  onStats: () => void;
  onEdit?: () => void;
}) {
  const now = useNow();
  const total = material.pieces.length;
  const totals = materialTotals(material.pieces, progress, now);
  const done = total > 0 && totals.known === total;
  return (
    <Panel p={{ base: 4, md: 5 }}>
      <VStack align="stretch" gap={3} h="full">
        <Box>
          <Text fontWeight="semibold" fontSize="lg" lineHeight="1.3">
            {material.title}
          </Text>
          <Text color="fg.muted" fontSize="sm" mt={0.5}>
            {total} {total === 1 ? 'tietopala' : 'tietopalaa'}
          </Text>
        </Box>
        <Box mt="auto">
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
          {onPractice ? (
            <Button
              colorPalette="orange"
              borderRadius="full"
              size="sm"
              minH="40px"
              px={4}
              onClick={onPractice}
            >
              <LuPlay />
              Harjoittele
            </Button>
          ) : null}
          <Button
            variant="outline"
            borderRadius="full"
            size="sm"
            minH="40px"
            bg="bg.panel"
            onClick={onStats}
          >
            <LuChartBar />
            Tulokset
          </Button>
          {onEdit ? (
            <Button
              variant="ghost"
              borderRadius="full"
              size="sm"
              minH="40px"
              aria-label={`Muokkaa: ${material.title}`}
              onClick={onEdit}
            >
              <LuPencil />
            </Button>
          ) : null}
        </HStack>
      </VStack>
    </Panel>
  );
}

function EmptyMaterials({
  canAdd,
  onCreate,
}: {
  canAdd: boolean;
  onCreate: () => void;
}) {
  return (
    <Panel px={6} py={10} textAlign="center">
      <VStack gap={3}>
        <Box color="orange.fg" fontSize="2xl">
          <LuBookOpen />
        </Box>
        <Text fontWeight="semibold">Ei vielä aineistoja</Text>
        <Text color="fg.muted" maxW="md">
          {canAdd
            ? 'Ota kuvia oppikirjan sivuista, niin Gemini tekee niistä harjoiteltavia tietopaloja. Kysymykset vaihtuvat joka kerta.'
            : 'Pyydä vanhempaa lisäämään aineisto. Hän kirjautuu omalla tilillään, hyväksyy sinut ja kuvaa oppikirjan sivut. Sillä välin voit kerrata sanalistoja.'}
        </Text>
        {canAdd ? (
          <Button colorPalette="orange" borderRadius="full" onClick={onCreate}>
            <LuPlus />
            Uusi aineisto
          </Button>
        ) : null}
      </VStack>
    </Panel>
  );
}

export function MaterialList({
  materials,
  progress,
  owner,
  canAdd,
  canPractice,
  onCreate,
  onEdit,
  onStats,
  onPractice,
}: {
  materials: Material[];
  progress: ProgressMap;
  /** The child whose materials a parent is looking at, else null. */
  owner: NameForms | null;
  canAdd: boolean;
  canPractice: boolean;
  onCreate: () => void;
  onEdit: (id: string) => void;
  onStats: (id: string) => void;
  onPractice: (ids: string[]) => void;
}) {
  const now = useNow();
  const pieces = materials.flatMap(material => material.pieces);
  const totals = materialTotals(pieces, progress, now);
  return (
    <VStack align="stretch" gap={6}>
      <PageHeader
        title={owner ? `${owner.genitive} aineistot` : 'Aineistot'}
        subtitle={
          owner
            ? `Lisää ${owner.allative} aineistoja oppikirjasta ja seuraa, mitkä asiat ovat hallussa.`
            : 'Oppikirjan kappaleita, joista kysymykset tehdään joka kerta uudestaan.'
        }
        actions={
          canAdd && materials.length > 0 ? (
            <Button
              colorPalette="orange"
              borderRadius="full"
              minH="44px"
              w={{ base: 'full', sm: 'auto' }}
              onClick={onCreate}
            >
              <LuPlus />
              Uusi aineisto
            </Button>
          ) : null
        }
      />
      {materials.length === 0 ? (
        <EmptyMaterials canAdd={canAdd} onCreate={onCreate} />
      ) : (
        <>
          <SimpleGrid columns={3} gap={{ base: 2, md: 3 }}>
            <StatTile label="Tietopaloja" value={pieces.length} />
            <StatTile
              label="Hallussa"
              value={totals.known}
              hint={totals.due > 0 ? `${totals.due} kerrattavana` : undefined}
            />
            <StatTile label="Aineistoja" value={materials.length} />
          </SimpleGrid>
          {groupBySubject(materials).map(group => (
            <Box key={group.subject || 'muut'}>
              <HStack justify="space-between" mb={3} gap={3}>
                <Box>
                  <Text fontWeight="semibold" fontSize="lg">
                    {group.subject || 'Muut'}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {group.decks.length}{' '}
                    {group.decks.length === 1 ? 'aineisto' : 'aineistoa'}
                  </Text>
                </Box>
                {canPractice && group.decks.length > 1 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    borderRadius="full"
                    bg="bg.panel"
                    onClick={() =>
                      onPractice(group.decks.map(material => material.id))
                    }
                  >
                    <LuPlay />
                    Harjoittele kaikkia
                  </Button>
                ) : null}
              </HStack>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                {group.decks.map(material => (
                  <MaterialCard
                    key={material.id}
                    material={material}
                    progress={progress}
                    onPractice={
                      canPractice ? () => onPractice([material.id]) : undefined
                    }
                    onStats={() => onStats(material.id)}
                    onEdit={canAdd ? () => onEdit(material.id) : undefined}
                  />
                ))}
              </SimpleGrid>
            </Box>
          ))}
        </>
      )}
    </VStack>
  );
}
