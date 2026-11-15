'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Kbd,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuArrowLeft,
  LuCheck,
  LuEye,
  LuRotateCcw,
  LuTimer,
  LuX,
} from 'react-icons/lu';
import { answersMatch } from '@/lib/answer';
import { pickPrompt, type Prompt, type StudyCard } from '@/lib/scheduling';
import { formatClock, roundFinished } from '@/lib/session';
import {
  ActionBar,
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
} from '@/components/ui/layout';
import type {
  Deck,
  DirectionMode,
  ProgressMap,
  SessionLength,
  StudyMode,
} from '@/types';

type Counts = { correct: number; incorrect: number };

/** Remaining milliseconds of a timed round; null for untimed rounds. */
function useCountdown(minutes: number | null, running: boolean) {
  const [endsAt] = useState(() =>
    minutes === null ? null : Date.now() + minutes * 60_000
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt === null || !running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [endsAt, running]);
  return endsAt === null ? null : Math.max(0, endsAt - now);
}

function ScoreChips({ counts }: { counts: Counts }) {
  const answered = counts.correct + counts.incorrect;
  return (
    <HStack
      gap={1.5}
      fontSize="sm"
      fontWeight="medium"
      fontVariantNumeric="tabular-nums"
    >
      <HStack
        gap={1}
        bg="green.subtle"
        color="green.fg"
        borderRadius="full"
        px={2.5}
        py={1}
        aria-label={`${counts.correct} oikein`}
      >
        <LuCheck />
        <Text>{counts.correct}</Text>
      </HStack>
      <HStack
        gap={1}
        bg="red.subtle"
        color="red.fg"
        borderRadius="full"
        px={2.5}
        py={1}
        aria-label={`${counts.incorrect} väärin`}
      >
        <LuX />
        <Text>{counts.incorrect}</Text>
      </HStack>
      {answered > 0 ? (
        <Text color="fg.muted" pl={1}>
          {Math.round((counts.correct / answered) * 100)} %
        </Text>
      ) : null}
    </HStack>
  );
}

function RoundMeter({
  length,
  answered,
  remaining,
}: {
  length: SessionLength;
  answered: number;
  remaining: number | null;
}) {
  if (length.kind === 'count') {
    return (
      <Box>
        <HStack justify="space-between" fontSize="sm" mb={1.5}>
          <Text color="fg.muted">Sana</Text>
          <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
            {Math.min(answered + 1, length.count)}/{length.count}
          </Text>
        </HStack>
        <ProgressBar value={answered} max={length.count} />
      </Box>
    );
  }
  if (length.kind === 'time' && remaining !== null) {
    const total = length.minutes * 60_000;
    return (
      <Box>
        <HStack justify="space-between" fontSize="sm" mb={1.5}>
          <HStack gap={1.5} color="fg.muted">
            <LuTimer />
            <Text>{remaining > 0 ? 'Aikaa jäljellä' : 'Aika loppui'}</Text>
          </HStack>
          <Text
            fontWeight="medium"
            fontVariantNumeric="tabular-nums"
            aria-live="off"
          >
            {remaining > 0 ? formatClock(remaining) : 'Vastaa vielä tähän'}
          </Text>
        </HStack>
        <ProgressBar value={total - remaining} max={total} />
      </Box>
    );
  }
  return null;
}

