'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react';
import Link from 'next/link';
import type { ReactNode } from 'react';

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Box minH="100dvh" bg="bg.canvas" px={4} py={8}>
      <Container maxW="2xl">
        <Button asChild variant="ghost" mb={6} borderRadius="full">
          <Link href="/">Takaisin Sanasiiliin</Link>
        </Button>
        <VStack align="stretch" gap={4}>
          <Heading as="h1" size="2xl">
            {title}
          </Heading>
          <Box
            color="fg"
            css={{
              '& h2': { fontWeight: 600, marginTop: '1.25rem' },
              '& p': { marginTop: '0.5rem' },
            }}
          >
            {children}
          </Box>
          <Text fontSize="sm" color="fg.muted" pt={4}>
            Tietosuoja-asiat: lauri.mukkala(at)outlook.com
          </Text>
        </VStack>
      </Container>
    </Box>
  );
}
