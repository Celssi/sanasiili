'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Kbd,
  Text,
  VStack,
} from '@chakra-ui/react';
import { LuCheck, LuEye, LuX } from 'react-icons/lu';
import { answersMatch } from '@/lib/answer';
import { pickPrompt, type Prompt, type StudyCard } from '@/lib/scheduling';
import { PageHeader, Panel } from '@/components/ui/layout';
import type { Deck, DirectionMode, ProgressMap, StudyMode } from '@/types';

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

export function QuizSession({
  decks,
  selectedIds,
  direction,
  mode,
  progress,
  onGrade,
  onExit,
}: {
  decks: Deck[];
  selectedIds: string[];
  direction: DirectionMode;
  mode: StudyMode;
  progress: ProgressMap;
  onGrade: (prompt: Prompt, correct: boolean) => Promise<void>;
  onExit: (summary: { correct: number; incorrect: number }) => void;
}) {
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
  const [counts, setCounts] = useState({ correct: 0, incorrect: 0 });
  const [busy, setBusy] = useState(false);

  const drawNext = (avoidCardId?: string) => {
    setPrompt(
      pickPrompt(cards, progress, direction, mode, Math.random, avoidCardId)
    );
    setDraft('');
    setTyped(null);
    setPicked(null);
    setWasCorrect(null);
    setPhase('ask');
  };

  const grade = async (correct: boolean, advance: boolean) => {
    if (!prompt || busy) return;
    setBusy(true);
    try {
      await onGrade(prompt, correct);
      setCounts(current => ({
        correct: current.correct + (correct ? 1 : 0),
        incorrect: current.incorrect + (correct ? 0 : 1),
      }));
      if (advance) {
        drawNext(prompt.cardId);
      } else {
        setWasCorrect(correct);
        setPhase('result');
      }
    } finally {
      setBusy(false);
    }
  };

  const pick = (choice: string) => {
    if (!prompt) return;
    setPicked(choice);
    void grade(answersMatch(choice, prompt.answer), false);
  };

  // Keyboard shortcuts for desktop use.
  useEffect(() => {
    if (!prompt) return;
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

  const answered = counts.correct + counts.incorrect;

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
      </HStack>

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
            {phase === 'result' ? (
              <NextButton onNext={() => drawNext(prompt.cardId)} />
            ) : null}
          </VStack>
        ) : mode === 'type' ? (
          phase === 'result' ? (
            <NextButton onNext={() => drawNext(prompt.cardId)} />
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
        ) : phase === 'reveal' ? (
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
              onClick={() => void grade(false, true)}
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
              onClick={() => void grade(true, true)}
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
        ) : (
          <Button
            w="full"
            colorPalette="orange"
            borderRadius="full"
            minH="56px"
            fontSize="md"
            onClick={() => setPhase('reveal')}
          >
            <LuEye />
            Näytä vastaus
            <Hint>
              <Kbd size="sm">Välilyönti</Kbd>
            </Hint>
          </Button>
        )}
      </Box>
    </VStack>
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
