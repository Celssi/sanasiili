'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { LuCheck, LuPlay, LuSparkles, LuX } from 'react-icons/lu';
import {
  formatNumber,
  numbersMatch,
  parseNumberAnswer,
  pickPieces,
  PRACTICE_COUNTS,
  type Question,
} from '@/lib/materials';
import { fetchQuestions, gradeShort } from '@/lib/materialsClient';
import { shuffle } from '@/lib/scheduling';
import { levelById } from '@/lib/levels';
import {
  ActionBar,
  PageHeader,
  Panel,
  ProgressBar,
} from '@/components/ui/layout';
import { LevelPicker } from '@/components/LevelPicker';
import { RoundSummary, type Counts } from '@/components/RoundSummary';
import type { Material, Piece, ProgressMap } from '@/types';

type PieceInfo = Piece & { materialId: string; subject: string };

type Outcome = { correct: boolean; feedback: string };

const TYPE_LABELS: Record<Question['type'], string> = {
  choice: 'Valitse oikea vaihtoehto',
  truefalse: 'Tosi vai epätosi?',
  short: 'Vastaa omin sanoin',
  number: 'Laske',
};

function correctAnswer(question: Question): string {
  switch (question.type) {
    case 'choice':
      return question.options[question.answerIndex] ?? '';
    case 'truefalse':
      return question.answer ? 'Tosi' : 'Epätosi';
    case 'number':
      return `${formatNumber(question.answer)}${question.unit ? ` ${question.unit}` : ''}`;
    case 'short':
      return question.reference;
  }
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Jokin meni pieleen.';
}

// ----- Setup -----

