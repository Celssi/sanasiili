'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Heading,
  Input,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { reconcileCards, serializeCards } from '@/lib/deckText';
import type { Deck } from '@/types';

export function DeckEditor({
  deck,
  onCancel,
  onSave,
  onDelete,
}: {
  deck: Deck | null;
  onCancel: () => void;
  onSave: (name: string, text: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(deck?.name ?? '');
  const [text, setText] = useState(deck ? serializeCards(deck.cards) : '');
  const [saving, setSaving] = useState(false);
  const parsed = useMemo(
    () => reconcileCards(deck?.cards ?? [], text, () => crypto.randomUUID()),
    [deck, text]
  );
  const nameMissing = name.trim().length === 0;
  const blocked =
    nameMissing || parsed.issues.length > 0 || parsed.cards.length === 0;

  return (
    <VStack align="stretch" gap={4} pb={{ base: 28, sm: 0 }}>
      <Heading as="h1" size="2xl" letterSpacing="-0.03em">
        {deck ? 'Muokkaa kokonaisuutta' : 'Uusi kokonaisuus'}
      </Heading>
      <Box>
        <Text fontWeight="medium" mb={2} as="label" display="block">
          Nimi
        </Text>
        <Input
          value={name}
          onChange={event => setName(event.target.value)}
          placeholder="Esimerkiksi Englanti, eläimet"
          bg="bg.panel"
          borderRadius="xl"
          size="lg"
        />
      </Box>
      <Box>
        <Text fontWeight="medium" mb={2} as="label" display="block">
          Kortit
        </Text>
        <Textarea
          value={text}
          onChange={event => setText(event.target.value)}
          rows={12}
          placeholder={'kissa;cat\nkoira;dog'}
          bg="bg.panel"
          borderRadius="xl"
          fontFamily="mono"
          minH={{ base: '240px', md: '320px' }}
        />
        <Text color="gray.600" fontSize="sm" mt={2}>
          Yksi kortti per rivi. Puolipiste erottaa A-puolen ja B-puolen.
          Muuttumaton rivi säilyttää tilastot.
        </Text>
      </Box>
      {parsed.issues.length > 0 && (
        <Box
          as="ul"
          role="alert"
          bg="red.50"
          borderRadius="xl"
          p={3}
          color="red.800"
        >
          {parsed.issues.map(issue => (
            <li key={`${issue.line}-${issue.message}`}>{issue.message}</li>
          ))}
        </Box>
      )}
      <Text fontSize="sm" color="gray.600">
        {parsed.cards.length} korttia valmiina tallennukseen.
      </Text>
      <Box
        position={{ base: 'fixed', sm: 'static' }}
        left={0}
        right={0}
        bottom={0}
        zIndex={20}
        px={{ base: 4, sm: 0 }}
        pt={{ base: 3, sm: 0 }}
        pb={{ base: 'max(0.75rem, env(safe-area-inset-bottom))', sm: 0 }}
        bg={{ base: 'bg.canvas', sm: 'transparent' }}
        borderTopWidth={{ base: '1px', sm: 0 }}
        borderColor="blackAlpha.100"
      >
        <Box
          maxW={{ base: '3xl', sm: 'none' }}
          mx={{ base: 'auto', sm: 0 }}
          display="flex"
          flexDirection={{ base: 'column', sm: 'row' }}
          gap={2}
        >
          <Button
            colorPalette="orange"
            borderRadius="full"
            minH="48px"
            flex={{ sm: '0 0 auto' }}
            loading={saving}
            disabled={blocked}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(name.trim(), text);
              } finally {
                setSaving(false);
              }
            }}
          >
            Tallenna
          </Button>
          <Button
            variant="ghost"
            borderRadius="full"
            minH="48px"
            onClick={onCancel}
          >
            Peruuta
          </Button>
          {onDelete && (
            <Button
              variant="outline"
              colorPalette="red"
              borderRadius="full"
              minH="48px"
              ml={{ sm: 'auto' }}
              onClick={() => void onDelete()}
            >
              Poista
            </Button>
          )}
        </Box>
      </Box>
    </VStack>
  );
}
