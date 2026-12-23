'use client';

import { Box, Button, Flex, HStack, Image, Menu, Text } from '@chakra-ui/react';
import {
  LuCircleHelp,
  LuDownload,
  LuLogOut,
  LuUser,
  LuUsers,
} from 'react-icons/lu';
import Link from 'next/link';
import { ROLE_LABELS } from '@/lib/family';
import type { Account } from '@/lib/accounts';
import { ThemeChoice } from '@/components/study/ThemeChoice';

export function StudyHeader({
  account,
  isInstallable,
  onHome,
  onInstall,
  onFamily,
  onSignOut,
}: {
  account: Account;
  isInstallable: boolean;
  onHome: () => void;
  onInstall: () => void;
  onFamily: () => void;
  onSignOut: () => void;
}) {
  const email = account.email;
  const initial = (account.name.trim()[0] ?? email[0] ?? '?').toUpperCase();
  return (
    <Box
      as="header"
      position="sticky"
      top={0}
      zIndex={30}
      bg="bg.glass"
      backdropFilter="blur(12px)"
      borderBottomWidth="1px"
      borderColor="border"
      pt="env(safe-area-inset-top)"
    >
      <HStack
        maxW="4xl"
        mx="auto"
        px={4}
        h="60px"
        justify="space-between"
        gap={2}
      >
        <Button
          variant="ghost"
          px={2}
          ml={-2}
          gap={2.5}
          borderRadius="xl"
          onClick={onHome}
          aria-label="Sanasiili, etusivu"
        >
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            boxSize="32px"
            borderRadius="lg"
            flexShrink={0}
          />
          <Text fontWeight="semibold" fontSize="lg" letterSpacing="-0.02em">
            Sanasiili
          </Text>
        </Button>
        <HStack gap={2} flexShrink={0}>
          {isInstallable ? (
            <Button
              size="sm"
              variant="outline"
              borderRadius="full"
              borderColor="border.emphasized"
              onClick={onInstall}
            >
              <LuDownload />
              Asenna
            </Button>
          ) : null}
          <Menu.Root positioning={{ placement: 'bottom-end' }}>
            <Menu.Trigger asChild>
              <Button
                variant="ghost"
                borderRadius="full"
                boxSize="40px"
                minW="40px"
                p={0}
                aria-label="Käyttäjävalikko"
              >
                <Flex
                  boxSize="34px"
                  borderRadius="full"
                  bg="orange.muted"
                  color="orange.fg"
                  align="center"
                  justify="center"
                  fontWeight="semibold"
                  fontSize="sm"
                >
                  {initial}
                </Flex>
              </Button>
            </Menu.Trigger>
            <Menu.Positioner>
              <Menu.Content minW="220px" borderRadius="xl" p={1.5}>
                <Box px={2.5} py={2}>
                  <Text fontSize="xs" color="fg.muted">
                    Kirjautuneena
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" truncate>
                    {email}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    {account.name} · {ROLE_LABELS[account.role]}
                  </Text>
                </Box>
                <Menu.Item
                  value="family"
                  borderRadius="lg"
                  cursor="pointer"
                  onSelect={onFamily}
                >
                  <LuUsers />
                  {account.role === 'parent' ? 'Lapset' : 'Vanhemmat'}
                </Menu.Item>
                <Menu.Item
                  value="account"
                  borderRadius="lg"
                  cursor="pointer"
                  asChild
                >
                  <Link href="/tili">
                    <LuUser />
                    Tili
                  </Link>
                </Menu.Item>
                <Menu.Item
                  value="help"
                  borderRadius="lg"
                  cursor="pointer"
                  asChild
                >
                  <Link href="/ohje">
                    <LuCircleHelp />
                    Ohje
                  </Link>
                </Menu.Item>
                <Menu.Separator />
                <ThemeChoice />
                <Menu.Separator />
                <Menu.Item
                  value="sign-out"
                  borderRadius="lg"
                  cursor="pointer"
                  onSelect={onSignOut}
                >
                  <LuLogOut />
                  Kirjaudu ulos
                </Menu.Item>
              </Menu.Content>
            </Menu.Positioner>
          </Menu.Root>
        </HStack>
      </HStack>
    </Box>
  );
}
