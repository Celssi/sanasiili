'use client';

import { useState } from 'react';
import { Box, Container } from '@chakra-ui/react';
import { useAuth } from '@/context/AuthContext';
import { usePWA } from '@/hooks/usePWA';
import type { Account } from '@/lib/accounts';
import type { WeakItem } from '@/lib/report';
import { recordAnswer, recordSentence } from '@/lib/firestore';
import { useLearnerData } from '@/hooks/useLearnerData';
import type { ApplySettings } from '@/components/QuizSetup';
import type { DirectionMode, SessionLength, SetupMode } from '@/types';
import { StudyHeader } from '@/components/study/StudyHeader';
import { useCheers } from '@/components/study/FamilyBanner';
import { GameHub } from '@/components/study/GameHub';
import { overlayScreen } from '@/components/study/overlayScreen';
import { StudyHome } from '@/components/study/StudyHome';
import { useFamily } from '@/components/study/useFamily';
import { planDailyTask } from '@/components/study/planDailyTask';
import { settingsChanger } from '@/components/study/settingsChanger';
import type { Section, View } from '@/components/study/types';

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
          <StudyHome
            account={account}
            links={links}
            cheers={cheers}
            childOwners={children}
            email={email}
            owner={owner}
            managed={managed}
            decks={decks}
            materials={learner.materials}
            progress={progress}
            error={error}
            section={section}
            homeTick={homeTick}
            materialStart={materialStart}
            materialCount={materialCount}
            level={level}
            levelLocked={levelLocked}
            hub={hub}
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
            onFamily={() => setFamilyOpen(true)}
            onOwner={switchOwner}
            onSection={chooseSection}
            onLevel={changeLevel}
          />
        )}
      </Container>
    </Box>
  );
}
