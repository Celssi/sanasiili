'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Heading,
  HStack,
  Input,
  Text,
  VStack,
} from '@chakra-ui/react';
import { answersMatch } from '@/lib/answer';
import { pickPrompt, type Prompt, type StudyCard } from '@/lib/scheduling';
import type { Deck, DirectionMode, ProgressMap, StudyMode } from '@/types';

type Phase = 'ask' | 'reveal' | 'result' | 'empty';

function directionLabel(direction: Prompt['direction']) {
  return direction === 'ab' ? 'A → B' : 'B → A';
}

function PromptCard({ prompt, deck }: { prompt: Prompt; deck: string }) {
  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderColor="blackAlpha.100"
      borderRadius="3xl"
      shadow="sm"
      px={{ base: 5, md: 8 }}
      py={{ base: 8, md: 12 }}
      minH={{ base: '220px', md: '260px' }}
      flex="1"
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      gap={3}
    >
      <Text fontSize="sm" color="gray.500">
        {deck}
        {deck ? ' · ' : ''}
        {directionLabel(prompt.direction)}
      </Text>
      <Heading
        as="h1"
        size={{ base: '2xl', md: '3xl' }}
        textAlign="center"
        letterSpacing="-0.03em"
        lineHeight="short"
      >
        {prompt.prompt}
      </Heading>
    </Box>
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
      <VStack align="stretch" gap={3}>
        <Input
          value={draft}
          onChange={event => onDraft(event.target.value)}
          placeholder="Kirjoita vastaus"
          bg="bg.panel"
          borderRadius="xl"
          size="lg"
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          enterKeyHint="done"
          aria-label="Vastaus"
        />
        <Button
          type="submit"
          colorPalette="orange"
          borderRadius="full"
          minH="48px"
          loading={busy}
          disabled={draft.trim().length === 0}
        >
          Tarkista
        </Button>
      </VStack>
    </Box>
  );
}

function ChoiceAnswer({
  choices,
  busy,
  onPick,
}: {
  choices: string[];
  busy: boolean;
  onPick: (choice: string) => void;
}) {
  return (
    <VStack align="stretch" gap={2}>
      {choices.map(choice => (
        <Button
          key={choice}
          variant="outline"
          bg="bg.panel"
          borderRadius="xl"
          minH="52px"
          h="auto"
          py={3}
          whiteSpace="normal"
          loading={busy}
          onClick={() => onPick(choice)}
        >
          {choice}
        </Button>
      ))}
    </VStack>
  );
}

function RevealAnswer({
  answer,
  busy,
  onGrade,
}: {
  answer: string;
  busy: boolean;
  onGrade: (correct: boolean) => void;
}) {
  return (
    <VStack align="stretch" gap={3}>
      <Box bg="orange.50" borderRadius="2xl" px={4} py={4} textAlign="center">
        <Text fontSize="sm" color="orange.800" mb={1}>
          Vastaus
        </Text>
        <Text fontSize="xl" fontWeight="semibold">
          {answer}
        </Text>
      </Box>
      <HStack gap={2}>
        <Button
          flex="1"
          colorPalette="green"
          borderRadius="full"
          minH="48px"
          loading={busy}
          onClick={() => onGrade(true)}
        >
          Oikein
        </Button>
        <Button
          flex="1"
          colorPalette="red"
          borderRadius="full"
          minH="48px"
          loading={busy}
          onClick={() => onGrade(false)}
        >
          Väärin
        </Button>
      </HStack>
    </VStack>
  );
}

