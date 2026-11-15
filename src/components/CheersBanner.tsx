'use client';

import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react';
import { LuHeart } from 'react-icons/lu';
import { markCheerRead, type Cheer } from '@/lib/cheers';

/** New messages from parents, shown at the top of a child's home screen. */
export function CheersBanner({ cheers }: { cheers: Cheer[] }) {
  const unread = cheers.filter(cheer => !cheer.read);
  if (unread.length === 0) return null;
  return (
    <VStack align="stretch" gap={2} mb={5}>
      {unread.slice(0, 3).map(cheer => (
        <HStack
          key={cheer.id}
          bg="orange.subtle"
          borderWidth="1px"
          borderColor="orange.muted"
          borderRadius="2xl"
          px={4}
          py={3}
          gap={3}
          justify="space-between"
          role="status"
        >
          <HStack gap={3} align="flex-start" minW={0}>
            <Box color="orange.fg" fontSize="xl" mt={0.5} flexShrink={0}>
              <LuHeart />
            </Box>
            <Box minW={0}>
              <Text fontSize="sm" color="fg.muted">
                {cheer.fromName || 'Vanhempi'} lähetti kannustuksen
              </Text>
              <Text fontWeight="semibold" overflowWrap="anywhere">
                {cheer.text}
              </Text>
            </Box>
          </HStack>
          <Button
            size="sm"
            colorPalette="orange"
            borderRadius="full"
            flexShrink={0}
            onClick={() =>
              void markCheerRead(cheer.id).catch(err =>
                console.warn('Cheer not marked read', err)
              )
            }
          >
            Kiitos!
          </Button>
        </HStack>
      ))}
    </VStack>
  );
}
