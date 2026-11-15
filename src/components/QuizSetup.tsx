'use client';

import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuArrowLeftRight,
  LuArrowRight,
  LuBrain,
  LuKeyboard,
  LuListChecks,
  LuPlay,
} from 'react-icons/lu';
import { choiceAvailable, type StudyCard } from '@/lib/scheduling';
import { ActionBar, PageHeader } from '@/components/ui/layout';
import type { Deck, DirectionMode, StudyMode } from '@/types';

const MODES: {
  id: StudyMode;
  label: string;
  hint: string;
  icon: ReactNode;
}[] = [
  {
    id: 'think',
    label: 'Ajattele',
    hint: 'Mieti vastaus ja kerro itse, osasitko.',
    icon: <LuBrain />,
  },
  {
    id: 'type',
    label: 'Kirjoita',
    hint: 'Kirjoita vastaus, sovellus tarkistaa.',
    icon: <LuKeyboard />,
  },
  {
    id: 'choice',
    label: 'Monivalinta',
    hint: 'Valitse oikea kolmesta vaihtoehdosta.',
    icon: <LuListChecks />,
  },
];

function selectionSummary(selected: Deck[], cardCount: number): string {
  if (selected.length === 0) return 'Valitse vähintään yksi kokonaisuus.';
  if (selected.length <= 2) {
    return `${selected.map(deck => deck.name).join(', ')} · ${cardCount} korttia`;
  }
  const subjects = new Set(selected.map(deck => deck.subject));
  const [only] = subjects;
  const prefix = subjects.size === 1 && only ? `${only} · ` : '';
  return `${prefix}${selected.length} listaa · ${cardCount} korttia`;
}

function OptionButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      aria-pressed={active}
      h="auto"
      minH="56px"
      py={3}
      px={4}
      borderRadius="xl"
      whiteSpace="normal"
      justifyContent="flex-start"
      textAlign="left"
      bg={active ? 'orange.subtle' : 'bg.panel'}
      borderColor={active ? 'orange.solid' : 'border.emphasized'}
      borderWidth={active ? '2px' : '1px'}
      color="fg"
      _hover={{ bg: active ? 'orange.subtle' : 'bg.subtle' }}
    >
      {children}
    </Button>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text
      fontSize="xs"
      fontWeight="semibold"
      color="fg.muted"
      textTransform="uppercase"
      letterSpacing="0.06em"
      mb={2.5}
    >
      {children}
    </Text>
  );
}

export function QuizSetup({
  decks,
  selectedIds,
  direction,
  mode,
  onDirection,
  onMode,
  onStart,
  onCancel,
}: {
  decks: Deck[];
  selectedIds: string[];
  direction: DirectionMode;
  mode: StudyMode;
  onDirection: (direction: DirectionMode) => void;
  onMode: (mode: StudyMode) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const selectedIdSet = new Set(selectedIds);
  const selected = decks.filter(deck => selectedIdSet.has(deck.id));
  const cards: StudyCard[] = selected.flatMap(deck =>
    deck.cards.map(card => ({ ...card, deckId: deck.id }))
  );
  const choiceOk = mode !== 'choice' || choiceAvailable(cards, direction);
  const canStart = cards.length > 0 && choiceOk;
  const sample = cards[0];
  const directions: {
    id: DirectionMode;
    label: string;
    example: ReactNode;
  }[] = [
    {
      id: 'ab',
      label: 'A → B',
      example: sample ? `${sample.a} → ${sample.b}` : 'A-puolelta B-puolelle',
    },
    {
      id: 'ba',
      label: 'B → A',
      example: sample ? `${sample.b} → ${sample.a}` : 'B-puolelta A-puolelle',
    },
    {
      id: 'mixed',
      label: 'Sekaisin',
      example: 'Molempiin suuntiin',
    },
  ];

  return (
    <VStack align="stretch" gap={6}>
      <PageHeader
        title="Kysely"
        subtitle={selectionSummary(selected, cards.length)}
        onBack={onCancel}
      />
      <Box>
        <SectionLabel>Suunta</SectionLabel>
        <SimpleGrid columns={3} gap={2}>
          {directions.map(item => (
            <OptionButton
              key={item.id}
              active={direction === item.id}
              onClick={() => onDirection(item.id)}
            >
              <HStack gap={3} w="full" minW={0}>
                <Box
                  color="orange.fg"
                  fontSize="lg"
                  flexShrink={0}
                  display={{ base: 'none', md: 'flex' }}
                  alignItems="center"
                >
                  {item.id === 'mixed' ? (
                    <LuArrowLeftRight />
                  ) : (
                    <LuArrowRight />
                  )}
                </Box>
                <Box minW={0}>
                  <Text fontWeight="semibold">{item.label}</Text>
                  <Text
                    fontSize="sm"
                    color="fg.muted"
                    fontWeight="normal"
                    lineClamp={2}
                    overflowWrap="anywhere"
                  >
                    {item.example}
                  </Text>
                </Box>
              </HStack>
            </OptionButton>
          ))}
        </SimpleGrid>
      </Box>
      <Box>
        <SectionLabel>Tapa</SectionLabel>
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2}>
          {MODES.map(item => (
            <OptionButton
              key={item.id}
              active={mode === item.id}
              onClick={() => onMode(item.id)}
            >
              <Flex
                direction={{ base: 'row', sm: 'column' }}
                align={{ base: 'center', sm: 'flex-start' }}
                gap={3}
                w="full"
              >
                <Flex
                  boxSize="40px"
                  flexShrink={0}
                  borderRadius="lg"
                  bg={mode === item.id ? 'orange.muted' : 'bg.subtle'}
                  color="orange.fg"
                  align="center"
                  justify="center"
                  fontSize="lg"
                >
                  {item.icon}
                </Flex>
                <Box>
                  <Text fontWeight="semibold">{item.label}</Text>
                  <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                    {item.hint}
                  </Text>
                </Box>
              </Flex>
            </OptionButton>
          ))}
        </SimpleGrid>
      </Box>
      {mode === 'choice' && !choiceOk && cards.length > 0 && (
        <Text
          role="alert"
          color="red.fg"
          bg="red.subtle"
          borderRadius="xl"
          px={4}
          py={3}
          fontSize="sm"
        >
          Monivalinta tarvitsee vähintään kolme korttia, joista löytyy kaksi
          erilaista väärää vastausta.
        </Text>
      )}
      <ActionBar>
        <Button
          colorPalette="orange"
          borderRadius="full"
          size="lg"
          minH="52px"
          w={{ base: 'full', sm: 'auto' }}
          px={8}
          disabled={!canStart}
          onClick={onStart}
        >
          <LuPlay />
          Aloita kysely
        </Button>
      </ActionBar>
    </VStack>
  );
}
