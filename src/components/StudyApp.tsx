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
  LuUsers,
} from 'react-icons/lu';
import { useTheme } from 'next-themes';
import { useAuth } from '@/context/AuthContext';
import { usePWA } from '@/hooks/usePWA';
import { reconcileCards } from '@/lib/deckText';
import { subjectsOf } from '@/lib/subjects';
import { nameForms, ROLE_LABELS, type NameForms } from '@/lib/family';
import { subscribeLinks, type Account, type Link } from '@/lib/accounts';
import { FamilyPage, ParentRequests } from '@/components/FamilyPage';
import type { WeakItem } from '@/lib/report';
import {
  deleteDeck,
  recordAnswer,
  saveDeck,
  recordSentence,
  saveSettings,
} from '@/lib/firestore';
import type { Prompt } from '@/lib/scheduling';
import { dueCardIds, unseenCardIds } from '@/lib/scheduling';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';
import { DeckEditor } from '@/components/DeckEditor';
import { DeckList } from '@/components/DeckList';
import { DeckStats } from '@/components/DeckStats';
import { QuizSetup } from '@/components/QuizSetup';
import { QuizSession } from '@/components/QuizSession';
import { ApplySession } from '@/components/ApplySession';
import { MaterialScreens } from '@/components/MaterialScreens';
import { ProgressHub } from '@/components/ProgressHub';
import { ChildReport } from '@/components/ChildReport';
import { CheersBanner } from '@/components/CheersBanner';
import { subscribeCheers, type Cheer } from '@/lib/cheers';
import { useLearnerData, type LearnerData } from '@/hooks/useLearnerData';
import { useGame } from '@/hooks/useGame';
import { LevelPicker } from '@/components/LevelPicker';
import type { ApplySettings } from '@/components/QuizSetup';
import type { SentenceLanguage } from '@/lib/application';
import type {
  Deck,
  DirectionMode,
  Material,
  ProgressMap,
  SessionLength,
  SetupMode,
  StudyMode,
} from '@/types';