function ResultAnswer({
  correct,
  answer,
  onNext,
}: {
  correct: boolean;
  answer: string;
  onNext: () => void;
}) {
  return (
    <VStack align="stretch" gap={3}>
      <Box
        bg={correct ? 'green.50' : 'red.50'}
        borderRadius="2xl"
        px={4}
        py={4}
        textAlign="center"
      >
        <Text fontWeight="semibold" color={correct ? 'green.800' : 'red.800'}>
          {correct ? 'Oikein' : 'Väärin'}
        </Text>
        {!correct && <Text mt={1}>Oikea vastaus: {answer}</Text>}
      </Box>
      <Button
        colorPalette="orange"
        borderRadius="full"
        minH="48px"
        onClick={onNext}
      >
        Seuraava
      </Button>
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
    return (deckId: string) => names.get(deckId) ?? '';
  }, [decks]);
  const [prompt, setPrompt] = useState<Prompt | null>(() =>
    pickPrompt(cards, progress, direction, mode, Math.random)
  );
  const [phase, setPhase] = useState<Phase>(prompt ? 'ask' : 'empty');
  const [draft, setDraft] = useState('');
  const [wasCorrect, setWasCorrect] = useState<boolean | null>(null);
  const [counts, setCounts] = useState({ correct: 0, incorrect: 0 });
  const [busy, setBusy] = useState(false);

  const drawNext = (avoidCardId?: string) => {
    const next = pickPrompt(
      cards,
      progress,
      direction,
      mode,
      Math.random,
      avoidCardId
    );
    setPrompt(next);
    setDraft('');
    setWasCorrect(null);
    setPhase(next ? 'ask' : 'empty');
  };

  const grade = async (correct: boolean) => {
    if (!prompt || busy) return;
    setBusy(true);
    try {
      await onGrade(prompt, correct);
      setWasCorrect(correct);
      setCounts(current => ({
        correct: current.correct + (correct ? 1 : 0),
        incorrect: current.incorrect + (correct ? 0 : 1),
      }));
      setPhase('result');
    } finally {
      setBusy(false);
    }
  };

  if (phase === 'empty' || !prompt) {
    return (
      <VStack align="stretch" gap={4}>
        <Heading as="h1" size="2xl" letterSpacing="-0.03em">
          Ei kysyttäviä kortteja
        </Heading>
        <Text color="gray.600">
          Valitusta joukosta ei löytynyt korttia tähän kyselytapaan.
        </Text>
        <Button borderRadius="full" minH="48px" onClick={() => onExit(counts)}>
          Sulje
        </Button>
      </VStack>
    );
  }

  return (
    <VStack
      align="stretch"
      gap={4}
      minH={{ base: 'calc(100dvh - 6.5rem)', md: 'auto' }}
    >
      <HStack justify="space-between" gap={3}>
        <HStack gap={2} fontSize="sm">
          <Text
            bg="green.50"
            color="green.800"
            borderRadius="full"
            px={3}
            py={1}
          >
            {counts.correct} oikein
          </Text>
          <Text bg="red.50" color="red.800" borderRadius="full" px={3} py={1}>
            {counts.incorrect} väärin
          </Text>
        </HStack>
        <Button
          variant="ghost"
          borderRadius="full"
          minH="40px"
          onClick={() => onExit(counts)}
        >
          Lopeta
        </Button>
      </HStack>
      <PromptCard prompt={prompt} deck={deckName(prompt.deckId)} />
      {phase === 'reveal' ? (
        <RevealAnswer
          answer={prompt.answer}
          busy={busy}
          onGrade={correct => void grade(correct)}
        />
      ) : phase === 'result' ? (
        <ResultAnswer
          correct={wasCorrect === true}
          answer={prompt.answer}
          onNext={() => drawNext(prompt.cardId)}
        />
      ) : mode === 'type' ? (
        <TypeAnswer
          draft={draft}
          busy={busy}
          onDraft={setDraft}
          onSubmit={() => void grade(answersMatch(draft, prompt.answer))}
        />
      ) : mode === 'choice' ? (
        <ChoiceAnswer
          choices={prompt.choices ?? []}
          busy={busy}
          onPick={choice => void grade(answersMatch(choice, prompt.answer))}
        />
      ) : (
        <Button
          colorPalette="orange"
          borderRadius="full"
          minH="48px"
          onClick={() => setPhase('reveal')}
        >
          Näytä vastaus
        </Button>
      )}
    </VStack>
  );
}
