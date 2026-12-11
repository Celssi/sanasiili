'use client';

import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuAward,
  LuCheck,
  LuHeart,
  LuMinus,
  LuPlus,
  LuSparkles,
  LuTrendingUp,
} from 'react-icons/lu';
import type {
  BadgeState,
  DailyTask,
  NestItem,
  WeekDay,
} from '@/lib/gamification';
import { levelById } from '@/lib/levels';
import { Panel, ProgressBar } from '@/components/ui/layout';

export type HubBadge = {
  id: string;
  title: string;
  state: BadgeState;
  /** Starts a review; missing when a parent is looking. */
  onPolish?: () => void;
};

export type HubSuggestion = {
  next: number;
  answers: number;
  correct: number;
  /** Set when the viewer may raise the level; otherwise a parent decides. */
  onAccept?: () => void;
};

export type HubTask = DailyTask & {
  /** Opens the exercise the task asks for; set only for the learner's own tasks. */
  onOpen?: () => void;
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text
      fontSize="xs"
      fontWeight="semibold"
      color="fg.muted"
      textTransform="uppercase"
      letterSpacing="0.06em"
      mb={2}
    >
      {children}
    </Text>
  );
}

function WeekStrip({
  days,
  active,
  goal,
  onGoal,
}: {
  days: WeekDay[];
  active: number;
  goal: number;
  onGoal?: (goal: number) => void;
}) {
  const met = active >= goal;
  return (
    <Box>
      <HStack justify="space-between" mb={2}>
        <SectionTitle>Viikkotavoite</SectionTitle>
        {onGoal ? (
          <HStack gap={1} mb={2}>
            <IconButton
              aria-label="Pienennä viikkotavoitetta"
              size="2xs"
              variant="ghost"
              borderRadius="full"
              disabled={goal <= 1}
              onClick={() => onGoal(goal - 1)}
            >
              <LuMinus />
            </IconButton>
            <Text
              fontSize="xs"
              color="fg.muted"
              minW="4.5rem"
              textAlign="center"
            >
              {goal} päivää
            </Text>
            <IconButton
              aria-label="Kasvata viikkotavoitetta"
              size="2xs"
              variant="ghost"
              borderRadius="full"
              disabled={goal >= 7}
              onClick={() => onGoal(goal + 1)}
            >
              <LuPlus />
            </IconButton>
          </HStack>
        ) : null}
      </HStack>
      <HStack gap={1.5} justify="space-between">
        {days.map(day => (
          <VStack key={day.key} gap={1} flex="1">
            <Flex
              boxSize={{ base: '30px', md: '34px' }}
              borderRadius="full"
              align="center"
              justify="center"
              bg={day.active ? 'orange.solid' : 'bg.muted'}
              color={day.active ? 'orange.contrast' : 'fg.subtle'}
              borderWidth={day.today ? '2px' : 0}
              borderColor="orange.solid"
              opacity={day.future ? 0.5 : 1}
              aria-label={`${day.label}: ${day.active ? 'harjoiteltu' : 'ei harjoiteltu'}`}
            >
              {day.active ? <LuCheck /> : null}
            </Flex>
            <Text fontSize="xs" color={day.today ? 'fg' : 'fg.muted'}>
              {day.label}
            </Text>
          </VStack>
        ))}
      </HStack>
      <Text fontSize="sm" color={met ? 'green.fg' : 'fg.muted'} mt={2}>
        {met
          ? `Tavoite saavutettu: ${active}/${goal} päivää. Hienoa!`
          : `${active}/${goal} harjoituspäivää tällä viikolla.`}
      </Text>
    </Box>
  );
}

/**
 * A done task stays a plain row; an open one is a button that starts its
 * exercise. Both keep the same layout, so the list does not jump.
 */