type View =
  | { kind: 'list' }
  | { kind: 'edit'; deckId: string | null }
  | { kind: 'stats'; deckId: string }
  | {
      kind: 'setup';
      deckIds: string[];
      /** Asks only these cards, for a round a daily task opened. */
      cardIds?: string[];
      /** Names those cards on the setup screen, e.g. "Kerrattavat sanat". */
      restrictedLabel?: string;
    }
  | {
      kind: 'quiz';
      deckIds: string[];
      direction: DirectionMode;
      mode: StudyMode;
      length: SessionLength;
      /**
       * Asks only these cards, for a round a daily task opened. Missing means
       * every card of the selected decks.
       */
      cardIds?: string[];
    }
  | {
      kind: 'apply';
      deckIds: string[];
      language: SentenceLanguage;
      count: number;
      level: number;
      /** Asks only these cards; missing means every card of the decks. */
      cardIds?: string[];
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
  account,
  isInstallable,
  onHome,
  onInstall,
  onFamily,
  onSignOut,
}: {
  account: Account;
  isInstallable: boolean;
  onHome: () => void;
  onInstall: () => void;
  onFamily: () => void;
  onSignOut: () => void;
}) {
  const email = account.email;
  const initial = (account.name.trim()[0] ?? email[0] ?? '?').toUpperCase();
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
                    {account.name} · {ROLE_LABELS[account.role]}
                  </Text>
                </Box>
                <Menu.Item
                  value="family"
                  borderRadius="lg"
                  cursor="pointer"
                  onSelect={onFamily}
                >
                  <LuUsers />
                  {account.role === 'parent' ? 'Lapset' : 'Vanhemmat'}
                </Menu.Item>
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

/** Children whose parent link this account has approved. */
function approvedChildren(account: Account, links: Link[]) {
  if (account.role !== 'parent') return [];
  return links
    .filter(link => link.status === 'approved')
    .map(link => ({ email: link.child, name: link.childName }));
}

function FamilyBanner({
  account,
  links,
  cheers,
  onOpen,
}: {
  account: Account;
  links: Link[];
  cheers: Cheer[];
  onOpen: () => void;
}) {
  return account.role === 'parent' ? (
    <ParentRequests links={links} />
  ) : (
    <>
      <CheersBanner cheers={cheers} />
      <ChildPendingNotice links={links} onOpen={onOpen} />
    </>
  );
}

/** Cheers sent to a child account; parents receive none. */
function useCheers(account: Account) {
  const [cheers, setCheers] = useState<Cheer[]>([]);
  useEffect(() => {
    if (account.role !== 'child') return;
    return subscribeCheers(account.email, 'to', setCheers, err =>
      console.warn('Cheers unavailable', err)
    );
  }, [account.email, account.role]);
  return cheers;
}

/** Reminds a child that a parent has not approved the request yet. */
function ChildPendingNotice({
  links,
  onOpen,
}: {
  links: Link[];
  onOpen: () => void;
}) {
  const pending = links.filter(link => link.status === 'pending');
  if (pending.length === 0) return null;
  return (
    <HStack
      bg="orange.subtle"
      borderRadius="xl"
      px={4}
      py={3}
      mb={5}
      gap={3}
      justify="space-between"
      flexWrap="wrap"
    >
      <Text fontSize="sm">
        Odottaa vanhemman hyväksyntää:{' '}
        {pending.map(link => link.parent).join(', ')}
      </Text>
      <Button size="xs" variant="ghost" borderRadius="full" onClick={onOpen}>
        Vanhemmat
      </Button>
    </HStack>
  );
}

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
  owners: { email: string; name: string }[];
  owner: string;
  onOwner: (owner: string) => void;
}) {
  const options = [email, ...owners.map(item => item.email)];
  const names = new Map(owners.map(item => [item.email, item.name]));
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
              : `${nameForms(names.get(item) ?? item).genitive} listat`}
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
  levelLocked: boolean;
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
  onSentence: (correct: boolean, level: number) => void;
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

function GameHub({
  learner,
  isOwn,
  levelLocked,
  learnerName,
  onPolish,
  onTask,
  onLevel,
  onGoal,
  onReport,
}: {
  learner: LearnerData;
  isOwn: boolean;
  levelLocked: boolean;
  learnerName: string | null;
  onPolish?: (kind: 'deck' | 'material', id: string) => void;
  /**
   * Opens the exercise a daily task asks for. Given only on the learner's own
   * lists, so a parent cannot open tasks for a child. The task's own count
   * comes along, so nothing is guessed a second time.
   */
  onTask?: (id: string, target: number) => void;
  onLevel: (level: number) => void;
  onGoal?: (goal: number) => void;
  onReport?: () => void;
}) {
  const game = useGame({
    data: learner,
    isOwn,
    levelLocked,
    onPolish,
    onTask,
    onLevel,
  });
  if (!game) return null;
  return (
    <ProgressHub
      {...game}
      learnerName={learnerName}
      onGoal={onGoal}
      onReport={onReport}
    />
  );
}

