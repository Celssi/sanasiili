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
        <Heading as="h1" size="xl">
          Ei kysyttäviä kortteja
        </Heading>
        <Text color="gray.600">
          Valitusta joukosta ei löytynyt korttia tähän kyselytapaan.
        </Text>
        <Button borderRadius="full" onClick={() => onExit(counts)}>
          Sulje
        </Button>
      </VStack>
    );
  }

  return (
    <VStack align="stretch" gap={5}>
      <HStack justify="space-between" gap={3}>
        <Text color="gray.600">
          Oikein {counts.correct} · Väärin {counts.incorrect}
        </Text>
        <Button
          variant="ghost"
          borderRadius="full"
          onClick={() => onExit(counts)}
        >
          Lopeta
        </Button>
      </HStack>
      <Box
        bg="bg.panel"
        borderWidth="1px"
        borderColor="blackAlpha.100"
        borderRadius="3xl"
        p={{ base: 6, md: 8 }}
        minH="180px"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Heading as="h1" size="2xl" textAlign="center">
          {prompt.prompt}
        </Heading>
      </Box>

      {phase === 'ask' && mode === 'type' && (
        <Box
          as="form"
          onSubmit={event => {
            event.preventDefault();
            void grade(answersMatch(draft, prompt.answer));
          }}
        >
          <VStack align="stretch" gap={3}>
            <Input
              value={draft}
              onChange={event => setDraft(event.target.value)}
              placeholder="Kirjoita vastaus"
              bg="bg.panel"
              borderRadius="xl"
              size="lg"
              autoFocus
              aria-label="Vastaus"
            />
            <Button
              type="submit"
              colorPalette="orange"
              borderRadius="full"
              loading={busy}
              disabled={draft.trim().length === 0}
            >
              Tarkista
            </Button>
          </VStack>
        </Box>
      )}

      {phase === 'ask' && mode === 'think' && (
        <Button
          colorPalette="orange"
          borderRadius="full"
          onClick={() => setPhase('reveal')}
        >
          Näytä vastaus
        </Button>
      )}

      {phase === 'reveal' && (
        <VStack align="stretch" gap={3}>
          <Text fontSize="xl" textAlign="center" fontWeight="semibold">
            {prompt.answer}
          </Text>
          <HStack gap={2}>
            <Button
              flex="1"
              colorPalette="green"
              borderRadius="full"
              loading={busy}
              onClick={() => void grade(true)}
            >
              Oikein
            </Button>
            <Button
              flex="1"
              colorPalette="red"
              borderRadius="full"
              loading={busy}
              onClick={() => void grade(false)}
            >
              Väärin
            </Button>
          </HStack>
        </VStack>
      )}

      {phase === 'ask' && mode === 'choice' && (
        <VStack align="stretch" gap={2}>
          {prompt.choices?.map(choice => (
            <Button
              key={choice}
              variant="outline"
              borderRadius="xl"
              h="auto"
              py={3}
              whiteSpace="normal"
              loading={busy}
              onClick={() => void grade(answersMatch(choice, prompt.answer))}
            >
              {choice}
            </Button>
          ))}
        </VStack>
      )}

      {phase === 'result' && (
        <VStack align="stretch" gap={3}>
          <Text
            fontWeight="semibold"
            color={wasCorrect ? 'green.700' : 'red.700'}
            textAlign="center"
          >
            {wasCorrect ? 'Oikein' : 'Väärin'}
          </Text>
          {!wasCorrect && (
            <Text textAlign="center">Oikea vastaus: {prompt.answer}</Text>
          )}
          <Button
            colorPalette="orange"
            borderRadius="full"
            onClick={() => drawNext(prompt.cardId)}
          >
            Seuraava
          </Button>
        </VStack>
      )}
    </VStack>
  );
}
