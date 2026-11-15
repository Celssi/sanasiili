'use client';

import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Container,
  HStack,
  Image,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { useAuth } from '@/context/AuthContext';
import { usePWA } from '@/hooks/usePWA';
import { reconcileCards } from '@/lib/deckText';
import {
  deleteDeck,
  recordAnswer,
  saveDeck,
  subscribeDecks,
  subscribeProgress,
} from '@/lib/firestore';
import type { Prompt } from '@/lib/scheduling';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';
import { DeckEditor } from '@/components/DeckEditor';
import { DeckList } from '@/components/DeckList';
import { DeckStats } from '@/components/DeckStats';
import { QuizSetup } from '@/components/QuizSetup';
import { QuizSession } from '@/components/QuizSession';
import type { Deck, DirectionMode, ProgressMap, StudyMode } from '@/types';

type View =
  | { kind: 'list' }
  | { kind: 'edit'; deckId: string | null }
  | { kind: 'stats'; deckId: string }
  | { kind: 'setup'; deckIds: string[] }
  | {
      kind: 'quiz';
      deckIds: string[];
      direction: DirectionMode;
      mode: StudyMode;
    };

function toggleSelected(current: string[], id: string): string[] {
  return current.includes(id)
    ? current.filter(item => item !== id)
    : [...current, id];
}

function toggleAll(current: string[], decks: Deck[]): string[] {
  return current.length === decks.length ? [] : decks.map(deck => deck.id);
}

async function persistDeck(input: {
  deck: Deck | null;
  name: string;
  text: string;
  email: string;
}): Promise<boolean> {
  const { cards, issues } = reconcileCards(
    input.deck?.cards ?? [],
    input.text,
    () => crypto.randomUUID()
  );
  if (issues.length > 0 || cards.length === 0) return false;
  try {
    await saveDeck({
      id: input.deck?.id,
      name: input.name,
      cards,
      email: input.email,
    });
    toaster.success({ title: 'Tallennettu' });
    return true;
  } catch (err) {
    toaster.error({
      title: 'Tallennus epäonnistui',
      description: err instanceof Error ? err.message : undefined,
    });
    return false;
  }
}

async function removeDeck(deck: Deck): Promise<boolean> {
  if (!window.confirm(`Poistetaanko kokonaisuus ${deck.name}?`)) return false;
  try {
    await deleteDeck(deck.id);
    toaster.success({ title: 'Poistettu' });
    return true;
  } catch (err) {
    toaster.error({
      title: 'Poisto epäonnistui',
      description: err instanceof Error ? err.message : undefined,
    });
    return false;
  }
}