/** Word lists: a spinner while loading, then the deck screens. */
function DeckArea({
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

/**
 * Family links and whose lists are on screen. Falls back to the own lists
 * if a parent link is removed meanwhile.
 */
function useFamily(account: Account) {
  const email = account.email;
  // Parents see their links as parent; children see theirs as child.
  const [links, setLinks] = useState<Link[]>([]);
  const [chosenOwner, setOwner] = useState(email);
  useEffect(
    () =>
      subscribeLinks(email, account.role, setLinks, err =>
        console.warn('Family links unavailable', err)
      ),
    [email, account.role]
  );
  const children = approvedChildren(account, links);
  const child = children.find(item => item.email === chosenOwner) ?? null;
  const owner = child?.email ?? email;
  return {
    links,
    children,
    child,
    owner,
    managed: child ? nameForms(child.name) : null,
    isOwn: owner === email,
    // A child with an approved parent leaves level and goal to the parent.
    levelLocked:
      owner === email &&
      account.role === 'child' &&
      links.some(link => link.status === 'approved'),
    setOwner,
  };
}

/** Saves a level or weekly goal and shows it at once. */
function settingsChanger(
  learner: LearnerData & {
    setSettings: (settings: LearnerData['settings']) => void;
  },
  email: string
) {
  return (patch: { level?: number; weeklyGoal?: number }) => {
    learner.setSettings({ ...learner.settings, ...patch });
    saveSettings({ learner: learner.owner, email, ...patch }).catch(() =>
      toaster.error({ title: 'Asetuksen tallennus epäonnistui' })
    );
  };
}

/** The weekly report or the family page, when one is open. */
function overlayScreen(input: {
  account: Account;
  links: Link[];
  learner: LearnerData;
  report: { child: { email: string; name: string }; forms: NameForms } | null;
  familyOpen: boolean;
  onCloseReport: () => void;
  onCloseFamily: () => void;
  onOpenReport?: (item: WeakItem) => void;
}): ReactNode | null {
  if (input.report) {
    return (
      <ChildReport
        account={input.account}
        child={input.report.child}
        forms={input.report.forms}
        learner={input.learner}
        onBack={input.onCloseReport}
        onOpen={input.onOpenReport}
      />
    );
  }
  if (input.familyOpen) {
    return (
      <FamilyPage
        account={input.account}
        links={input.links}
        onBack={input.onCloseFamily}
      />
    );
  }
  return null;
}

type DailyTaskPlan =
  | { kind: 'skip' }
  | { kind: 'empty-quiz' }
  | {
      kind: 'setup';
      deckIds: string[];
      cardIds?: string[];
      restrictedLabel?: string;
    }
  | { kind: 'plain'; deckIds: string[] }
  | { kind: 'apply'; deckIds: string[]; count: number; level: number }
  | { kind: 'pieces'; materialIds: string[]; count: number };

/** Decides which round a daily task opens, without touching the screen. */
function planDailyTask(input: {
  id: string;
  target: number;
  decks: Deck[];
  materials: Material[];
  progress: ProgressMap;
  level: number;
  now: number;
}): DailyTaskPlan {
  const cardPool = input.decks.flatMap(deck =>
    deck.cards.map(card => ({ ...card, deckId: deck.id }))
  );
  const deckIds = [...new Set(cardPool.map(card => card.deckId))];
  const materialIds = input.materials
    .filter(item => item.pieces.length > 0)
    .map(item => item.id);

  if (input.id === 'review' || input.id === 'answers' || input.id === 'fresh') {
    if (deckIds.length === 0) return { kind: 'skip' };
    if (input.id === 'review') {
      const due = [...dueCardIds(cardPool, input.progress, input.now)];
      if (due.length === 0) return { kind: 'empty-quiz' };
      return {
        kind: 'setup',
        deckIds,
        cardIds: due,
        restrictedLabel: 'Kerrattavat sanat',
      };
    }
    if (input.id === 'fresh') {
      const unseen = [...unseenCardIds(cardPool, input.progress)];
      if (unseen.length === 0) return { kind: 'empty-quiz' };
      return {
        kind: 'setup',
        deckIds,
        cardIds: unseen,
        restrictedLabel: 'Uudet sanat',
      };
    }
    return { kind: 'plain', deckIds };
  }
  if (input.id === 'sentences') {
    if (deckIds.length === 0) return { kind: 'skip' };
    return {
      kind: 'apply',
      deckIds,
      count: input.target,
      level: input.level,
    };
  }
  if (input.id === 'pieces') {
    if (materialIds.length === 0) return { kind: 'skip' };
    return { kind: 'pieces', materialIds, count: input.target };
  }
  return { kind: 'skip' };
}

export function StudyApp({ account }: { account: Account }) {
  const { signOut } = useAuth();
  const { isInstallable, installPWA } = usePWA();
  const email = account.email;
  const [familyOpen, setFamilyOpen] = useState(false);
  const {
    links,
    children,
    child,
    owner,
    managed,
    isOwn,
    levelLocked,
    setOwner,
  } = useFamily(account);
  const learner = useLearnerData(owner);
  const { decks, materials, progress, error } = learner;
  const level = learner.settings.level;
  const [materialStart, setMaterialStart] = useState<
    { ids: string[]; kind: 'setup' | 'stats' } | undefined
  >();
  const [reportOpen, setReportOpen] = useState(false);
  const cheers = useCheers(account);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [section, setSection] = useState<Section>('decks');
  // Bumped by the logo button so the materials screens return to their list.
  const [homeTick, setHomeTick] = useState(0);
  const [direction, setDirection] = useState<DirectionMode>('mixed');
  const [mode, setMode] = useState<SetupMode>('think');
  const [apply, setApply] = useState<ApplySettings>({
    language: 'mixed',
    count: 10,
  });
  const [length, setLength] = useState<SessionLength>({ kind: 'free' });
  // Question count a material practice was opened for by a daily task.
  const [materialCount, setMaterialCount] = useState<number | undefined>();

  const navigate = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const changeSettings = settingsChanger(learner, email);
  const changeLevel = (next: number) => changeSettings({ level: next });

  const chooseSection = (next: Section) => {
    setMaterialStart(undefined);
    setMaterialCount(undefined);
    setSection(next);
  };

  const polish = (kind: 'deck' | 'material', id: string) => {
    if (kind === 'deck') {
      setSection('decks');
      navigate({ kind: 'setup', deckIds: [id] });
    } else {
      setMaterialStart({ ids: [id], kind: 'setup' });
      setMaterialCount(undefined);
      setSection('materials');
      setHomeTick(tick => tick + 1);
    }
  };

  /**
   * Opens the exercise a daily task asks for, with the count the task itself
   * gives and the cards the task is about: review asks the cards that are due
   * right now, new-words the ones never answered. Both pools are counted the
   * same way the task list counts them, so a listed task always opens a round
   * that can actually advance it. When the data is missing the task is not
   * listed at all, and a tap then simply leaves the list as it is.
   */
  const openTask = (id: string, target: number) => {
    if (managed || decks === null || materials === null) return;
    const plan = planDailyTask({
      id,
      target,
      decks,
      materials,
      progress,
      level,
      now: Date.now(),
    });
    if (plan.kind === 'skip') return;
    if (
      plan.kind === 'empty-quiz' ||
      plan.kind === 'setup' ||
      plan.kind === 'plain'
    ) {
      // A card quiz, so a leftover sentence mode cannot take over the round.
      setMode('think');
      setLength({ kind: 'count', count: target });
      setSection('decks');
      if (plan.kind === 'empty-quiz') return;
      navigate(
        plan.kind === 'plain'
          ? { kind: 'setup', deckIds: plan.deckIds }
          : {
              kind: 'setup',
              deckIds: plan.deckIds,
              cardIds: plan.cardIds,
              restrictedLabel: plan.restrictedLabel,
            }
      );
      return;
    }
    if (plan.kind === 'apply') {
      // Sentence rounds ask exactly the task's words, so they start at once.
      setSection('decks');
      navigate({
        kind: 'apply',
        deckIds: plan.deckIds,
        language: 'mixed',
        count: plan.count,
        level: plan.level,
      });
      return;
    }
    setMaterialStart({ ids: plan.materialIds, kind: 'setup' });
    setMaterialCount(plan.count);
    setSection('materials');
    setHomeTick(tick => tick + 1);
    window.scrollTo({ top: 0 });
  };

  /** Opens a deck or a material from the weekly report, without a quiz. */
  const openWeakItem = (item: WeakItem) => {
    if (item.deckId) {
      setSection('decks');
      setReportOpen(false);
      navigate({ kind: 'stats', deckId: item.deckId });
    } else if (item.materialId) {
      setMaterialStart({ ids: [item.materialId], kind: 'stats' });
      setSection('materials');
      setReportOpen(false);
      setHomeTick(tick => tick + 1);
    }
  };

  const hub = (
    <GameHub
      learner={learner}
      isOwn={isOwn}
      levelLocked={levelLocked}
      learnerName={managed?.name ?? null}
      onPolish={isOwn ? polish : undefined}
      onTask={
        isOwn
          ? (id, target) => {
              openTask(id, target);
              window.scrollTo({ top: 0 });
            }
          : undefined
      }
      onLevel={changeLevel}
      onGoal={
        levelLocked ? undefined : weeklyGoal => changeSettings({ weeklyGoal })
      }
      onReport={child ? () => setReportOpen(true) : undefined}
    />
  );

  const switchOwner = (next: string) => {
    if (next === owner) return;
    setOwner(next);
    setReportOpen(false);
    setSelectedIds([]);
    setSubjectFilter(null);
    navigate({ kind: 'list' });
  };

  return (
    <Box minH="100dvh" bg="bg.canvas">
      <StudyHeader
        account={account}
        isInstallable={isInstallable}
        onHome={() => {
          navigate({ kind: 'list' });
          setFamilyOpen(false);
          setReportOpen(false);
          setMaterialStart(undefined);
          setMaterialCount(undefined);
          setHomeTick(tick => tick + 1);
        }}
        onInstall={() => void installPWA()}
        onFamily={() => {
          setFamilyOpen(true);
          window.scrollTo({ top: 0 });
        }}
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
        {overlayScreen({
          account,
          links,
          learner,
          report:
            reportOpen && child && managed ? { child, forms: managed } : null,
          familyOpen,
          onCloseReport: () => setReportOpen(false),
          onCloseFamily: () => setFamilyOpen(false),
          onOpenReport: openWeakItem,
        }) ?? (
          <>
            <FamilyBanner
              account={account}
              links={links}
              cheers={cheers}
              onOpen={() => setFamilyOpen(true)}
            />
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
                isParentAccount={account.role === 'parent'}
                email={email}
                owner={owner}
                managed={managed}
                progress={progress}
                level={level}
                onLevel={changeLevel}
                switcher={
                  <>
                    {hub}
                    <SectionSwitch
                      section={section}
                      onSection={chooseSection}
                    />
                  </>
                }
                materials={learner.materials}
                startIds={materialStart?.ids}
                startKind={materialStart?.kind}
                startCount={materialCount}
                levelLocked={levelLocked}
              />
            ) : (
              <DeckArea
                decks={decks}
                switcher={
                  <>
                    {hub}
                    <SectionSwitch
                      section={section}
                      onSection={chooseSection}
                    />
                  </>
                }
                screen={{
                  progress,
                  selectedIds,
                  view,
                  direction,
                  mode,
                  length,
                  apply,
                  level,
                  levelLocked,
                  email,
                  owner,
                  managed,
                  subjectFilter,
                  onSubjectFilter: setSubjectFilter,
                  onSelectedIds: setSelectedIds,
                  onView: navigate,
                  onDirection: setDirection,
                  onMode: setMode,
                  onLength: setLength,
                  onApply: setApply,
                  onLevel: changeLevel,
                  onGrade: (prompt, correct) =>
                    recordAnswer({
                      email,
                      cardId: prompt.cardId,
                      deckId: prompt.deckId,
                      direction: prompt.direction,
                      correct,
                    }),
                  onSentence: (correct, sentenceLevel) =>
                    void recordSentence({
                      email,
                      correct,
                      level: sentenceLevel,
                    }).catch(err => console.warn('Activity not saved', err)),
                }}
              />
            )}
          </>
        )}
      </Container>
    </Box>
  );
}
