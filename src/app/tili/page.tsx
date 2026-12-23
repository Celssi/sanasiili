import type { Metadata } from 'next';
import { AccountPage } from '@/components/AccountPage';

export const metadata: Metadata = {
  title: 'Tili - Sanasiili',
  description: 'Vie tiedot tai poista Sanasiili-tili',
};

export default function Page() {
  return <AccountPage />;
}
