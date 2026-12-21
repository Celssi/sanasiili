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
  LuHash,
  LuInfinity,
  LuKeyboard,
  LuListChecks,
  LuPlay,
  LuSparkles,
  LuTimer,
} from 'react-icons/lu';
import { choiceAvailable, type StudyCard } from '@/lib/scheduling';
import { ActionBar, PageHeader } from '@/components/ui/layout';
import {
  COUNT_OPTIONS,
  DEFAULT_COUNT,
  DEFAULT_MINUTES,
  TIME_OPTIONS,
} from '@/lib/session';
import { APPLY_COUNTS, type SentenceLanguage } from '@/lib/application';
import { LevelPicker } from '@/components/LevelPicker';
import type { Deck, DirectionMode, SessionLength, SetupMode } from '@/types';

export type ApplySettings = { language: SentenceLanguage; count: number };

const SENTENCE_LANGUAGES: {
  id: SentenceLanguage;
  label: string;
  hint: string;
}[] = [
  { id: 'fi', label: 'Suomeksi', hint: 'Käännät vieraalle kielelle.' },
  { id: 'foreign', label: 'Vieraalla kielellä', hint: 'Käännät suomeksi.' },
  { id: 'mixed', label: 'Sekaisin', hint: 'Molempiin suuntiin.' },
];

const LENGTHS: {
  kind: SessionLength['kind'];
  label: string;
  hint: string;
  icon: ReactNode;
}[] = [
  {
    kind: 'free',
    label: 'Vapaa',
    hint: 'Kysy niin kauan kuin haluat.',
    icon: <LuInfinity />,
  },
  {
    kind: 'count',
    label: 'Sanamäärä',
    hint: 'Arvo tietty määrä sanoja.',
    icon: <LuHash />,
  },
  {
    kind: 'time',
    label: 'Aika',
    hint: 'Kysy, kunnes aika loppuu.',
    icon: <LuTimer />,
  },
];

function lengthOf(kind: SessionLength['kind']): SessionLength {
  if (kind === 'count') return { kind, count: DEFAULT_COUNT };
  if (kind === 'time') return { kind, minutes: DEFAULT_MINUTES };
  return { kind };
}

function ValueChips({
  values,
  active,
  unit,
  label,
  onPick,
}: {
  values: readonly number[];
  active: number;
  unit: string;
  label: string;
  onPick: (value: number) => void;
}) {
  return (
    <HStack gap={2} flexWrap="wrap" role="group" aria-label={label}>
      {values.map(value => (
        <Button
          key={value}
          size="sm"
          borderRadius="full"
          minH="40px"
          px={4}
          variant={value === active ? 'solid' : 'outline'}
          colorPalette={value === active ? 'orange' : 'gray'}
          bg={value === active ? undefined : 'bg.panel'}
          aria-pressed={value === active}
          onClick={() => onPick(value)}
        >
          {value} {unit}
        </Button>
      ))}
    </HStack>
  );
}

function LengthPicker({
  length,
  cardCount,
  onLength,
}: {
  length: SessionLength;
  cardCount: number;
  onLength: (length: SessionLength) => void;
}) {
  return (
    <VStack align="stretch" gap={3}>
      <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2}>
        {LENGTHS.map(item => (
          <OptionButton
            key={item.kind}
            active={length.kind === item.kind}
            onClick={() => {
              if (length.kind !== item.kind) onLength(lengthOf(item.kind));
            }}
          >
            <HStack gap={3} w="full" minW={0} align="flex-start">
              <Box
                color="orange.fg"
                fontSize="lg"
                flexShrink={0}
                display={{ base: 'flex', sm: 'none', md: 'flex' }}
                alignItems="center"
                h="24px"
              >
                {item.icon}
              </Box>
              <Box minW={0}>
                <Text fontWeight="semibold">{item.label}</Text>
                <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                  {item.hint}
                </Text>
              </Box>
            </HStack>
          </OptionButton>
        ))}
      </SimpleGrid>
      {length.kind === 'count' ? (
        <VStack align="stretch" gap={2}>
          <ValueChips
            values={COUNT_OPTIONS}
            active={length.count}
            unit="sanaa"
            label="Sanojen määrä"
            onPick={count => onLength({ kind: 'count', count })}
          />
          {cardCount > 0 && cardCount < length.count ? (
            <Text fontSize="sm" color="fg.muted">
              Kortteja on {cardCount}, joten osa kysytään uudelleen.
            </Text>
          ) : null}
        </VStack>
      ) : null}
      {length.kind === 'time' ? (
        <ValueChips
          values={TIME_OPTIONS}
          active={length.minutes}
          unit="min"
          label="Kyselyn kesto"
          onPick={minutes => onLength({ kind: 'time', minutes })}
        />
      ) : null}
    </VStack>
  );
}

