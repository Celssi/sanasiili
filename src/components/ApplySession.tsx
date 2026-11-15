'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  HStack,
  Spinner,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { LuCheck, LuSparkles, LuX } from 'react-icons/lu';
import {
  sampleWords,
  type ApplyGrade,
  type ApplyItem,
  type SentenceLanguage,
} from '@/lib/application';
import { fetchGrade, fetchSentences } from '@/lib/applyClient';
import { PageHeader, Panel, ProgressBar } from '@/components/ui/layout';
import { RoundSummary, type Counts } from '@/components/RoundSummary';
import type { Deck } from '@/types';

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; items: ApplyItem[]; foreignTranslative: string };

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Jokin meni pieleen.';
}

function GradeResult({ grade, item }: { grade: ApplyGrade; item: ApplyItem }) {
  const tone = grade.correct ? 'green' : 'red';
  const showReference =
    grade.suggestion.trim().toLocaleLowerCase('fi') !==
    item.reference.trim().toLocaleLowerCase('fi');
  return (
    <Box
      bg={`${tone}.subtle`}
      borderWidth="1px"
      borderColor={`${tone}.muted`}
      borderRadius="2xl"
      px={4}
      py={3.5}
      role="status"
    >
      <HStack gap={2} color={`${tone}.fg`} fontWeight="semibold" mb={1}>
        {grade.correct ? <LuCheck /> : <LuX />}
        <Text>{grade.correct ? 'Oikein!' : 'Ei ihan'}</Text>
      </HStack>
      <Text>{grade.feedback}</Text>
      <Text fontSize="sm" color="fg.muted" mt={2.5}>
        {grade.correct ? 'Myös näin' : 'Oikea käännös'}
      </Text>
      <Text fontWeight="medium" overflowWrap="anywhere">
        {grade.suggestion}
      </Text>
      {showReference ? (
        <Text fontSize="sm" color="fg.muted" mt={1.5} overflowWrap="anywhere">
          Mallikäännös: {item.reference}
        </Text>
      ) : null}
      <Text fontSize="sm" color="fg.muted" mt={1.5}>
        Kortin sana: {item.a} = {item.b}
      </Text>
    </Box>
  );
}

function LoadingSentences({ count }: { count: number }) {
  return (
    <Panel px={6} py={12} textAlign="center">
      <VStack gap={3}>
        <Spinner color="orange.solid" size="lg" />
        <Text fontWeight="semibold">Claude kirjoittaa lauseita</Text>
        <Text color="fg.muted" fontSize="sm">
          {count} sanaa, tämä vie hetken.
        </Text>
      </VStack>
    </Panel>
  );
}

