'use client';

import { ProgressHub } from '@/components/ProgressHub';
import { useGame } from '@/hooks/useGame';
import type { LearnerData } from '@/hooks/useLearnerData';

export function GameHub({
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
