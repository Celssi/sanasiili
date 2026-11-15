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

  const editing =
    view.kind === 'edit'
      ? (decks?.find(deck => deck.id === view.deckId) ?? null)
      : null;
  const statsDeck =
    view.kind === 'stats'
      ? decks?.find(deck => deck.id === view.deckId)
      : undefined;

  return (
    <Box as="main" id="sisalto" minH="100dvh" bg="bg.canvas">
      <Container maxW="3xl" py={6} px={4}>
        <HStack justify="space-between" mb={6} gap={3}>
          <HStack gap={3}>
            <Image
              src="/icons/icon-192x192.png"
              alt=""
              boxSize="40px"
              borderRadius="lg"
            />
            <Text fontWeight="semibold" fontSize="lg">
              Sanasiili
            </Text>
          </HStack>
          <HStack gap={2}>
            {isInstallable && (
              <Button
                size="sm"
                variant="outline"
                borderRadius="full"
                onClick={() => void installPWA()}
              >
                Asenna
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              borderRadius="full"
              onClick={() => void signOut()}
            >
              Kirjaudu ulos
            </Button>
          </HStack>
        </HStack>

        {error && (
          <Alert status="error" title={error} borderRadius="xl" mb={4} />
        )}

        {decks === null ? (
          <HStack justify="center" py={16}>
            <Spinner color="orange.solid" />
          </HStack>
        ) : view.kind === 'list' ? (
          <DeckList
            decks={decks}
            progress={progress}
            selectedIds={selectedIds}
            onToggle={id =>
              setSelectedIds(current =>
                current.includes(id)
                  ? current.filter(item => item !== id)
                  : [...current, id]
              )
            }
            onToggleAll={() =>
              setSelectedIds(current =>
                current.length === decks.length
                  ? []
                  : decks.map(deck => deck.id)
              )
            }
            onCreate={() => setView({ kind: 'edit', deckId: null })}
            onEdit={deckId => setView({ kind: 'edit', deckId })}
            onStats={deckId => setView({ kind: 'stats', deckId })}
            onQuiz={deckId => setView({ kind: 'setup', deckIds: [deckId] })}
            onQuizSelected={() =>
              setView({ kind: 'setup', deckIds: selectedIds })
            }
          />
        ) : view.kind === 'edit' ? (
          <DeckEditor
            key={view.deckId ?? 'new'}
            deck={editing}
            onCancel={() => setView({ kind: 'list' })}
            onSave={async (name, text) => {
              const { cards, issues } = reconcileCards(
                editing?.cards ?? [],
                text,
                () => crypto.randomUUID()
              );
              if (issues.length > 0 || cards.length === 0) return;
              try {
                await saveDeck({
                  id: editing?.id,
                  name,
                  cards,
                  email,
                });
                toaster.success({ title: 'Tallennettu' });
                setView({ kind: 'list' });
              } catch (err) {
                toaster.error({
                  title: 'Tallennus epäonnistui',
                  description: err instanceof Error ? err.message : undefined,
                });
              }
            }}
            onDelete={
              editing
                ? async () => {
                    if (
                      !window.confirm(
                        `Poistetaanko kokonaisuus ${editing.name}?`
                      )
                    ) {
                      return;
                    }
                    try {
                      await deleteDeck(editing.id);
                      setSelectedIds(current =>
                        current.filter(id => id !== editing.id)
                      );
                      toaster.success({ title: 'Poistettu' });
                      setView({ kind: 'list' });
                    } catch (err) {
                      toaster.error({
                        title: 'Poisto epäonnistui',
                        description:
                          err instanceof Error ? err.message : undefined,
                      });
                    }
                  }
                : undefined
            }
          />
        ) : view.kind === 'stats' && statsDeck ? (
          <DeckStats
            deck={statsDeck}
            progress={progress}
            onBack={() => setView({ kind: 'list' })}
          />
        ) : view.kind === 'setup' ? (
          <QuizSetup
            decks={decks}
            selectedIds={view.deckIds}
            direction={direction}
            mode={mode}
            onDirection={setDirection}
            onMode={setMode}
            onCancel={() => setView({ kind: 'list' })}
            onStart={() =>
              setView({
                kind: 'quiz',
                deckIds: view.deckIds,
                direction,
                mode,
              })
            }
          />
        ) : view.kind === 'quiz' ? (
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
              setView({ kind: 'list' });
            }}
            onGrade={async (prompt: Prompt, correct) => {
              await recordAnswer({
                email,
                cardId: prompt.cardId,
                deckId: prompt.deckId,
                direction: prompt.direction,
                correct,
              });
            }}
          />
        ) : (
          <Button onClick={() => setView({ kind: 'list' })}>Takaisin</Button>
        )}
      </Container>
    </Box>
  );
}