function RoundSummary({
  counts,
  missed,
  timed,
  onRestart,
  onDone,
}: {
  counts: Counts;
  missed: Prompt[];
  timed: boolean;
  onRestart: () => void;
  onDone: () => void;
}) {
  const answered = counts.correct + counts.incorrect;
  const percent =
    answered === 0 ? null : Math.round((counts.correct / answered) * 100);
  const seen = new Set<string>();
  const toPractice = missed.filter(item => {
    const key = `${item.cardId}-${item.direction}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
      <PageHeader
        title={timed ? 'Aika loppui' : 'Kierros valmis'}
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
              key={`${item.cardId}-${item.direction}`}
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

type Phase = 'ask' | 'reveal' | 'result';

function directionLabel(direction: Prompt['direction']) {
  return direction === 'ab' ? 'A → B' : 'B → A';
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <Box as="span" display={{ base: 'none', md: 'inline-flex' }} ml={1}>
      {children}
    </Box>
  );
}

function AnswerReveal({
  answer,
  result,
  typed,
}: {
  answer: string;
  result: boolean | null;
  typed: string | null;
}) {
  const tone = result === null ? 'orange' : result ? 'green' : 'red';
  return (
    <Box
      bg={`${tone}.subtle`}
      borderTopWidth="1px"
      borderColor={`${tone}.muted`}
      px={{ base: 5, md: 8 }}
      py={5}
      textAlign="center"
      aria-live="polite"
    >
      {result === null ? (
        <Text fontSize="sm" color="orange.fg" fontWeight="medium" mb={1}>
          Vastaus
        </Text>
      ) : (
        <HStack
          justify="center"
          gap={1.5}
          color={`${tone}.fg`}
          fontWeight="semibold"
          fontSize="sm"
          mb={1}
        >
          {result ? <LuCheck /> : <LuX />}
          <Text>{result ? 'Oikein' : 'Väärin'}</Text>
        </HStack>
      )}
      {typed !== null && result === false ? (
        <Text
          color="red.fg"
          textDecoration="line-through"
          mb={1}
          overflowWrap="anywhere"
        >
          {typed}
        </Text>
      ) : null}
      <Text
        fontSize={{ base: 'xl', md: '2xl' }}
        fontWeight="semibold"
        overflowWrap="anywhere"
      >
        {answer}
      </Text>
    </Box>
  );
}

function PromptCard({
  prompt,
  deck,
  phase,
  correct,
  typed,
}: {
  prompt: Prompt;
  deck: string;
  phase: Phase;
  correct: boolean | null;
  typed: string | null;
}) {
  const tone = phase === 'result' ? (correct ? 'green' : 'red') : 'orange';
  return (
    <Panel
      shadow="raised"
      borderRadius="3xl"
      flex="1"
      display="flex"
      flexDirection="column"
      minH={{ base: '240px', md: '300px' }}
      overflow="hidden"
      borderColor={phase === 'result' ? `${tone}.emphasized` : 'border'}
      transition="border-color 0.2s"
    >
      <Text
        fontSize="xs"
        fontWeight="medium"
        color="fg.subtle"
        textAlign="center"
        pt={4}
        px={4}
        truncate
      >
        {deck}
        {deck ? ' · ' : ''}
        {directionLabel(prompt.direction)}
      </Text>
      <Flex
        flex="1"
        align="center"
        justify="center"
        px={{ base: 5, md: 8 }}
        py={6}
      >
        <Heading
          as="h1"
          fontSize={{ base: '3xl', md: '4xl' }}
          fontWeight="semibold"
          textAlign="center"
          letterSpacing="-0.03em"
          lineHeight="1.15"
          overflowWrap="anywhere"
        >
          {prompt.prompt}
        </Heading>
      </Flex>
      {phase === 'ask' ? null : (
        <AnswerReveal
          answer={prompt.answer}
          result={phase === 'result' ? correct === true : null}
          typed={typed}
        />
      )}
    </Panel>
  );
}

function TypeAnswer({
  draft,
  busy,
  onDraft,
  onSubmit,
}: {
  draft: string;
  busy: boolean;
  onDraft: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <Box
      as="form"
      onSubmit={event => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <HStack gap={2}>
        <Input
          value={draft}
          onChange={event => onDraft(event.target.value)}
          placeholder="Kirjoita vastaus"
          bg="bg.panel"
          borderColor="border.emphasized"
          borderRadius="full"
          size="lg"
          minH="52px"
          px={5}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label="Vastaus"
        />
        <Button
          type="submit"
          colorPalette="orange"
          borderRadius="full"
          minH="52px"
          px={6}
          loading={busy}
          disabled={draft.trim().length === 0}
        >
          Tarkista
        </Button>
      </HStack>
    </Box>
  );
}

function ChoiceAnswer({
  choices,
  answer,
  picked,
  busy,
  onPick,
}: {
  choices: string[];
  answer: string;
  picked: string | null;
  busy: boolean;
  onPick: (choice: string) => void;
}) {
  const answered = picked !== null;
  return (
    <VStack align="stretch" gap={2}>
      {choices.map((choice, index) => {
        const isAnswer = answersMatch(choice, answer);
        const isPicked = picked === choice;
        const state = !answered
          ? 'idle'
          : isAnswer
            ? 'right'
            : isPicked
              ? 'wrong'
              : 'dim';
        return (
          <Button
            key={choice}
            variant="outline"
            justifyContent="flex-start"
            textAlign="left"
            borderRadius="xl"
            minH="56px"
            h="auto"
            py={3}
            px={4}
            whiteSpace="normal"
            fontSize="md"
            disabled={busy || answered}
            _disabled={{
              opacity: state === 'dim' ? 0.5 : 1,
              cursor: 'default',
            }}
            bg={
              state === 'right'
                ? 'green.subtle'
                : state === 'wrong'
                  ? 'red.subtle'
                  : 'bg.panel'
            }
            borderColor={
              state === 'right'
                ? 'green.solid'
                : state === 'wrong'
                  ? 'red.solid'
                  : 'border.emphasized'
            }
            borderWidth={state === 'right' || state === 'wrong' ? '2px' : '1px'}
            color="fg"
            onClick={() => onPick(choice)}
          >
            <Flex
              boxSize="28px"
              flexShrink={0}
              borderRadius="full"
              bg={
                state === 'right'
                  ? 'green.solid'
                  : state === 'wrong'
                    ? 'red.solid'
                    : 'bg.subtle'
              }
              color={
                state === 'right' || state === 'wrong' ? 'white' : 'fg.muted'
              }
              align="center"
              justify="center"
              fontSize="sm"
              fontWeight="semibold"
            >
              {state === 'right' ? (
                <LuCheck />
              ) : state === 'wrong' ? (
                <LuX />
              ) : (
                index + 1
              )}
            </Flex>
            <Text as="span" flex="1">
              {choice}
            </Text>
          </Button>
        );
      })}
    </VStack>
  );
}

type QuizProps = {
  decks: Deck[];
  selectedIds: string[];
  direction: DirectionMode;
  mode: StudyMode;
  length: SessionLength;
  progress: ProgressMap;
  onGrade: (prompt: Prompt, correct: boolean) => Promise<void>;
  /** Summary when the round was cut short, null when it ended normally. */
  onExit: (summary: Counts | null) => void;
};

export function QuizSession(props: QuizProps) {
  const [round, setRound] = useState(0);
  return (
    <QuizRound
      key={round}
      {...props}
      onRestart={() => {
        setRound(current => current + 1);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

function QuizRound({
  decks,
  selectedIds,
  direction,
  mode,
  length,
  progress,
  onGrade,
  onExit,
  onRestart,
}: QuizProps & { onRestart: () => void }) {
  const cards = useMemo<StudyCard[]>(() => {
    const selected = new Set(selectedIds);
    return decks
      .filter(deck => selected.has(deck.id))
      .flatMap(deck => deck.cards.map(card => ({ ...card, deckId: deck.id })));
  }, [decks, selectedIds]);
  const deckName = useMemo(() => {
    const names = new Map(decks.map(deck => [deck.id, deck.name]));
    return (deckId: string) =>
      selectedIds.length > 1 ? (names.get(deckId) ?? '') : '';
  }, [decks, selectedIds]);
  const [prompt, setPrompt] = useState<Prompt | null>(() =>
    pickPrompt(cards, progress, direction, mode, Math.random)
  );
  const [phase, setPhase] = useState<Phase>('ask');
  const [draft, setDraft] = useState('');
  const [typed, setTyped] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [wasCorrect, setWasCorrect] = useState<boolean | null>(null);
  const [counts, setCounts] = useState<Counts>({ correct: 0, incorrect: 0 });
  const asked = useRef<string[]>([]);
  const [missed, setMissed] = useState<Prompt[]>([]);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const remaining = useCountdown(
    length.kind === 'time' ? length.minutes : null,
    !finished
  );
  const timeUp = remaining === 0;

  const drawNext = (avoidCardId: string, answeredNow: number) => {
    if (roundFinished(length, answeredNow, timeUp)) {
      setFinished(true);
      window.scrollTo({ top: 0 });
      return;
    }
    setPrompt(
      pickPrompt(cards, progress, direction, mode, Math.random, {
        avoidCardId,
        // Word-count rounds go through different cards before repeating.
        askedCardIds:
          length.kind === 'count' ? new Set(asked.current) : undefined,
      })
    );
    setDraft('');
    setTyped(null);
    setPicked(null);
    setWasCorrect(null);
    setPhase('ask');
  };

  const answered = counts.correct + counts.incorrect;

  const grade = async (correct: boolean, advance: boolean) => {
    if (!prompt || busy) return;
    setBusy(true);
    try {
      await onGrade(prompt, correct);
      asked.current = [...asked.current, prompt.cardId];
      setCounts(current => ({
        correct: current.correct + (correct ? 1 : 0),
        incorrect: current.incorrect + (correct ? 0 : 1),
      }));
      if (!correct) setMissed(current => [...current, prompt]);
      if (advance) {
        drawNext(prompt.cardId, answered + 1);
      } else {
        setWasCorrect(correct);
        setPhase('result');
      }
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (prompt) drawNext(prompt.cardId, answered);
  };

  const pick = (choice: string) => {
    if (!prompt) return;
    setPicked(choice);
    void grade(answersMatch(choice, prompt.answer), false);
  };

  // Keyboard shortcuts for desktop use.
  useEffect(() => {
    if (!prompt || finished) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || busy) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, button')) return;
      if (
        mode === 'think' &&
        phase === 'ask' &&
        (event.key === ' ' || event.key === 'Enter')
      ) {
        event.preventDefault();
        setPhase('reveal');
      } else if (mode === 'think' && phase === 'reveal') {
        if (event.key === '1') void grade(false, true);
        if (event.key === '2') void grade(true, true);
      } else if (mode === 'choice' && phase === 'ask') {
        const index = Number(event.key) - 1;
        const choice = prompt.choices?.[index];
        if (choice !== undefined) pick(choice);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) {
    return (
      <RoundSummary
        counts={counts}
        missed={missed}
        timed={length.kind === 'time'}
        onRestart={onRestart}
        onDone={() => onExit(null)}
      />
    );
  }

  if (!prompt) {
    return (
      <VStack align="stretch" gap={5}>
        <PageHeader
          title="Ei kysyttäviä kortteja"
          subtitle="Valitusta joukosta ei löytynyt korttia tähän kyselytapaan."
          onBack={() => onExit(counts)}
        />
      </VStack>
    );
  }

  return (
    <VStack
      align="stretch"
      gap={4}
      minH={{ base: 'calc(100dvh - 7rem)', md: 'auto' }}
      maxW="xl"
      mx="auto"
      w="full"
    >
      <HStack justify="space-between" gap={3}>
        <Button
          variant="ghost"
          size="sm"
          borderRadius="full"
          ml={-3}
          color="fg.muted"
          onClick={() => onExit(counts)}
        >
          <LuX />
          Lopeta
        </Button>
        <ScoreChips counts={counts} />
      </HStack>
      <RoundMeter length={length} answered={answered} remaining={remaining} />

      <PromptCard
        key={`${prompt.cardId}-${prompt.direction}-${answered}`}
        prompt={prompt}
        deck={deckName(prompt.deckId)}
        phase={phase}
        correct={wasCorrect}
        typed={mode === 'type' ? typed : null}
      />

      <Box pb="max(0.5rem, env(safe-area-inset-bottom))">
        {mode === 'choice' ? (
          <VStack align="stretch" gap={3}>
            <ChoiceAnswer
              choices={prompt.choices ?? []}
              answer={prompt.answer}
              picked={picked}
              busy={busy}
              onPick={pick}
            />
            {phase === 'result' ? <NextButton onNext={next} /> : null}
          </VStack>
        ) : mode === 'type' ? (
          phase === 'result' ? (
            <NextButton onNext={next} />
          ) : (
            <TypeAnswer
              draft={draft}
              busy={busy}
              onDraft={setDraft}
              onSubmit={() => {
                setTyped(draft.trim());
                void grade(answersMatch(draft, prompt.answer), false);
              }}
            />
          )
        ) : (
          <ThinkControls
            phase={phase}
            busy={busy}
            onReveal={() => setPhase('reveal')}
            onGrade={correct => void grade(correct, true)}
          />
        )}
      </Box>
    </VStack>
  );
}

function ThinkControls({
  phase,
  busy,
  onReveal,
  onGrade,
}: {
  phase: Phase;
  busy: boolean;
  onReveal: () => void;
  onGrade: (correct: boolean) => void;
}) {
  if (phase === 'reveal') {
    return (
      <HStack gap={2}>
        <Button
          flex="1"
          variant="outline"
          colorPalette="red"
          bg="bg.panel"
          borderRadius="full"
          minH="56px"
          fontSize="md"
          loading={busy}
          onClick={() => onGrade(false)}
        >
          <LuX />
          En osannut
          <Hint>
            <Kbd size="sm">1</Kbd>
          </Hint>
        </Button>
        <Button
          flex="1"
          colorPalette="green"
          borderRadius="full"
          minH="56px"
          fontSize="md"
          loading={busy}
          onClick={() => onGrade(true)}
        >
          <LuCheck />
          Osasin
          <Hint>
            <Kbd size="sm" colorPalette="green">
              2
            </Kbd>
          </Hint>
        </Button>
      </HStack>
    );
  }
  return (
    <Button
      w="full"
      colorPalette="orange"
      borderRadius="full"
      minH="56px"
      fontSize="md"
      onClick={onReveal}
    >
      <LuEye />
      Näytä vastaus
      <Hint>
        <Kbd size="sm">Välilyönti</Kbd>
      </Hint>
    </Button>
  );
}

function NextButton({ onNext }: { onNext: () => void }) {
  return (
    <Button
      w="full"
      colorPalette="orange"
      borderRadius="full"
      minH="56px"
      fontSize="md"
      autoFocus
      onClick={onNext}
    >
      Seuraava
      <Hint>
        <Kbd size="sm">Enter</Kbd>
      </Hint>
    </Button>
  );
}