export function MaterialSetup({
  materials,
  count,
  level,
  levelLocked,
  onCount,
  onLevel,
  onStart,
  onCancel,
}: {
  materials: Material[];
  count: number;
  level: number;
  levelLocked: boolean;
  onCount: (count: number) => void;
  onLevel: (level: number) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const pieceCount = materials.reduce(
    (sum, material) => sum + material.pieces.length,
    0
  );
  const names =
    materials.length <= 2
      ? materials.map(material => material.title).join(', ')
      : `${materials.length} aineistoa`;
  return (
    <VStack align="stretch" gap={6}>
      <PageHeader
        title="Harjoittele"
        subtitle={`${names} · ${pieceCount} tietopalaa`}
        onBack={onCancel}
        backLabel="Aineistot"
      />
      <Box>
        <Text
          fontSize="xs"
          fontWeight="semibold"
          color="fg.muted"
          textTransform="uppercase"
          letterSpacing="0.06em"
          mb={2.5}
        >
          Kysymyksiä
        </Text>
        <HStack gap={2} flexWrap="wrap">
          {PRACTICE_COUNTS.map(value => (
            <Button
              key={value}
              size="sm"
              borderRadius="full"
              minH="40px"
              px={4}
              variant={value === count ? 'solid' : 'outline'}
              colorPalette={value === count ? 'orange' : 'gray'}
              bg={value === count ? undefined : 'bg.panel'}
              aria-pressed={value === count}
              onClick={() => onCount(value)}
            >
              {value}
            </Button>
          ))}
        </HStack>
        {pieceCount < count ? (
          <Text fontSize="sm" color="fg.muted" mt={2}>
            Tietopaloja on {pieceCount}, joten kysymyksiä tulee {pieceCount}.
          </Text>
        ) : null}
      </Box>
      <Box>
        <Text
          fontSize="xs"
          fontWeight="semibold"
          color="fg.muted"
          textTransform="uppercase"
          letterSpacing="0.06em"
          mb={2.5}
        >
          Taso
        </Text>
        <LevelPicker level={level} onLevel={onLevel} locked={levelLocked} />
      </Box>
      <ActionBar>
        <Button
          colorPalette="orange"
          borderRadius="full"
          size="lg"
          minH="52px"
          w={{ base: 'full', sm: 'auto' }}
          px={8}
          disabled={pieceCount === 0}
          onClick={onStart}
        >
          <LuPlay />
          Aloita
        </Button>
      </ActionBar>
    </VStack>
  );
}

// ----- Answer inputs -----

function ChoiceInput({
  question,
  picked,
  locked,
  onPick,
}: {
  question: Extract<Question, { type: 'choice' }>;
  picked: number | null;
  locked: boolean;
  onPick: (index: number) => void;
}) {
  return (
    <VStack align="stretch" gap={2}>
      {question.options.map((option, index) => {
        const isAnswer = locked && index === question.answerIndex;
        const isWrong = locked && index === picked && !isAnswer;
        return (
          <Button
            key={option}
            variant="outline"
            h="auto"
            minH="56px"
            py={3}
            px={4}
            borderRadius="xl"
            justifyContent="flex-start"
            textAlign="left"
            whiteSpace="normal"
            bg={isAnswer ? 'green.subtle' : isWrong ? 'red.subtle' : 'bg.panel'}
            borderColor={
              isAnswer
                ? 'green.solid'
                : isWrong
                  ? 'red.solid'
                  : 'border.emphasized'
            }
            color="fg"
            disabled={locked && !isAnswer && !isWrong}
            onClick={() => {
              if (!locked) onPick(index);
            }}
          >
            {option}
          </Button>
        );
      })}
    </VStack>
  );
}

function TrueFalseInput({
  question,
  picked,
  locked,
  onPick,
}: {
  question: Extract<Question, { type: 'truefalse' }>;
  picked: boolean | null;
  locked: boolean;
  onPick: (value: boolean) => void;
}) {
  return (
    <SimpleGrid columns={2} gap={2}>
      {[true, false].map(value => {
        const isAnswer = locked && value === question.answer;
        const isWrong = locked && value === picked && !isAnswer;
        return (
          <Button
            key={String(value)}
            variant="outline"
            minH="56px"
            borderRadius="xl"
            fontSize="md"
            bg={isAnswer ? 'green.subtle' : isWrong ? 'red.subtle' : 'bg.panel'}
            borderColor={
              isAnswer
                ? 'green.solid'
                : isWrong
                  ? 'red.solid'
                  : 'border.emphasized'
            }
            color="fg"
            onClick={() => {
              if (!locked) onPick(value);
            }}
          >
            {value ? 'Tosi' : 'Epätosi'}
          </Button>
        );
      })}
    </SimpleGrid>
  );
}

function TextInput({
  question,
  draft,
  locked,
  busy,
  onDraft,
  onSubmit,
}: {
  question: Question;
  draft: string;
  locked: boolean;
  busy: boolean;
  onDraft: (value: string) => void;
  onSubmit: () => void;
}) {
  const isNumber = question.type === 'number';
  return (
    <VStack
      as="form"
      align="stretch"
      gap={2}
      onSubmit={event => {
        event.preventDefault();
        if (!locked && draft.trim()) onSubmit();
      }}
    >
      {isNumber ? (
        <HStack gap={2}>
          <Input
            value={draft}
            onChange={event => onDraft(event.target.value)}
            inputMode="decimal"
            placeholder="Vastaus"
            aria-label="Vastaus"
            readOnly={locked}
            autoFocus
            autoComplete="off"
            bg="bg.panel"
            borderRadius="xl"
            size="lg"
            fontSize="xl"
          />
          {question.unit ? (
            <Text color="fg.muted" flexShrink={0}>
              {question.unit}
            </Text>
          ) : null}
        </HStack>
      ) : (
        <Textarea
          value={draft}
          onChange={event => onDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (!locked && draft.trim()) onSubmit();
            }
          }}
          placeholder="Kirjoita vastaus"
          aria-label="Vastaus"
          readOnly={locked}
          autoFocus
          autoresize
          rows={2}
          maxLength={600}
          bg="bg.panel"
          borderRadius="xl"
          fontSize="lg"
        />
      )}
      {locked ? null : (
        <Button
          type="submit"
          colorPalette="orange"
          borderRadius="full"
          minH="52px"
          loading={busy}
          loadingText="Claude arvioi"
          disabled={!draft.trim()}
        >
          Tarkista
        </Button>
      )}
    </VStack>
  );
}

function OutcomePanel({
  question,
  outcome,
}: {
  question: Question;
  outcome: Outcome;
}) {
  const tone = outcome.correct ? 'green' : 'red';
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
        {outcome.correct ? <LuCheck /> : <LuX />}
        <Text>{outcome.correct ? 'Oikein!' : 'Ei ihan'}</Text>
      </HStack>
      {outcome.feedback ? <Text>{outcome.feedback}</Text> : null}
      {outcome.correct && question.type !== 'short' ? null : (
        <>
          <Text fontSize="sm" color="fg.muted" mt={2}>
            {question.type === 'short' ? 'Mallivastaus' : 'Oikea vastaus'}
          </Text>
          <Text fontWeight="medium">{correctAnswer(question)}</Text>
        </>
      )}
      {question.explanation ? (
        <Text fontSize="sm" color="fg.muted" mt={2}>
          {question.explanation}
        </Text>
      ) : null}
    </Box>
  );
}

