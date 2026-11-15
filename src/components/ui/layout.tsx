'use client';

import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Text,
  type BoxProps,
} from '@chakra-ui/react';
import { LuArrowLeft } from 'react-icons/lu';

export function PageHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Kokonaisuudet',
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <Box>
      {onBack ? (
        <Button
          variant="ghost"
          size="sm"
          borderRadius="full"
          ml={-3}
          mb={2}
          color="fg.muted"
          onClick={onBack}
        >
          <LuArrowLeft />
          {backLabel}
        </Button>
      ) : null}
      <Flex
        direction={{ base: 'column', sm: 'row' }}
        justify="space-between"
        align={{ base: 'stretch', sm: 'flex-end' }}
        gap={3}
      >
        <Box minW={0}>
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            lineHeight="1.15"
            letterSpacing="-0.03em"
            fontWeight="semibold"
            overflowWrap="anywhere"
          >
            {title}
          </Heading>
          {subtitle ? (
            <Text color="fg.muted" mt={1.5}>
              {subtitle}
            </Text>
          ) : null}
        </Box>
        {actions ? <Box flexShrink={0}>{actions}</Box> : null}
      </Flex>
    </Box>
  );
}

export function Panel(props: BoxProps) {
  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="2xl"
      shadow="card"
      {...props}
    />
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border"
      borderRadius="xl"
      px={4}
      py={3}
    >
      <Text fontSize="xs" color="fg.muted" fontWeight="medium">
        {label}
      </Text>
      <Text
        fontSize="2xl"
        fontWeight="semibold"
        letterSpacing="-0.02em"
        lineHeight="1.2"
        mt={0.5}
        fontVariantNumeric="tabular-nums"
      >
        {value}
      </Text>
      {hint ? (
        <Text fontSize="xs" color="fg.subtle" mt={0.5}>
          {hint}
        </Text>
      ) : null}
    </Box>
  );
}

/**
 * Action bar that sticks to the bottom of the screen on phones and sits
 * inline on larger screens.
 */
export function ActionBar({
  children,
  alwaysFixed = false,
}: {
  children: ReactNode;
  alwaysFixed?: boolean;
}) {
  const fixed = alwaysFixed ? 'fixed' : { base: 'fixed', sm: 'static' };
  const onPhone = <T, U>(phone: T, desktop: U) =>
    alwaysFixed ? phone : { base: phone, sm: desktop };
  return (
    <>
      {/* Spacer so the fixed bar never covers the last content row. */}
      <Box h={onPhone('7rem', 0)} aria-hidden />
      <Box
        position={fixed as 'fixed'}
        left={0}
        right={0}
        bottom={0}
        zIndex={20}
        px={onPhone(4, 0)}
        pt={onPhone(3, 0)}
        pb={onPhone('max(0.75rem, env(safe-area-inset-bottom))', 0)}
        bg={onPhone('rgba(250, 246, 238, 0.92)', 'transparent')}
        backdropFilter={onPhone('blur(12px)', 'none')}
        borderTopWidth={onPhone('1px', 0)}
        borderColor="border"
      >
        <Box maxW={onPhone('2xl', 'none')} mx={onPhone('auto', 0)}>
          {children}
        </Box>
      </Box>
    </>
  );
}

export function ProgressBar({
  value,
  max,
  tone = 'orange',
}: {
  value: number;
  max: number;
  tone?: 'orange' | 'green';
}) {
  const percent = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <Box
      h="6px"
      bg={tone === 'green' ? 'green.100' : 'orange.muted'}
      borderRadius="full"
      overflow="hidden"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <Box
        h="full"
        w={`${percent}%`}
        bg={tone === 'green' ? 'green.600' : 'orange.700'}
        borderRadius="full"
        transition="width 0.4s ease"
      />
    </Box>
  );
}
