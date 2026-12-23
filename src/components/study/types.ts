import type { ApplySettings } from '@/components/QuizSetup';
import type { NameForms } from '@/lib/family';
import type { Prompt } from '@/lib/scheduling';
import type { SentenceLanguage } from '@/lib/application';
import type {
  Deck,
  DirectionMode,
  ProgressMap,
  SessionLength,
  SetupMode,
  StudyMode,
} from '@/types';

export type View =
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

export type Section = 'decks' | 'materials';

export type ScreenProps = {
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

export type DailyTaskPlan =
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
