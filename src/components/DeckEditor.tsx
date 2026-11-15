'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Heading,
  HStack,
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
    <VStack align="stretch" gap={4}>
      <Heading as="h1" size="xl">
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
        />
      </Box>
      <Box>
        <Text fontWeight="medium" mb={2} as="label" display="block">
          Kortit
        </Text>
        <Textarea
          value={text}
          onChange={event => setText(event.target.value)}
          rows={14}
          placeholder={'kissa;cat\nkoira;dog'}
          bg="bg.panel"
          borderRadius="xl"
          fontFamily="mono"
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
      <HStack gap={2} flexWrap="wrap">
        <Button
          colorPalette="orange"
          borderRadius="full"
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
        <Button variant="ghost" borderRadius="full" onClick={onCancel}>
          Peruuta
        </Button>
        {onDelete && (
          <Button
            variant="outline"
            colorPalette="red"
            borderRadius="full"
            ml="auto"
            onClick={() => void onDelete()}
          >
            Poista
          </Button>
        )}
      </HStack>
    </VStack>
  );
}
