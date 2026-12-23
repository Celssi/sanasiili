import type { ReactNode } from 'react';
import { FamilyPage } from '@/components/FamilyPage';
import { ChildReport } from '@/components/ChildReport';
import type { Account, Link } from '@/lib/accounts';
import type { NameForms } from '@/lib/family';
import type { LearnerData } from '@/hooks/useLearnerData';
import type { WeakItem } from '@/lib/report';

/** The weekly report or the family page, when one is open. */
export function overlayScreen(input: {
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
