import { toaster } from '@/components/ui/toaster-instance';
import { saveSettings } from '@/lib/firestore';
import type { LearnerData } from '@/hooks/useLearnerData';

/** Saves a level or weekly goal and shows it at once. */
export function settingsChanger(
  learner: LearnerData & {
    setSettings: (settings: LearnerData['settings']) => void;
  },
  email: string,
) {
  return (patch: { level?: number; weeklyGoal?: number }) => {
    learner.setSettings({ ...learner.settings, ...patch });
    saveSettings({ learner: learner.owner, email, ...patch }).catch(() =>
      toaster.error({ title: 'Asetuksen tallennus epäonnistui' }),
    );
  };
}