function LoadingOrError({
  load,
  pieceCount,
  level,
  onExit,
  onRetry,
}: {
  load: Exclude<Load, { state: 'ready' }>;
  pieceCount: number;
  level: number;
  onExit: () => void;
  onRetry: () => void;
}) {
  if (load.state === 'loading') {
    return (
      <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
        <PageHeader title="Harjoittele" onBack={onExit} backLabel="Lopeta" />
        <Panel px={6} py={12} textAlign="center">
          <VStack gap={3}>
            <Spinner color="orange.solid" size="lg" />
            <Text fontWeight="semibold">Claude keksii kysymyksiä</Text>
            <Text color="fg.muted" fontSize="sm">
              {pieceCount} kysymystä tasolla {levelById(level).label}.
            </Text>
          </VStack>
        </Panel>
      </VStack>
    );
  }
  return (
    <VStack align="stretch" gap={5} maxW="xl" mx="auto" w="full">
      <PageHeader
        title="Kysymyksiä ei saatu"
        subtitle={load.message}
        onBack={onExit}
        backLabel="Aineistot"
      />
      <Button
        colorPalette="orange"
        borderRadius="full"
        minH="52px"
        alignSelf="flex-start"
        px={8}
        onClick={onRetry}
      >
        Yritä uudelleen
      </Button>
    </VStack>
  );
}

function AnswerArea({
  question,
  draft,
  picked,
  locked,
  busy,
  onDraft,
  onPick,
  onSubmitText,
}: {
  question: Question;
  draft: string;
  picked: number | boolean | null;
  locked: boolean;
  busy: boolean;
  onDraft: (value: string) => void;
  onPick: (value: number | boolean, correct: boolean) => void;
  onSubmitText: () => void;
}) {
  if (question.type === 'choice') {
    return (
      <ChoiceInput
        question={question}
        picked={typeof picked === 'number' ? picked : null}
        locked={locked || busy}
        onPick={choice => onPick(choice, choice === question.answerIndex)}
      />
    );
  }
  if (question.type === 'truefalse') {
    return (
      <TrueFalseInput
        question={question}
        picked={typeof picked === 'boolean' ? picked : null}
        locked={locked || busy}
        onPick={value => onPick(value, value === question.answer)}
      />
    );
  }
  return (
    <TextInput
      question={question}
      draft={draft}
      locked={locked}
      busy={busy}
      onDraft={onDraft}
      onSubmit={onSubmitText}
    />
  );
}

// ----- Session -----

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; questions: Question[] };

/** Asks Claude for questions, one request per subject, then mixes them. */
async function loadQuestions(
  pieces: PieceInfo[],
  level: number
): Promise<Question[]> {
  const bySubject = new Map<string, PieceInfo[]>();
  for (const piece of pieces) {
    bySubject.set(piece.subject, [
      ...(bySubject.get(piece.subject) ?? []),
      piece,
    ]);
  }
  const batches = await Promise.all(
    [...bySubject].map(([subject, group]) =>
      fetchQuestions({
        subject: subject || 'Yleinen',
        level,
        pieces: group.map(({ id, kind, text, example }) => ({
          id,
          kind,
          text,
          example,
        })),
      })
    )
  );
  return shuffle(
    batches.flatMap(batch => batch.questions),
    Math.random
  );
}

