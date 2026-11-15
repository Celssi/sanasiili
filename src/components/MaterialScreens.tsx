'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Button, HStack, Spinner, VStack } from '@chakra-ui/react';
import {
  deleteMaterial,
  newPieceId,
  recordAnswer,
  saveMaterial,
  subscribeMaterials,
} from '@/lib/firestore';
import type { NameForms } from '@/lib/family';
import { subjectsOf } from '@/lib/subjects';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';
import { MaterialList } from '@/components/MaterialList';
import { MaterialEditor } from '@/components/MaterialEditor';
import { MaterialStats } from '@/components/MaterialStats';
import { MaterialSession, MaterialSetup } from '@/components/MaterialPractice';
import type { Material, ProgressMap } from '@/types';

type MaterialView =
  | { kind: 'list' }
  | { kind: 'edit'; id: string | null }
  | { kind: 'stats'; id: string }
  | { kind: 'setup'; ids: string[] }
  | { kind: 'practice'; ids: string[]; count: number; level: number };

/** Subjects offered even before any material uses them. */
const COMMON_SUBJECTS = ['Matematiikka', 'Ympäristöoppi'];

function pick(materials: Material[], ids: string[]) {
  const wanted = new Set(ids);
  return materials.filter(material => wanted.has(material.id));
}

function announceEnd(summary: { correct: number; incorrect: number } | null) {
  if (!summary || summary.correct + summary.incorrect === 0) return;
  toaster.success({
    title: 'Harjoitus päättyi',
    description: `Oikein ${summary.correct}, väärin ${summary.incorrect}.`,
  });
}

function EditMaterial({
  materials,
  id,
  level,
  owner,
  email,
  managed,
  onDone,
}: {
  materials: Material[];
  id: string | null;
  level: number;
  owner: string;
  email: string;
  managed: NameForms | null;
  onDone: () => void;
}) {
  const material = materials.find(item => item.id === id) ?? null;
  const subjects = [
    ...new Set([...subjectsOf(materials), ...COMMON_SUBJECTS]),
  ].sort((left, right) => left.localeCompare(right, 'fi'));
  const remove = () => {
    if (!material) return;
    if (!window.confirm(`Poistetaanko aineisto ${material.title}?`)) return;
    deleteMaterial(material.id).then(onDone, () =>
      toaster.error({ title: 'Poisto epäonnistui' })
    );
  };
  return (
    <MaterialEditor
      material={material}
      subjects={subjects}
      level={level}
      ownerAllative={managed?.allative}
      newPieceId={newPieceId}
      onCancel={onDone}
      onSave={async draft => {
        try {
          await saveMaterial({ id: material?.id, ...draft, owner, email });
          toaster.success({ title: 'Aineisto tallennettu' });
          onDone();
        } catch (err) {
          toaster.error({
            title: 'Tallennus epäonnistui',
            description: err instanceof Error ? err.message : undefined,
          });
        }
      }}
      onDelete={material ? remove : undefined}
    />
  );
}

/** Every material screen other than the list. */
function MaterialDetail({
  view,
  materials,
  email,
  owner,
  managed,
  progress,
  level,
  count,
  canAdd,
  canPractice,
  onCount,
  onLevel,
  onNavigate,
}: {
  view: Exclude<MaterialView, { kind: 'list' }>;
  materials: Material[];
  email: string;
  owner: string;
  managed: NameForms | null;
  progress: ProgressMap;
  level: number;
  count: number;
  canAdd: boolean;
  canPractice: boolean;
  onCount: (count: number) => void;
  onLevel: (level: number) => void;
  onNavigate: (view: MaterialView) => void;
}) {
  const navigate = onNavigate;
  const toList = () => onNavigate({ kind: 'list' });
  const setCount = onCount;
  if (view.kind === 'edit' && canAdd) {
    return (
      <EditMaterial
        key={view.id ?? 'new'}
        materials={materials}
        id={view.id}
        level={level}
        owner={owner}
        email={email}
        managed={managed}
        onDone={toList}
      />
    );
  }

  if (view.kind === 'stats') {
    const material = materials.find(item => item.id === view.id);
    if (material) {
      return (
        <MaterialStats
          material={material}
          progress={progress}
          ownerGenitive={managed?.genitive}
          onBack={toList}
          onPractice={
            canPractice
              ? () => navigate({ kind: 'setup', ids: [material.id] })
              : undefined
          }
        />
      );
    }
  }

  if (view.kind === 'setup' && canPractice) {
    return (
      <MaterialSetup
        materials={pick(materials, view.ids)}
        count={count}
        level={level}
        onCount={setCount}
        onLevel={onLevel}
        onCancel={toList}
        onStart={() =>
          navigate({ kind: 'practice', ids: view.ids, count, level })
        }
      />
    );
  }

  if (view.kind === 'practice' && canPractice) {
    return (
      <MaterialSession
        materials={pick(materials, view.ids)}
        progress={progress}
        count={view.count}
        level={view.level}
        onGrade={(piece, correct) =>
          recordAnswer({
            email,
            cardId: piece.id,
            deckId: piece.materialId,
            direction: 'ab',
            correct,
          })
        }
        onExit={summary => {
          announceEnd(summary);
          toList();
        }}
      />
    );
  }

  return (
    <Button borderRadius="full" onClick={toList}>
      Takaisin
    </Button>
  );
}

export function MaterialScreens({
  isParentAccount,
  email,
  owner,
  managed,
  progress,
  level,
  onLevel,
  switcher,
}: {
  email: string;
  owner: string;
  managed: NameForms | null;
  progress: ProgressMap;
  level: number;
  onLevel: (level: number) => void;
  /** Section switch shown on the list view. */
  switcher: ReactNode;
  isParentAccount: boolean;
}) {
  const [materials, setMaterials] = useState<Material[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<MaterialView>({ kind: 'list' });
  const [count, setCount] = useState(10);
  // Parents add materials for themselves and for children they manage.
  const canAdd = isParentAccount;
  const canPractice = managed === null;

  useEffect(
    () =>
      subscribeMaterials(owner, setMaterials, err =>
        setError(err.message || 'Aineistojen lataus epäonnistui.')
      ),
    [owner]
  );

  const navigate = (next: MaterialView) => {
    setView(next);
    window.scrollTo({ top: 0 });
  };
  const toList = () => navigate({ kind: 'list' });

  if (error) {
    return (
      <VStack align="stretch" gap={4}>
        {switcher}
        <Alert status="error" title={error} borderRadius="xl" />
      </VStack>
    );
  }
  if (materials === null) {
    return (
      <VStack align="stretch">
        {switcher}
        <HStack justify="center" py={16}>
          <Spinner color="orange.solid" />
        </HStack>
      </VStack>
    );
  }

  if (view.kind !== 'list') {
    return (
      <MaterialDetail
        view={view}
        materials={materials}
        email={email}
        owner={owner}
        managed={managed}
        progress={progress}
        level={level}
        count={count}
        canAdd={canAdd}
        canPractice={canPractice}
        onCount={setCount}
        onLevel={onLevel}
        onNavigate={navigate}
      />
    );
  }

  return (
    <VStack align="stretch" gap={0}>
      {switcher}
      <MaterialList
        materials={materials}
        progress={progress}
        owner={managed}
        canAdd={canAdd}
        canPractice={canPractice}
        onCreate={() => navigate({ kind: 'edit', id: null })}
        onEdit={id => navigate({ kind: 'edit', id })}
        onStats={id => navigate({ kind: 'stats', id })}
        onPractice={ids => navigate({ kind: 'setup', ids })}
      />
    </VStack>
  );
}
