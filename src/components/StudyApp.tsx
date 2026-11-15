'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Image,
  Menu,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  LuBookOpen,
  LuDownload,
  LuLanguages,
  LuLogOut,
  LuMonitor,
  LuMoon,
  LuSun,
} from 'react-icons/lu';
import { useTheme } from 'next-themes';
import { useAuth } from '@/context/AuthContext';
import { usePWA } from '@/hooks/usePWA';
import { reconcileCards } from '@/lib/deckText';
import { subjectsOf } from '@/lib/subjects';
import {
  childrenOf,
  nameForms,
  roleOf,
  ROLE_LABELS,
  type NameForms,
} from '@/lib/family';
import {
  deleteDeck,
  recordAnswer,
  saveDeck,
  saveSentenceLevel,
  subscribeDecks,
  subscribeProgress,
  subscribeSentenceLevel,
} from '@/lib/firestore';
import type { Prompt } from '@/lib/scheduling';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';
import { DeckEditor } from '@/components/DeckEditor';
import { DeckList } from '@/components/DeckList';
import { DeckStats } from '@/components/DeckStats';
import { QuizSetup } from '@/components/QuizSetup';
import { QuizSession } from '@/components/QuizSession';
import { ApplySession } from '@/components/ApplySession';
import { MaterialScreens } from '@/components/MaterialScreens';
import { LevelPicker } from '@/components/LevelPicker';
import { DEFAULT_LEVEL } from '@/lib/levels';
import type { ApplySettings } from '@/components/QuizSetup';
import type { SentenceLanguage } from '@/lib/application';
import type {
  Deck,
  DirectionMode,
  ProgressMap,
  SessionLength,
  SetupMode,
  StudyMode,
} from '@/types';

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
      length: SessionLength;
    }
  | {
      kind: 'apply';
      deckIds: string[];
      language: SentenceLanguage;
      count: number;
      level: number;
    };