function TaskRow({ task, onOpen }: { task: HubTask; onOpen?: () => void }) {
  const marker = (
    <Flex
      boxSize="22px"
      borderRadius="full"
      flexShrink={0}
      align="center"
      justify="center"
      bg={task.done ? 'green.solid' : 'transparent'}
      color="green.contrast"
      borderWidth={task.done ? 0 : '2px'}
      borderColor="border.emphasized"
      fontSize="xs"
    >
      {task.done ? <LuCheck /> : null}
    </Flex>
  );
  const text = (
    <HStack justify="space-between" gap={2}>
      <Text
        fontSize="sm"
        color={task.done ? 'fg.muted' : 'fg'}
        textDecoration={task.done ? 'line-through' : 'none'}
      >
        {task.label}
      </Text>
      <Text
        fontSize="xs"
        color="fg.muted"
        flexShrink={0}
        fontVariantNumeric="tabular-nums"
      >
        {task.progress}/{task.target}
      </Text>
    </HStack>
  );
  if (task.done || !onOpen) {
    return (
      <HStack
        gap={3}
        aria-label={task.done ? `Tehtävä valmis: ${task.label}` : undefined}
      >
        {marker}
        <Box flex="1" minW={0}>
          {text}
        </Box>
      </HStack>
    );
  }
  return (
    <Button
      variant="ghost"
      w="full"
      h="auto"
      minH="44px"
      px={2}
      py={2}
      gap={3}
      borderRadius="xl"
      justifyContent="flex-start"
      textAlign="left"
      whiteSpace="normal"
      aria-label={`Aloita: ${task.label}`}
      onClick={onOpen}
    >
      {marker}
      <Box flex="1" minW={0}>
        {text}
      </Box>
    </Button>
  );
}

function Tasks({ tasks }: { tasks: HubTask[] }) {
  if (tasks.length === 0) return null;
  return (
    <Box>
      <SectionTitle>Päivän tehtävät</SectionTitle>
      <VStack align="stretch" gap={2}>
        {tasks.map(item => (
          <TaskRow key={item.id} task={item} onOpen={item.onOpen} />
        ))}
      </VStack>
    </Box>
  );
}

function Nest({
  items,
  next,
  toNext,
  bestKnown,
}: {
  items: NestItem[];
  next: NestItem | null;
  toNext: number;
  bestKnown: number;
}) {
  return (
    <Box>
      <SectionTitle>Siilin pesä</SectionTitle>
      <HStack gap={3} align="center">
        <Text fontSize="3xl" lineHeight="1" aria-hidden>
          🦔
        </Text>
        <HStack
          gap={1}
          flexWrap="wrap"
          fontSize="xl"
          aria-label={
            items.length
              ? `Pesässä: ${items.map(item => item.name).join(', ')}`
              : 'Pesä on vielä tyhjä'
          }
        >
          {items.length ? (
            items.map(item => (
              <Text as="span" key={item.name} title={item.name}>
                {item.emoji}
              </Text>
            ))
          ) : (
            <Text fontSize="sm" color="fg.muted">
              Pesä on vielä tyhjä.
            </Text>
          )}
        </HStack>
      </HStack>
      {next ? (
        <Box mt={2.5}>
          <ProgressBar value={bestKnown} max={next.at} />
          <Text fontSize="sm" color="fg.muted" mt={1.5}>
            Vielä {toNext} hallussa olevaa asiaa, niin siili saa {next.emoji}{' '}
            {next.object}.
          </Text>
        </Box>
      ) : (
        <Text fontSize="sm" color="fg.muted" mt={2}>
          Pesä on valmis. Siili on ylpeä sinusta!
        </Text>
      )}
    </Box>
  );
}

