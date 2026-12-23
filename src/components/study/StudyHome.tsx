'use client';

import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { MaterialScreens } from '@/components/MaterialScreens';
import { FamilyBanner } from '@/components/study/FamilyBanner';
import { SectionSwitch } from '@/components/study/SectionSwitch';
import { ProfileSwitch } from '@/components/study/ProfileSwitch';
import { DeckArea } from '@/components/study/DeckArea';
import type { ScreenProps, Section } from '@/components/study/types';
import type { Account, Link } from '@/lib/accounts';
import type { Cheer } from '@/lib/cheers';
import type { NameForms } from '@/lib/family';
import type { Deck, Material, ProgressMap } from '@/types';

export function StudyHome({
  account,
  links,
  cheers,
  childOwners,
  email,
  owner,
  managed,
  decks,
  materials,
  progress,
  error,
  section,
  homeTick,
  materialStart,
  materialCount,
  level,
  levelLocked,
  hub,
  screen,
  onFamily,
  onOwner,
  onSection,
  onLevel,
}: {
  account: Account;
  links: Link[];
  cheers: Cheer[];
  childOwners: { email: string; name: string }[];
  email: string;
  owner: string;
  managed: NameForms | null;
  decks: Deck[] | null;
  materials: Material[] | null;
  progress: ProgressMap;
  error: string | null;
  section: Section;
  homeTick: number;
  materialStart: { ids: string[]; kind: 'setup' | 'stats' } | undefined;
  materialCount: number | undefined;
  level: number;
  levelLocked: boolean;
  hub: ReactNode;
  screen: Omit<ScreenProps, 'decks'>;
  onFamily: () => void;
  onOwner: (owner: string) => void;
  onSection: (section: Section) => void;
  onLevel: (level: number) => void;
}) {
  const switcher = (
    <>
      {hub}
      <SectionSwitch section={section} onSection={onSection} />
    </>
  );

  return (
    <>
      <FamilyBanner
        account={account}
        links={links}
        cheers={cheers}
        onOpen={onFamily}
      />
      {childOwners.length > 0 ? (
        <ProfileSwitch
          email={email}
          owners={childOwners}
          owner={owner}
          onOwner={onOwner}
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
          onLevel={onLevel}
          switcher={switcher}
          materials={materials}
          startIds={materialStart?.ids}
          startKind={materialStart?.kind}
          startCount={materialCount}
          levelLocked={levelLocked}
        />
      ) : (
        <DeckArea decks={decks} switcher={switcher} screen={screen} />
      )}
    </>
  );
}
