'use client';

import type { ReactNode } from 'react';
import { Box, Button, HStack, Spinner, Text, VStack } from '@chakra-ui/react';
import { subjectsOf } from '@/lib/subjects';
import { DeckEditor } from '@/components/DeckEditor';
import { DeckList } from '@/components/DeckList';
import { DeckStats } from '@/components/DeckStats';
import { QuizSetup } from '@/components/QuizSetup';
import { QuizSession } from '@/components/QuizSession';
import { ApplySession } from '@/components/ApplySession';
import { LevelPicker } from '@/components/LevelPicker';
import {
  announceEarlyEnd,
  persistDeck,
  removeDeck,
} from '@/components/study/persistDeck';
import type { ScreenProps } from '@/components/study/types';
import type { Deck } from '@/types';

function GuardianLevel({
  name,
  level,
  onLevel,
}: {
  name: string;
  level: number;
  onLevel: (level: number) => void;
}) {
  return (
    <Box>
      <Text fontWeight="semibold">Lauseharjoitusten taso</Text>
      <Text fontSize="sm" color="fg.muted" mb={3}>
        {name} näkee tämän tason, kun hän aloittaa lauseharjoituksen.
      </Text>
      <LevelPicker level={level} onLevel={onLevel} />
    </Box>
  );
}

function StudyScreens(props: ScreenProps) {
  const {
    decks,
    progress,
    selectedIds,
    view,
    level,
    email,
    owner,
    managed,
    subjectFilter,
    onSubjectFilter,
    onSelectedIds,
    onView,
    onLevel,
  } = props;
  if (view.kind === 'list') {
    const list = (
      <DeckList
        decks={decks}
        progress={progress}
        selectedIds={selectedIds}
        subjectFilter={subjectFilter}
        onSubjectFilter={onSubjectFilter}
        onSelectedIds={onSelectedIds}
        onCreate={() => onView({ kind: 'edit', deckId: null })}
        onEdit={deckId => onView({ kind: 'edit', deckId })}
        onStats={deckId => onView({ kind: 'stats', deckId })}
        onQuiz={deckIds => onView({ kind: 'setup', deckIds })}
        onQuizSelected={() => onView({ kind: 'setup', deckIds: selectedIds })}
        owner={managed}
      />
    );
    return managed ? (
      <VStack align="stretch" gap={8}>
        {list}
        <GuardianLevel name={managed.name} level={level} onLevel={onLevel} />
      </VStack>
    ) : (
      list
    );
  }

  if (view.kind === 'edit') {
    const deck = decks.find(item => item.id === view.deckId) ?? null;
    return (
      <DeckEditor
        key={view.deckId ?? 'new'}
        deck={deck}
        ownerAllative={managed?.allative}
        subjects={subjectsOf(decks)}
        defaultSubject={subjectFilter ?? ''}
        onCancel={() => onView({ kind: 'list' })}
        onSave={async (name, subject, text) => {
          const saved = await persistDeck({
            deck,
            name,
            subject,
            text,
            owner,
            email,
          });
          if (saved) onView({ kind: 'list' });
        }}
        onDelete={
          deck
            ? async () => {
                const removed = await removeDeck(deck);
                if (!removed) return;
                onSelectedIds(selectedIds.filter(id => id !== deck.id));
                onView({ kind: 'list' });
              }
            : undefined
        }
      />
    );
  }

  if (view.kind === 'stats') {
    const deck = decks.find(item => item.id === view.deckId);
    if (!deck) {
      return (
        <Button borderRadius="full" onClick={() => onView({ kind: 'list' })}>
          Takaisin
        </Button>
      );
    }
    return (
      <DeckStats
        deck={deck}
        progress={progress}
        onBack={() => onView({ kind: 'list' })}
        ownerGenitive={managed?.genitive}
        onQuiz={
          managed
            ? undefined
            : () => onView({ kind: 'setup', deckIds: [deck.id] })
        }
      />
    );
  }

  return <PracticeScreens {...props} />;
}

/** Quiz setup and the rounds themselves. */
function PracticeScreens({
  decks,
  progress,
  view,
  direction,
  mode,
  length,
  apply,
  level,
  levelLocked,
  managed,
  onView,
  onDirection,
  onMode,
  onLength,
  onApply,
  onLevel,
  onGrade,
  onSentence,
}: ScreenProps) {
  if (managed) {
    // Parents never answer quizzes on their child's behalf.
    return (
      <Button borderRadius="full" onClick={() => onView({ kind: 'list' })}>
        Takaisin
      </Button>
    );
  }

  if (view.kind === 'setup') {
    return (
      <QuizSetup
        decks={decks}
        selectedIds={view.deckIds}
        direction={direction}
        mode={mode}
        length={length}
        apply={apply}
        level={level}
        levelLocked={levelLocked}
        restrictedLabel={view.restrictedLabel}
        onDirection={onDirection}
        onMode={onMode}
        onLength={onLength}
        onApply={onApply}
        onLevel={onLevel}
        onCancel={() => onView({ kind: 'list' })}
        onStart={() =>
          onView(
            mode === 'apply'
              ? {
                  kind: 'apply',
                  deckIds: view.deckIds,
                  ...apply,
                  level,
                  cardIds: view.cardIds,
                }
              : {
                  kind: 'quiz',
                  deckIds: view.deckIds,
                  direction,
                  mode,
                  length,
                  cardIds: view.cardIds,
                }
          )
        }
      />
    );
  }

  if (view.kind === 'apply') {
    return (
      <ApplySession
        decks={decks}
        selectedIds={view.deckIds}
        language={view.language}
        count={view.count}
        level={view.level}
        onResult={correct => onSentence(correct, view.level)}
        onExit={summary => {
          announceEarlyEnd('Lauseet päättyivät', summary);
          onView({ kind: 'list' });
        }}
      />
    );
  }

  if (view.kind === 'quiz') {
    return (
      <QuizSession
        decks={decks}
        selectedIds={view.deckIds}
        direction={view.direction}
        mode={view.mode}
        length={view.length}
        progress={progress}
        cardIds={view.cardIds}
        onExit={summary => {
          announceEarlyEnd('Kysely päättyi', summary);
          onView({ kind: 'list' });
        }}
        onGrade={onGrade}
      />
    );
  }

  return (
    <Button borderRadius="full" onClick={() => onView({ kind: 'list' })}>
      Takaisin
    </Button>
  );
}

/** Word lists: a spinner while loading, then the deck screens. */
export function DeckArea({
  decks,
  switcher,
  screen,
}: {
  decks: Deck[] | null;
  switcher: ReactNode;
  screen: Omit<ScreenProps, 'decks'>;
}) {
  if (decks === null) {
    return (
      <HStack justify="center" py={16}>
        <Spinner color="orange.solid" />
      </HStack>
    );
  }
  return (
    <>
      {screen.view.kind === 'list' ? switcher : null}
      <StudyScreens decks={decks} {...screen} />
    </>
  );
}
