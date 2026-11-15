'use client';

import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react';
import { LuCheck } from 'react-icons/lu';
import { levelById, SENTENCE_LEVELS } from '@/lib/levels';

/** Sentence difficulty, from first grade up to upper secondary school. */
export function LevelPicker({
  level,
  onLevel,
  locked = false,
}: {
  level: number;
  onLevel: (level: number) => void;
  /** Shows only the current level when a parent decides it. */
  locked?: boolean;
}) {
  if (locked) {
    const current = levelById(level);
    return (
      <Box
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border"
        borderRadius="xl"
        px={4}
        py={3}
      >
        <HStack gap={2}>
          <Text fontWeight="semibold">{current.label}</Text>
          <Text fontSize="sm" color="fg.muted">
            {current.school}
          </Text>
        </HStack>
        <Text fontSize="sm" color="fg.muted">
          Vanhempasi valitsee tason. Kun vastaat hyvin, saat ehdotuksen
          seuraavasta tasosta.
        </Text>
      </Box>
    );
  }
  return (
    <VStack
      align="stretch"
      gap={1.5}
      role="radiogroup"
      aria-label="Lauseiden taso"
    >
      {SENTENCE_LEVELS.map(item => {
        const active = item.id === level;
        return (
          <Button
            key={item.id}
            role="radio"
            aria-checked={active}
            variant="outline"
            h="auto"
            minH="52px"
            py={2.5}
            px={4}
            borderRadius="xl"
            justifyContent="flex-start"
            textAlign="left"
            whiteSpace="normal"
            bg={active ? 'orange.subtle' : 'bg.panel'}
            borderColor={active ? 'orange.solid' : 'border.emphasized'}
            borderWidth={active ? '2px' : '1px'}
            color="fg"
            _hover={{ bg: active ? 'orange.subtle' : 'bg.subtle' }}
            onClick={() => onLevel(item.id)}
          >
            <HStack gap={3} w="full" align="center">
              <Box flex="1" minW={0}>
                <HStack gap={2} flexWrap="wrap" rowGap={0}>
                  <Text fontWeight="semibold">{item.label}</Text>
                  <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                    {item.school}
                  </Text>
                </HStack>
                <Text fontSize="sm" color="fg.muted" fontWeight="normal">
                  {item.hint}
                </Text>
              </Box>
              {active ? (
                <Box color="orange.fg" flexShrink={0}>
                  <LuCheck />
                </Box>
              ) : null}
            </HStack>
          </Button>
        );
      })}
    </VStack>
  );
}