function StudyHeader({
  isInstallable,
  onInstall,
  onSignOut,
}: {
  isInstallable: boolean;
  onInstall: () => void;
  onSignOut: () => void;
}) {
  return (
    <Box
      as="header"
      position="sticky"
      top={0}
      zIndex={20}
      mx={-4}
      px={4}
      pt="max(0.75rem, env(safe-area-inset-top))"
      pb={3}
      mb={5}
      bg="bg.canvas"
      borderBottomWidth="1px"
      borderColor="blackAlpha.100"
    >
      <HStack justify="space-between" gap={2}>
        <HStack gap={2.5} minW={0}>
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            boxSize="36px"
            borderRadius="xl"
            flexShrink={0}
          />
          <Text fontWeight="semibold" fontSize="lg" letterSpacing="-0.02em">
            Sanasiili
          </Text>
        </HStack>
        <HStack gap={1} flexShrink={0}>
          {isInstallable ? (
            <Button
              size="sm"
              variant="outline"
              borderRadius="full"
              minH="40px"
              onClick={onInstall}
            >
              Asenna
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            borderRadius="full"
            minH="40px"
            onClick={onSignOut}
          >
            <Text as="span" display={{ base: 'none', sm: 'inline' }}>
              Kirjaudu ulos
            </Text>
            <Text as="span" display={{ base: 'inline', sm: 'none' }}>
              Ulos
            </Text>
          </Button>
        </HStack>
      </HStack>
    </Box>
  );
}

function StudyScreens({
  decks,
  progress,
  selectedIds,
  view,
  direction,
  mode,
  email,
  onSelectedIds,
  onView,
  onDirection,
  onMode,
}: {
  decks: Deck[];
  progress: ProgressMap;
  selectedIds: string[];
  view: View;
  direction: DirectionMode;
  mode: StudyMode;
  email: string;
  onSelectedIds: (ids: string[]) => void;
  onView: (view: View) => void;
  onDirection: (direction: DirectionMode) => void;
  onMode: (mode: StudyMode) => void;
}) {
  if (view.kind === 'list') {
    return (
      <DeckList
        decks={decks}
        progress={progress}
        selectedIds={selectedIds}
        onToggle={id => onSelectedIds(toggleSelected(selectedIds, id))}
        onToggleAll={() => onSelectedIds(toggleAll(selectedIds, decks))}
        onCreate={() => onView({ kind: 'edit', deckId: null })}
        onEdit={deckId => onView({ kind: 'edit', deckId })}
        onStats={deckId => onView({ kind: 'stats', deckId })}
        onQuiz={deckId => onView({ kind: 'setup', deckIds: [deckId] })}
        onQuizSelected={() => onView({ kind: 'setup', deckIds: selectedIds })}
      />
    );
  }

  if (view.kind === 'edit') {
    const deck = decks.find(item => item.id === view.deckId) ?? null;
    return (
      <DeckEditor
        key={view.deckId ?? 'new'}
        deck={deck}
        onCancel={() => onView({ kind: 'list' })}
        onSave={async (name, text) => {
          const saved = await persistDeck({ deck, name, text, email });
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
      />
    );
  }

  if (view.kind === 'setup') {
    return (
      <QuizSetup
        decks={decks}
        selectedIds={view.deckIds}
        direction={direction}
        mode={mode}
        onDirection={onDirection}
        onMode={onMode}
        onCancel={() => onView({ kind: 'list' })}
        onStart={() =>
          onView({
            kind: 'quiz',
            deckIds: view.deckIds,
            direction,
            mode,
          })
        }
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
        progress={progress}
        onExit={summary => {
          if (summary.correct + summary.incorrect > 0) {
            toaster.success({
              title: 'Kysely päättyi',
              description: `Oikein ${summary.correct}, väärin ${summary.incorrect}.`,
            });
          }
          onView({ kind: 'list' });
        }}
        onGrade={(prompt: Prompt, correct) =>
          recordAnswer({
            email,
            cardId: prompt.cardId,
            deckId: prompt.deckId,
            direction: prompt.direction,
            correct,
          })
        }
      />
    );
  }

  return (
    <Button borderRadius="full" onClick={() => onView({ kind: 'list' })}>
      Takaisin
    </Button>
  );
}

export function StudyApp() {
  const { user, signOut } = useAuth();
  const { isInstallable, installPWA } = usePWA();
  const email = user?.email ?? '';
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [progress, setProgress] = useState<ProgressMap>({});
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [direction, setDirection] = useState<DirectionMode>('mixed');
  const [mode, setMode] = useState<StudyMode>('think');

  useEffect(() => {
    return subscribeDecks(setDecks, err =>
      setError(err.message || 'Listojen lataus epäonnistui.')
    );
  }, []);

  useEffect(() => {
    if (!email) return;
    return subscribeProgress(email, setProgress, err =>
      setError(err.message || 'Tilastojen lataus epäonnistui.')
    );
  }, [email]);

  return (
    <Box as="main" id="sisalto" minH="100dvh" bg="bg.canvas">
      <Container
        maxW="3xl"
        px={4}
        pb="max(1.5rem, env(safe-area-inset-bottom))"
      >
        <StudyHeader
          isInstallable={isInstallable}
          onInstall={() => void installPWA()}
          onSignOut={() => void signOut()}
        />
        {error ? (
          <Alert status="error" title={error} borderRadius="xl" mb={4} />
        ) : null}
        {decks === null ? (
          <HStack justify="center" py={16}>
            <Spinner color="orange.solid" />
          </HStack>
        ) : (
          <StudyScreens
            decks={decks}
            progress={progress}
            selectedIds={selectedIds}
            view={view}
            direction={direction}
            mode={mode}
            email={email}
            onSelectedIds={setSelectedIds}
            onView={setView}
            onDirection={setDirection}
            onMode={setMode}
          />
        )}
      </Container>
    </Box>
  );
}
