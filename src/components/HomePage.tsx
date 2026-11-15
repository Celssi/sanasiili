'use client';

import { useEffect, useState } from 'react';
import { Center, Spinner } from '@chakra-ui/react';
import type { User } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import { subscribeAccount, type Account } from '@/lib/accounts';
import { firstName } from '@/lib/family';
import LoginPage from '@/components/LoginPage';
import { Onboarding } from '@/components/Onboarding';
import { StudyApp } from '@/components/StudyApp';
import { Alert } from '@/components/ui/alert';

function Loading() {
  return (
    <Center minH="100dvh" bg="bg.canvas">
      <Spinner color="orange.solid" />
    </Center>
  );
}

/** Shows onboarding until the signed-in user has an account. */
function AccountGate({ user }: { user: User }) {
  const { signOut } = useAuth();
  const email = user.email?.toLowerCase() ?? '';
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeAccount(email, setAccount, err =>
        setError(err.message || 'Tilin lataus epäonnistui.')
      ),
    [email]
  );

  if (error) {
    return (
      <Center minH="100dvh" bg="bg.canvas" px={4}>
        <Alert status="error" title={error} borderRadius="xl" maxW="md" />
      </Center>
    );
  }
  if (account === undefined) return <Loading />;
  if (account === null) {
    return (
      <Onboarding
        email={email}
        suggestedName={firstName(user.displayName, email)}
        onSignOut={() => void signOut()}
      />
    );
  }
  return <StudyApp account={account} />;
}

export default function HomePage() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user?.email) return <LoginPage />;
  return <AccountGate user={user} />;
}