const MODES: {
  id: SetupMode;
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
  {
    id: 'apply',
    label: 'Lauseet',
    hint: 'Gemini tekee sanoista lauseita, jotka käännät.',
    icon: <LuSparkles />,
  },
];

function ApplyOptions({
  apply,
  cardCount,
  level,
  levelLocked,
  onApply,
  onLevel,
}: {
  apply: ApplySettings;
  cardCount: number;
  level: number;
  levelLocked: boolean;
  onApply: (apply: ApplySettings) => void;
  onLevel: (level: number) => void;
}) {
  return (
    <>
      <Box>
        <SectionLabel>Taso</SectionLabel>
        <LevelPicker level={level} onLevel={onLevel} locked={levelLocked} />
      </Box>
      <Box>
        <SectionLabel>Lauseen kieli</SectionLabel>
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2}>
          {SENTENCE_LANGUAGES.map(item => (
            <OptionButton
              key={item.id}
              active={apply.language === item.id}
              onClick={() => onApply({ ...apply, language: item.id })}
            >
              <Box minW={0}>
                <Text fontWeight="semibold">{item.label}</Text>
                <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                  {item.hint}
                </Text>
              </Box>
            </OptionButton>
          ))}
        </SimpleGrid>
      </Box>
      <Box>
        <SectionLabel>Sanoja</SectionLabel>
        <VStack align="stretch" gap={2}>
          <ValueChips
            values={APPLY_COUNTS}
            active={apply.count}
            unit="sanaa"
            label="Sanojen määrä"
            onPick={count => onApply({ ...apply, count })}
          />
          {cardCount > 0 && cardCount < apply.count ? (
            <Text fontSize="sm" color="fg.muted">
              Kortteja on {cardCount}, joten lauseita tulee {cardCount}.
            </Text>
          ) : null}
        </VStack>
      </Box>
    </>
  );
}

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
  length,
  apply,
  level,
  levelLocked,
  cardIds,
  /** Says what the restricted round asks, e.g. "Kerrattavat sanat". */
  restrictedLabel,
  onDirection,
  onMode,
  onLength,
  onApply,
  onLevel,
  onStart,
  onCancel,
}: {
  decks: Deck[];
  selectedIds: string[];
  direction: DirectionMode;
  mode: SetupMode;
  length: SessionLength;
  apply: ApplySettings;
  level: number;
  levelLocked: boolean;
  /** Asks only these cards; missing means every card of the selected decks. */
  cardIds?: string[];
  /**
   * Names what the restricted round asks, e.g. "Kerrattavat sanat", so the
   * screen does not count every card of the selected decks.
   */
  restrictedLabel?: string;
  onDirection: (direction: DirectionMode) => void;
  onMode: (mode: SetupMode) => void;
  onLength: (length: SessionLength) => void;
  onApply: (apply: ApplySettings) => void;
  onLevel: (level: number) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const selectedIdSet = new Set(selectedIds);
  const selected = decks.filter(deck => selectedIdSet.has(deck.id));
  const wanted = cardIds?.length ? new Set(cardIds) : null;
  const cards: StudyCard[] = selected.flatMap(deck =>
    deck.cards
      .filter(card => !wanted || wanted.has(card.id))
      .map(card => ({ ...card, deckId: deck.id }))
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
        subtitle={
          wanted && restrictedLabel
            ? `${restrictedLabel} · ${selectionSummary(selected, cards.length)}`
            : selectionSummary(selected, cards.length)
        }
        onBack={onCancel}
      />
      <Box>
        <SectionLabel>Tapa</SectionLabel>
        <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={2}>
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
      {mode === 'apply' ? (
        <ApplyOptions
          apply={apply}
          cardCount={cards.length}
          level={level}
          levelLocked={levelLocked}
          onApply={onApply}
          onLevel={onLevel}
        />
      ) : (
        <>
          <Box>
            <SectionLabel>Suunta</SectionLabel>
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2}>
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
                      display={{ base: 'flex', sm: 'none', md: 'flex' }}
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
            <SectionLabel>Pituus</SectionLabel>
            <LengthPicker
              length={length}
              cardCount={cards.length}
              onLength={onLength}
            />
          </Box>
        </>
      )}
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