async function persistDeck(input: {
  deck: Deck | null;
  name: string;
  subject: string;
  text: string;
  owner: string;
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
      subject: input.subject,
      cards,
      owner: input.owner,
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

const THEME_OPTIONS = [
  { value: 'light', label: 'Vaalea', icon: <LuSun /> },
  { value: 'dark', label: 'Tumma', icon: <LuMoon /> },
  { value: 'system', label: 'Laitteen mukaan', icon: <LuMonitor /> },
] as const;

function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  return (
    <Menu.ItemGroup>
      <Menu.ItemGroupLabel fontSize="xs" color="fg.muted" fontWeight="normal">
        Teema
      </Menu.ItemGroupLabel>
      <Menu.RadioItemGroup
        value={theme ?? 'system'}
        onValueChange={details => setTheme(details.value)}
      >
        {THEME_OPTIONS.map(option => (
          <Menu.RadioItem
            key={option.value}
            value={option.value}
            borderRadius="lg"
            cursor="pointer"
          >
            {option.icon}
            <Box flex="1">{option.label}</Box>
            <Menu.ItemIndicator />
          </Menu.RadioItem>
        ))}
      </Menu.RadioItemGroup>
    </Menu.ItemGroup>
  );
}

function StudyHeader({
  email,
  isInstallable,
  onHome,
  onInstall,
  onSignOut,
}: {
  email: string;
  isInstallable: boolean;
  onHome: () => void;
  onInstall: () => void;
  onSignOut: () => void;
}) {
  const initial = (email.trim()[0] ?? '?').toUpperCase();
  return (
    <Box
      as="header"
      position="sticky"
      top={0}
      zIndex={30}
      bg="bg.glass"
      backdropFilter="blur(12px)"
      borderBottomWidth="1px"
      borderColor="border"
      pt="env(safe-area-inset-top)"
    >
      <HStack
        maxW="4xl"
        mx="auto"
        px={4}
        h="60px"
        justify="space-between"
        gap={2}
      >
        <Button
          variant="ghost"
          px={2}
          ml={-2}
          gap={2.5}
          borderRadius="xl"
          onClick={onHome}
          aria-label="Sanasiili, etusivu"
        >
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            boxSize="32px"
            borderRadius="lg"
            flexShrink={0}
          />
          <Text fontWeight="semibold" fontSize="lg" letterSpacing="-0.02em">
            Sanasiili
          </Text>
        </Button>
        <HStack gap={2} flexShrink={0}>
          {isInstallable ? (
            <Button
              size="sm"
              variant="outline"
              borderRadius="full"
              borderColor="border.emphasized"
              onClick={onInstall}
            >
              <LuDownload />
              Asenna
            </Button>
          ) : null}
          <Menu.Root positioning={{ placement: 'bottom-end' }}>
            <Menu.Trigger asChild>
              <Button
                variant="ghost"
                borderRadius="full"
                boxSize="40px"
                minW="40px"
                p={0}
                aria-label="Käyttäjävalikko"
              >
                <Flex
                  boxSize="34px"
                  borderRadius="full"
                  bg="orange.muted"
                  color="orange.fg"
                  align="center"
                  justify="center"
                  fontWeight="semibold"
                  fontSize="sm"
                >
                  {initial}
                </Flex>
              </Button>
            </Menu.Trigger>
            <Menu.Positioner>
              <Menu.Content minW="220px" borderRadius="xl" p={1.5}>
                <Box px={2.5} py={2}>
                  <Text fontSize="xs" color="fg.muted">
                    Kirjautuneena
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" truncate>
                    {email}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Rooli: {ROLE_LABELS[roleOf(email)]}
                  </Text>
                </Box>
                <Menu.Separator />
                <ThemeChoice />
                <Menu.Separator />
                <Menu.Item
                  value="sign-out"
                  borderRadius="lg"
                  cursor="pointer"
                  onSelect={onSignOut}
                >
                  <LuLogOut />
                  Kirjaudu ulos
                </Menu.Item>
              </Menu.Content>
            </Menu.Positioner>
          </Menu.Root>
        </HStack>
      </HStack>
    </Box>
  );
}

type Section = 'decks' | 'materials';

function SectionSwitch({
  section,
  onSection,
}: {
  section: Section;
  onSection: (section: Section) => void;
}) {
  const options: { id: Section; label: string; icon: ReactNode }[] = [
    { id: 'decks', label: 'Sanalistat', icon: <LuLanguages /> },
    { id: 'materials', label: 'Aineistot', icon: <LuBookOpen /> },
  ];
  return (
    <HStack
      role="group"
      aria-label="Osio"
      gap={0}
      mb={{ base: 5, md: 6 }}
      borderBottomWidth="1px"
      borderColor="border"
    >
      {options.map(option => {
        const active = option.id === section;
        return (
          <Button
            key={option.id}
            variant="ghost"
            borderRadius="0"
            px={4}
            minH="44px"
            mb="-1px"
            borderBottomWidth="2px"
            borderColor={active ? 'orange.solid' : 'transparent'}
            color={active ? 'fg' : 'fg.muted'}
            fontWeight={active ? 'semibold' : 'medium'}
            aria-pressed={active}
            onClick={() => onSection(option.id)}
          >
            {option.icon}
            {option.label}
          </Button>
        );
      })}
    </HStack>
  );
}

function ProfileSwitch({
  email,
  owners,
  owner,
  onOwner,
}: {
  email: string;
  owners: string[];
  owner: string;
  onOwner: (owner: string) => void;
}) {
  const options = [email, ...owners];
  return (
    <HStack
      role="group"
      aria-label="Kenen listat"
      gap={1}
      p={1}
      mb={{ base: 5, md: 6 }}
      bg="bg.subtle"
      borderRadius="full"
      w={{ base: 'full', sm: 'fit-content' }}
    >
      {options.map(item => {
        const active = item === owner;
        return (
          <Button
            key={item}
            size="sm"
            flex={{ base: 1, sm: 'none' }}
            px={4}
            borderRadius="full"
            variant={active ? 'solid' : 'ghost'}
            bg={active ? 'bg.panel' : 'transparent'}
            color={active ? 'fg' : 'fg.muted'}
            shadow={active ? 'card' : 'none'}
            _hover={{ bg: active ? 'bg.panel' : 'bg.muted' }}
            aria-pressed={active}
            onClick={() => onOwner(item)}
          >
            {item === email
              ? 'Omat listat'
              : `${nameForms(item).genitive} listat`}
          </Button>
        );
      })}
    </HStack>
  );
}

/** Toast with the score when a round is stopped before its end. */
function announceEarlyEnd(
  title: string,
  summary: { correct: number; incorrect: number } | null
) {
  if (!summary || summary.correct + summary.incorrect === 0) return;
  toaster.success({
    title,
    description: `Oikein ${summary.correct}, väärin ${summary.incorrect}.`,
  });
}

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

type ScreenProps = {
  decks: Deck[];
  progress: ProgressMap;
  selectedIds: string[];
  view: View;
  direction: DirectionMode;
  mode: SetupMode;
  length: SessionLength;
  apply: ApplySettings;
  level: number;
  email: string;
  owner: string;
  /** Name of the child whose lists a parent is managing. */
  managed: NameForms | null;
  subjectFilter: string | null;
  onSubjectFilter: (subject: string | null) => void;
  onSelectedIds: (ids: string[]) => void;
  onView: (view: View) => void;
  onDirection: (direction: DirectionMode) => void;
  onMode: (mode: SetupMode) => void;
  onLength: (length: SessionLength) => void;
  onApply: (apply: ApplySettings) => void;
  onLevel: (level: number) => void;
  onGrade: (prompt: Prompt, correct: boolean) => Promise<void>;
};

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
  selectedIds,
  view,
  direction,
  mode,
  length,
  apply,
  level,
  managed,
  onView,
  onDirection,
  onMode,
  onLength,
  onApply,
  onLevel,
  onGrade,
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
        onDirection={onDirection}
        onMode={onMode}
        onLength={onLength}
        onApply={onApply}
        onLevel={onLevel}
        onCancel={() => onView({ kind: 'list' })}
        onStart={() =>
          onView(
            mode === 'apply'
              ? { kind: 'apply', deckIds: view.deckIds, ...apply, level }
              : {
                  kind: 'quiz',
                  deckIds: view.deckIds,
                  direction,
                  mode,
                  length,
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

export function StudyApp() {
  const { user, signOut } = useAuth();
  const { isInstallable, installPWA } = usePWA();
  const email = user?.email ?? '';
  const children = childrenOf(email);
  const [owner, setOwner] = useState(email);
  const managed = owner === email ? null : nameForms(owner);
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [progress, setProgress] = useState<ProgressMap>({});
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [section, setSection] = useState<Section>('decks');
  // Bumped by the logo button so the materials screens return to their list.
  const [homeTick, setHomeTick] = useState(0);
  const [direction, setDirection] = useState<DirectionMode>('mixed');
  const [mode, setMode] = useState<SetupMode>('think');
  const [level, setLevel] = useState(DEFAULT_LEVEL);
  const [apply, setApply] = useState<ApplySettings>({
    language: 'mixed',
    count: 10,
  });
  const [length, setLength] = useState<SessionLength>({ kind: 'free' });

  const navigate = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const changeLevel = (next: number) => {
    setLevel(next);
    saveSentenceLevel({ learner: owner, level: next, email }).catch(() =>
      toaster.error({ title: 'Tason tallennus epäonnistui' })
    );
  };

  const switchOwner = (next: string) => {
    if (next === owner) return;
    setOwner(next);
    setDecks(null);
    setProgress({});
    setError(null);
    setSelectedIds([]);
    setSubjectFilter(null);
    navigate({ kind: 'list' });
  };

  useEffect(() => {
    if (!owner) return;
    return subscribeDecks(owner, setDecks, err =>
      setError(err.message || 'Listojen lataus epäonnistui.')
    );
  }, [owner]);

  useEffect(() => {
    if (!owner) return;
    // A missing level is not worth an error banner; the default works.
    return subscribeSentenceLevel(owner, setLevel, err =>
      console.warn('Sentence level unavailable', err)
    );
  }, [owner]);

  useEffect(() => {
    if (!owner) return;
    return subscribeProgress(owner, setProgress, err =>
      setError(err.message || 'Tilastojen lataus epäonnistui.')
    );
  }, [owner]);

  return (
    <Box minH="100dvh" bg="bg.canvas">
      <StudyHeader
        email={email}
        isInstallable={isInstallable}
        onHome={() => {
          navigate({ kind: 'list' });
          setHomeTick(tick => tick + 1);
        }}
        onInstall={() => void installPWA()}
        onSignOut={() => void signOut()}
      />
      <Container
        as="main"
        id="sisalto"
        maxW="4xl"
        px={4}
        pt={{ base: 5, md: 8 }}
        pb="max(2rem, env(safe-area-inset-bottom))"
      >
        {children.length > 0 ? (
          <ProfileSwitch
            email={email}
            owners={children}
            owner={owner}
            onOwner={switchOwner}
          />
        ) : null}
        {error ? (
          <Alert status="error" title={error} borderRadius="xl" mb={4} />
        ) : null}
        {section === 'materials' ? (
          <MaterialScreens
            key={`${owner}-${homeTick}`}
            email={email}
            owner={owner}
            managed={managed}
            progress={progress}
            level={level}
            onLevel={changeLevel}
            switcher={
              <SectionSwitch section={section} onSection={setSection} />
            }
          />
        ) : decks === null ? (
          <HStack justify="center" py={16}>
            <Spinner color="orange.solid" />
          </HStack>
        ) : (
          <>
            {view.kind === 'list' ? (
              <SectionSwitch section={section} onSection={setSection} />
            ) : null}
            <StudyScreens
              decks={decks}
              progress={progress}
              selectedIds={selectedIds}
              view={view}
              direction={direction}
              mode={mode}
              length={length}
              apply={apply}
              level={level}
              email={email}
              owner={owner}
              managed={managed}
              subjectFilter={subjectFilter}
              onSubjectFilter={setSubjectFilter}
              onSelectedIds={setSelectedIds}
              onView={navigate}
              onDirection={setDirection}
              onMode={setMode}
              onLength={setLength}
              onApply={setApply}
              onLevel={changeLevel}
              onGrade={(prompt, correct) =>
                recordAnswer({
                  email,
                  cardId: prompt.cardId,
                  deckId: prompt.deckId,
                  direction: prompt.direction,
                  correct,
                })
              }
            />
          </>
        )}
      </Container>
    </Box>
  );
}