export function MaterialSession(props: {
  materials: Material[];
  progress: ProgressMap;
  count: number;
  level: number;
  onGrade: (piece: PieceInfo, correct: boolean) => Promise<void>;
  onExit: (summary: Counts | null) => void;
}) {
  const [round, setRound] = useState(0);
  return (
    <MaterialRound
      key={round}
      {...props}
      onRestart={() => {
        setRound(current => current + 1);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

function MaterialRound({
  materials,
  progress,
  count,
  level,
  onGrade,
  onExit,
  onRestart,
}: {
  materials: Material[];
  progress: ProgressMap;
  count: number;
  level: number;
  onGrade: (piece: PieceInfo, correct: boolean) => Promise<void>;
  onExit: (summary: Counts | null) => void;
  onRestart: () => void;
}) {
  // Pieces are drawn once per round, weighted toward weak and fading ones.
  const [pieces] = useState<PieceInfo[]>(() =>
    pickPieces(
      materials.flatMap(material =>
        material.pieces.map(piece => ({
          ...piece,
          materialId: material.id,
          subject: material.subject,
        }))
      ),
      progress,
      count,
      Date.now(),
      Math.random
    )
  );
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<number | boolean | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [counts, setCounts] = useState<Counts>({ correct: 0, incorrect: 0 });
  const [finished, setFinished] = useState(false);
  const missed = useRef<{ key: string; prompt: string; answer: string }[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    loadQuestions(pieces, level).then(
      questions => {
        if (!active) return;
        setLoad(
          questions.length > 0
            ? { state: 'ready', questions }
            : { state: 'error', message: 'Kysymyksiä ei syntynyt.' }
        );
      },
      (error: unknown) => {
        if (active) setLoad({ state: 'error', message: errorText(error) });
      }
    );
    return () => {
      active = false;
    };
  }, [pieces, level, attempt]);

  useEffect(() => {
    if (outcome) nextRef.current?.focus();
  }, [outcome]);

  if (load.state !== 'ready') {
    return (
      <LoadingOrError
        load={load}
        pieceCount={pieces.length}
        level={level}
        onExit={() => onExit(null)}
        onRetry={() => {
          setLoad({ state: 'loading' });
          setAttempt(current => current + 1);
        }}
      />
    );
  }

  const questions = load.questions;
  const question = questions[index];
  const piece = pieces.find(item => item.id === question?.pieceId);

  if (finished || !question || !piece) {
    return (
      <RoundSummary
        title="Harjoitus valmis"
        counts={counts}
        missed={missed.current}
        onRestart={onRestart}
        onDone={() => onExit(null)}
      />
    );
  }

  const settle = async (result: Outcome) => {
    await onGrade(piece, result.correct);
    setOutcome(result);
    setCounts(current => ({
      correct: current.correct + (result.correct ? 1 : 0),
      incorrect: current.incorrect + (result.correct ? 0 : 1),
    }));
    if (!result.correct) {
      missed.current = [
        ...missed.current,
        {
          key: question.pieceId,
          prompt: question.prompt,
          answer: correctAnswer(question),
        },
      ];
    }
  };

  const run = async (work: () => Promise<Outcome>) => {
    if (busy || outcome) return;
    setBusy(true);
    setActionError(null);
    try {
      await settle(await work());
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const submitText = () =>
    run(async () => {
      if (question.type === 'number') {
        const value = parseNumberAnswer(draft);
        if (value === null) throw new Error('Kirjoita vastaukseksi luku.');
        return { correct: numbersMatch(value, question.answer), feedback: '' };
      }
      if (question.type !== 'short') return { correct: false, feedback: '' };
      return gradeShort({
        prompt: question.prompt,
        reference: question.reference,
        piece: piece.text,
        answer: draft.trim(),
        subject: piece.subject || 'Yleinen',
        level,
      });
    });

  const next = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      window.scrollTo({ top: 0 });
      return;
    }
    setIndex(index + 1);
    setDraft('');
    setPicked(null);
    setOutcome(null);
    setActionError(null);
  };

  const answered = counts.correct + counts.incorrect;
  const locked = outcome !== null;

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
          <Text color="fg.muted">Kysymys</Text>
          <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
            {index + 1}/{questions.length}
          </Text>
        </HStack>
        <ProgressBar value={answered} max={questions.length} />
      </Box>
      <Panel px={{ base: 5, md: 7 }} py={{ base: 6, md: 8 }} shadow="raised">
        <HStack gap={1.5} color="orange.fg" fontSize="sm" fontWeight="medium">
          <LuSparkles />
          <Text>{TYPE_LABELS[question.type]}</Text>
        </HStack>
        <Text
          fontSize={{ base: 'xl', md: '2xl' }}
          fontWeight="semibold"
          lineHeight="1.35"
          mt={3}
          overflowWrap="anywhere"
        >
          {question.prompt}
        </Text>
      </Panel>
      <AnswerArea
        question={question}
        draft={draft}
        picked={picked}
        locked={locked}
        busy={busy}
        onDraft={setDraft}
        onPick={(value, correct) => {
          setPicked(value);
          void run(async () => ({ correct, feedback: '' }));
        }}
        onSubmitText={() => void submitText()}
      />
      {actionError ? (
        <Text role="alert" color="red.fg" fontSize="sm">
          {actionError}
        </Text>
      ) : null}
      {outcome ? <OutcomePanel question={question} outcome={outcome} /> : null}
      {outcome ? (
        <Button
          ref={nextRef}
          colorPalette="orange"
          borderRadius="full"
          minH="56px"
          fontSize="md"
          onClick={next}
        >
          {index + 1 >= questions.length ? 'Katso tulokset' : 'Seuraava'}
        </Button>
      ) : null}
    </VStack>
  );
}

export type { PieceInfo };