function Badges({ badges }: { badges: HubBadge[] }) {
  const earned = badges.filter(badge => badge.state !== 'locked');
  if (earned.length === 0) return null;
  const dull = earned.filter(badge => badge.state === 'dull');
  return (
    <Box>
      <SectionTitle>Merkit</SectionTitle>
      <HStack gap={2} flexWrap="wrap">
        {earned.map(badge => {
          const shiny = badge.state === 'shiny';
          return (
            <Button
              key={badge.id}
              size="xs"
              borderRadius="full"
              variant="outline"
              bg={shiny ? 'orange.subtle' : 'bg.muted'}
              borderColor={shiny ? 'orange.solid' : 'border'}
              color={shiny ? 'orange.fg' : 'fg.muted'}
              opacity={shiny ? 1 : 0.8}
              title={shiny ? 'Kiiltävä merkki' : 'Kiillota kertaamalla'}
              onClick={shiny ? undefined : badge.onPolish}
              cursor={!shiny && badge.onPolish ? 'pointer' : 'default'}
            >
              <LuAward />
              {badge.title}
              {shiny ? null : <LuSparkles />}
            </Button>
          );
        })}
      </HStack>
      {dull.length > 0 ? (
        <Text fontSize="sm" color="fg.muted" mt={2}>
          {dull.length === 1
            ? 'Yksi merkki on himmentynyt. Kiillota se kertaamalla.'
            : `${dull.length} merkkiä on himmentynyt. Kiillota ne kertaamalla.`}
        </Text>
      ) : null}
    </Box>
  );
}

function LevelUp({
  suggestion,
  learnerName,
}: {
  suggestion: HubSuggestion;
  learnerName: string | null;
}) {
  const level = levelById(suggestion.next);
  const percent = Math.round((suggestion.correct / suggestion.answers) * 100);
  return (
    <HStack
      bg="green.subtle"
      borderRadius="xl"
      px={4}
      py={3}
      gap={3}
      justify="space-between"
      flexWrap="wrap"
    >
      <HStack gap={2.5} align="flex-start">
        <Box color="green.fg" mt={0.5}>
          <LuTrendingUp />
        </Box>
        <Text fontSize="sm">
          {learnerName
            ? `${learnerName} on vastannut ${suggestion.correct}/${suggestion.answers} oikein (${percent} %). Valmis tasolle ${level.label}?`
            : suggestion.onAccept
              ? `Vastasit ${percent} % oikein. Olet valmis tasolle ${level.label}!`
              : `Vastasit ${percent} % oikein. Olet valmis tasolle ${level.label}! Vanhempasi voi nostaa tason.`}
        </Text>
      </HStack>
      {suggestion.onAccept ? (
        <Button
          size="sm"
          colorPalette="green"
          borderRadius="full"
          onClick={suggestion.onAccept}
        >
          Nosta tasoa
        </Button>
      ) : null}
    </HStack>
  );
}

/** The game layer: week, today's tasks, the nest, badges and level-ups. */
export function ProgressHub({
  week,
  tasks,
  nest,
  badges,
  suggestion,
  learnerName,
  onGoal,
  onReport,
}: {
  week: { days: WeekDay[]; active: number; goal: number };
  tasks: HubTask[];
  nest: {
    items: NestItem[];
    next: NestItem | null;
    toNext: number;
    bestKnown: number;
  };
  badges: HubBadge[];
  suggestion: HubSuggestion | null;
  /** The child's name when a parent is looking, else null. */
  learnerName: string | null;
  onGoal?: (goal: number) => void;
  /** Opens the weekly report; given when a parent is looking. */
  onReport?: () => void;
}) {
  return (
    <Panel p={{ base: 4, md: 5 }} mb={{ base: 5, md: 6 }}>
      <VStack align="stretch" gap={5}>
        {onReport && learnerName ? (
          <HStack justify="space-between" gap={3} flexWrap="wrap">
            <Text fontWeight="semibold">{learnerName}: tämä viikko</Text>
            <Button
              size="sm"
              colorPalette="orange"
              variant="outline"
              borderRadius="full"
              bg="bg.panel"
              onClick={onReport}
            >
              <LuHeart />
              Viikkoraportti ja kannustus
            </Button>
          </HStack>
        ) : null}
        {suggestion ? (
          <LevelUp suggestion={suggestion} learnerName={learnerName} />
        ) : null}
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 5, md: 8 }}>
          <WeekStrip
            days={week.days}
            active={week.active}
            goal={week.goal}
            onGoal={onGoal}
          />
          {tasks.length > 0 && !learnerName ? (
            <Tasks tasks={tasks} />
          ) : (
            <Nest {...nest} />
          )}
        </SimpleGrid>
        {tasks.length > 0 && !learnerName ? <Nest {...nest} /> : null}
        <Badges badges={badges} />
      </VStack>
    </Panel>
  );
}
