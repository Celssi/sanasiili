'use client';

import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { subscribeAccount, type Account } from '@/lib/accounts';
import { deleteAccountData, exportAccountData } from '@/lib/accountData';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';
import LoginPage from '@/components/LoginPage';

export function AccountPage() {
  const { user, loading, signOut } = useAuth();
  const email = user?.email?.toLowerCase() ?? '';
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!email) return;
    return subscribeAccount(email, setAccount, err =>
      setError(err.message || 'Tilin lataus epäonnistui.')
    );
  }, [email]);

  if (loading || (user && account === undefined)) {
    return (
      <Box minH="100dvh" bg="bg.canvas" px={4} py={12}>
        <Text>Ladataan tiliä...</Text>
      </Box>
    );
  }

  if (!user?.email) return <LoginPage />;
  if (!account) {
    return (
      <Box minH="100dvh" bg="bg.canvas" px={4} py={12}>
        <Text>Viimeistele ensin tili etusivulla.</Text>
        <Button asChild mt={4} borderRadius="full">
          <Link href="/">Takaisin</Link>
        </Button>
      </Box>
    );
  }

  const handleExport = async () => {
    setBusy('export');
    setError(null);
    try {
      const count = await exportAccountData(account);
      toaster.success({
        title: 'Tiedot viety',
        description:
          count === 0
            ? 'JSON-tiedosto ladattiin. Listoja ei vielä ollut.'
            : `${count} kokonaisuutta viety JSON-tiedostoon.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vienti epäonnistui.');
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy('delete');
    setError(null);
    try {
      await deleteAccountData(user, account);
      toaster.success({
        title: 'Tili poistettu',
        description: 'Omat listasi ja kirjautumisesi on poistettu.',
      });
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      setError(
        code === 'auth/requires-recent-login'
          ? 'Kirjaudu uudelleen ja yritä poistoa heti sen jälkeen.'
          : err instanceof Error
            ? err.message
            : 'Tilin poisto epäonnistui.'
      );
      setConfirmDelete(false);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Box minH="100dvh" bg="bg.canvas" px={4} py={8}>
      <Container maxW="lg">
        <Button asChild variant="ghost" mb={6} borderRadius="full">
          <Link href="/">Takaisin Sanasiiliin</Link>
        </Button>
        <VStack align="stretch" gap={6}>
          <Box>
            <Heading as="h1" size="2xl" mb={2}>
              Tili
            </Heading>
            <Text color="fg.muted">
              {account.name} · {account.email}
            </Text>
          </Box>
          {error ? (
            <Alert status="error" title={error} borderRadius="xl" />
          ) : null}
          <Box bg="bg.panel" borderRadius="2xl" p={5} borderWidth="1px">
            <Heading as="h2" size="md" mb={2}>
              Vie tiedot
            </Heading>
            <Text color="fg.muted" mb={4}>
              Lataa omat sanalistat, aineistot ja tulokset JSON-tiedostona.
            </Text>
            <Button
              colorPalette="orange"
              borderRadius="full"
              loading={busy === 'export'}
              onClick={() => void handleExport()}
            >
              Vie JSON
            </Button>
          </Box>
          <Box bg="bg.panel" borderRadius="2xl" p={5} borderWidth="1px">
            <Heading as="h2" size="md" mb={2}>
              Poista tili
            </Heading>
            <Text color="fg.muted" mb={4}>
              Poisto hävittää omat listasi, tuloksesi ja kirjautumisesi. Lapsen
              listat eivät katoa, jos vanhempi poistaa vain oman tilinsä.
            </Text>
            {confirmDelete ? (
              <Text mb={3} fontWeight="medium">
                Tätä ei voi perua. Vie tiedot ensin, jos tarvitset niitä.
              </Text>
            ) : null}
            <Button
              colorPalette="red"
              variant={confirmDelete ? 'solid' : 'outline'}
              borderRadius="full"
              loading={busy === 'delete'}
              onClick={() => void handleDelete()}
            >
              {confirmDelete ? 'Vahvista poisto' : 'Poista tili ja tiedot'}
            </Button>
          </Box>
          <Button
            variant="ghost"
            borderRadius="full"
            onClick={() => void signOut()}
          >
            Kirjaudu ulos
          </Button>
        </VStack>
      </Container>
    </Box>
  );
}
