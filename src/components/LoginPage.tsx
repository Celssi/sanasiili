'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Image,
  Text,
  VStack,
} from '@chakra-ui/react';
import { FcGoogle } from 'react-icons/fc';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      toaster.success({
        title: 'Kirjauduttu',
        description: 'Tervetuloa Sanasiiliin.',
      });
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      const errorMessage =
        code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user'
          ? 'Kirjautumisikkuna estettiin tai suljettiin. Salli ponnahdusikkuna ja yritä uudelleen.'
          : code === 'auth/operation-not-allowed'
            ? 'Google-kirjautuminen ei ole käytössä.'
            : code === 'auth/unauthorized-domain'
              ? 'Tämä osoite ei ole sallittu kirjautumiseen.'
              : err instanceof Error
                ? err.message
                : 'Kirjautuminen epäonnistui. Yritä uudelleen.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      as="main"
      id="sisalto"
      minH="100dvh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
      py="max(1.5rem, env(safe-area-inset-top))"
      pb="max(1.5rem, env(safe-area-inset-bottom))"
      bg="bg.canvas"
      backgroundImage="radial-gradient(ellipse at top, var(--chakra-colors-bg-accent) 0%, var(--chakra-colors-bg-canvas) 58%)"
    >
      <Container maxW="sm">
        <VStack
          gap={6}
          bg="bg.panel"
          borderRadius="3xl"
          px={{ base: 6, md: 8 }}
          py={{ base: 10, md: 12 }}
          shadow="raised"
          borderWidth="1px"
          borderColor="border"
        >
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            boxSize="72px"
            borderRadius="2xl"
          />
          <Box textAlign="center">
            <Heading as="h1" size="2xl" mb={2}>
              Sanasiili
            </Heading>
            <Text color="fg.muted">Sanalistat, oppikirjat ja kertaus</Text>
          </Box>
          {error && <Alert status="error" title={error} borderRadius="xl" />}
          <Button
            w="full"
            size="lg"
            onClick={handleGoogleSignIn}
            loading={isLoading}
            loadingText="Kirjaudutaan..."
            variant="outline"
            borderRadius="full"
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>
          <Text fontSize="sm" color="fg.muted" textAlign="center">
            Ensimmäisellä kerralla valitset, oletko vanhempi vai lapsi.
          </Text>
          <Text fontSize="sm" color="fg.muted" textAlign="center">
            <Link href="/ohje">Ohje</Link>
            {' · '}
            <Link href="/tietosuoja">Tietosuoja</Link>
            {' · '}
            <Link href="/ehdot">Käyttöehdot</Link>
          </Text>
        </VStack>
      </Container>
    </Box>
  );
}