export function ApplySession({
  decks,
  selectedIds,
  language,
  count,
  level,
  onResult,
  onExit,
}: {
  decks: Deck[];
  selectedIds: string[];
  language: SentenceLanguage;
  count: number;
  level: number;
  /** Called after each graded answer, for daily counters. */
  onResult: (correct: boolean) => void;
  /** Summary when the round was cut short, null when it ended normally. */
  onExit: (summary: Counts | null) => void;
}) {
  const [round, setRound] = useState(0);
  return (
    <ApplyRound
      key={round}
      decks={decks}
      selectedIds={selectedIds}
      language={language}
      count={count}
      level={level}
      onResult={onResult}
      onExit={onExit}
      onRestart={() => {
        setRound(current => current + 1);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

function ApplyRound({
  decks,
  selectedIds,
  language,
  count,
  level,
  onResult,
  onExit,
  onRestart,
}: {
  decks: Deck[];
  selectedIds: string[];
  language: SentenceLanguage;
  count: number;
  level: number;
  onResult: (correct: boolean) => void;
  onExit: (summary: Counts | null) => void;
  onRestart: () => void;
}) {
  // Words are drawn once per round, so deck updates do not reshuffle them.
  const [words] = useState(() => {
    const selected = new Set(selectedIds);
    const cards = decks
      .filter(deck => selected.has(deck.id))
      .flatMap(deck => deck.cards);
    return sampleWords(cards, count, Math.random).map(card => ({
      cardId: card.id,
      a: card.a,
      b: card.b,
    }));
  });
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [grade, setGrade] = useState<ApplyGrade | null>(null);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [counts, setCounts] = useState<Counts>({ correct: 0, incorrect: 0 });
  const [finished, setFinished] = useState(false);
  const missed = useRef<{ key: string; prompt: string; answer: string }[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    fetchSentences(words, language, level).then(
      result => {
        if (active) setLoad({ state: 'ready', ...result });
      },
      (error: unknown) => {
        if (active) setLoad({ state: 'error', message: errorText(error) });
      }
    );
    return () => {
      active = false;
    };
  }, [words, language, level, attempt]);

  useEffect(() => {
    if (grade) nextRef.current?.focus();
  }, [grade]);

  const items = load.state === 'ready' ? load.items : [];
  const item = items[index];
  const answered = counts.correct + counts.incorrect;
  const instruction = useMemo(() => {
    if (!item || load.state !== 'ready') return '';
    return item.language === 'fi'
      ? `Käännä ${load.foreignTranslative}`
      : 'Käännä suomeksi';
  }, [item, load]);

  if (load.state === 'loading') {
    return (
      <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
        <PageHeader
          title="Lauseet"
          onBack={() => onExit(null)}
          backLabel="Lopeta"
        />
        <LoadingSentences count={words.length} />
      </VStack>
    );
  }

  if (load.state === 'error') {
    return (
      <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
        <PageHeader
          title="Lauseita ei saatu"
          subtitle={load.message}
          onBack={() => onExit(null)}
        />
        <Button
          colorPalette="orange"
          borderRadius="full"
          minH="52px"
          alignSelf="flex-start"
          px={8}
          onClick={() => {
            setLoad({ state: 'loading' });
            setAttempt(current => current + 1);
          }}
        >
          Yritä uudelleen
        </Button>
      </VStack>
    );
  }

  if (finished || !item) {
    return (
      <RoundSummary
        title="Lauseet käyty"
        counts={counts}
        missed={missed.current}
        onRestart={onRestart}
        onDone={() => onExit(null)}
      />
    );
  }

  const check = async () => {
    const answer = draft.trim();
    if (!answer || grading) return;
    setGrading(true);
    setGradeError(null);
    try {
      const result = await fetchGrade(item, answer, level);
      setGrade(result);
      onResult(result.correct);
      setCounts(current => ({
        correct: current.correct + (result.correct ? 1 : 0),
        incorrect: current.incorrect + (result.correct ? 0 : 1),
      }));
      if (!result.correct) {
        missed.current = [
          ...missed.current,
          {
            key: item.cardId,
            prompt: item.sentence,
            answer: result.suggestion,
          },
        ];
      }
    } catch (error) {
      setGradeError(errorText(error));
    } finally {
      setGrading(false);
    }
  };

  const next = () => {
    if (index + 1 >= items.length) {
      setFinished(true);
      window.scrollTo({ top: 0 });
      return;
    }
    setIndex(index + 1);
    setDraft('');
    setGrade(null);
    setGradeError(null);
  };

  return (
    <VStack align="stretch" gap={4} maxW="xl" mx="auto" w="full">
      <HStack justify="space-between" gap={3}>
        <Button
          variant="ghost"
          size="sm"
          borderRadius="full"
          ml={-3}
          color="fg.muted"
          onClick={() => onExit(answered > 0 ? counts : null)}
        >
          <LuX />
          Lopeta
        </Button>
        <Text fontSize="sm" color="fg.muted" fontVariantNumeric="tabular-nums">
          {counts.correct} oikein · {counts.incorrect} väärin
        </Text>
      </HStack>
      <Box>
        <HStack justify="space-between" fontSize="sm" mb={1.5}>
          <Text color="fg.muted">Lause</Text>
          <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
            {index + 1}/{items.length}
          </Text>
        </HStack>
        <ProgressBar value={answered} max={items.length} />
      </Box>
      <Panel px={{ base: 5, md: 7 }} py={{ base: 6, md: 8 }} shadow="raised">
        <HStack gap={1.5} color="orange.fg" fontSize="sm" fontWeight="medium">
          <LuSparkles />
          <Text>{instruction}</Text>
        </HStack>
        <Text
          fontSize={{ base: 'xl', md: '2xl' }}
          fontWeight="semibold"
          lineHeight="1.35"
          mt={3}
          overflowWrap="anywhere"
        >
          {item.sentence}
        </Text>
      </Panel>
      <VStack
        as="form"
        align="stretch"
        gap={3}
        onSubmit={event => {
          event.preventDefault();
          if (grade) next();
          else void check();
        }}
      >
        <Textarea
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (!grade) void check();
            }
          }}
          placeholder="Kirjoita käännös"
          aria-label="Käännös"
          rows={2}
          autoresize
          maxLength={400}
          readOnly={grade !== null}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          bg="bg.panel"
          borderRadius="xl"
          fontSize="lg"
          px={4}
          py={3}
        />
        {gradeError ? (
          <Text role="alert" color="red.fg" fontSize="sm">
            {gradeError}
          </Text>
        ) : null}
        {grade ? <GradeResult grade={grade} item={item} /> : null}
        {grade ? (
          <Button
            ref={nextRef}
            type="submit"
            colorPalette="orange"
            borderRadius="full"
            minH="56px"
            fontSize="md"
          >
            {index + 1 >= items.length ? 'Katso tulokset' : 'Seuraava'}
          </Button>
        ) : (
          <Button
            type="submit"
            colorPalette="orange"
            borderRadius="full"
            minH="56px"
            fontSize="md"
            loading={grading}
            loadingText="Claude arvioi"
            disabled={!draft.trim()}
          >
            Tarkista
          </Button>
        )}
      </VStack>
    </VStack>
  );
}
