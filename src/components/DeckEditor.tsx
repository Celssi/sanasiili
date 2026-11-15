'use client';

import { useId, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  HStack,
  Input,
  SimpleGrid,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { LuCheck, LuTrash2, LuTriangleAlert } from 'react-icons/lu';
import {
  reconcileCards,
  serializeCards,
  type ParseIssue,
} from '@/lib/deckText';
import { normalizeSubject } from '@/lib/subjects';
import { ActionBar, PageHeader, Panel } from '@/components/ui/layout';
import type { Deck } from '@/types';

function blockReason(
  nameMissing: boolean,
  cardCount: number,
  issueCount: number
): string | null {
  if (nameMissing) return 'Anna kokonaisuudelle nimi.';
  if (cardCount === 0) return 'Lisää vähintään yksi kortti.';
  if (issueCount > 0) return 'Korjaa virheelliset rivit.';
  return null;
}

function IssueList({ issues }: { issues: ParseIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <Box
      role="alert"
      bg="red.subtle"
      borderWidth="1px"
      borderColor="red.muted"
      borderRadius="xl"
      p={3}
      color="red.fg"
      fontSize="sm"
    >
      <HStack gap={2} fontWeight="semibold" mb={1.5}>
        <LuTriangleAlert />
        <Text>Korjaa ennen tallennusta</Text>
      </HStack>
      <Box as="ul" pl={6} listStyleType="disc">
        {issues.map(issue => (
          <li key={`${issue.line}-${issue.message}`}>{issue.message}</li>
        ))}
      </Box>
    </Box>
  );
}

export function SubjectField({
  id,
  value,
  subjects,
  onChange,
  required = false,
  placeholder = 'Esimerkiksi Englanti',
}: {
  id: string;
  value: string;
  subjects: string[];
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  const current = normalizeSubject(value);
  return (
    <Box>
      <chakra.label htmlFor={id} fontWeight="medium" mb={2} display="block">
        Oppiaine
        {required ? null : (
          <Text as="span" color="fg.subtle" fontWeight="normal">
            {' '}
            (valinnainen)
          </Text>
        )}
      </chakra.label>
      <Input
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        bg="bg"
        borderColor="border.emphasized"
        borderRadius="xl"
        size="lg"
        autoComplete="off"
      />
      {subjects.length > 0 ? (
        <HStack gap={1.5} mt={2} flexWrap="wrap">
          {subjects.map(item => {
            const active = item === current;
            return (
              <Button
                key={item}
                size="xs"
                borderRadius="full"
                variant={active ? 'solid' : 'outline'}
                colorPalette={active ? 'orange' : 'gray'}
                borderColor="border.emphasized"
                aria-pressed={active}
                onClick={() => onChange(active ? '' : item)}
              >
                {item}
              </Button>
            );
          })}
        </HStack>
      ) : null}
    </Box>
  );
}

export function DeckEditor({
  deck,
  onCancel,
  onSave,
  onDelete,
  ownerAllative,
  subjects,
  defaultSubject = '',
}: {
  deck: Deck | null;
  onCancel: () => void;
  onSave: (name: string, subject: string, text: string) => Promise<void>;
  /** Subjects already in use, offered as quick picks. */
  subjects: string[];
  defaultSubject?: string;
  onDelete?: () => Promise<void>;
  /** Set when a parent edits someone else's list, e.g. "Leeville". */
  ownerAllative?: string;
}) {
  const nameId = useId();
  const subjectId = useId();
  const cardsId = useId();
  const helpId = useId();
  const [name, setName] = useState(deck?.name ?? '');
  const [subject, setSubject] = useState(deck?.subject ?? defaultSubject);
  const [text, setText] = useState(deck ? serializeCards(deck.cards) : '');
  const [saving, setSaving] = useState(false);
  const parsed = useMemo(
    () => reconcileCards(deck?.cards ?? [], text, () => crypto.randomUUID()),
    [deck, text]
  );
  const nameMissing = name.trim().length === 0;
  const hasIssues = parsed.issues.length > 0;
  const blocked = nameMissing || hasIssues || parsed.cards.length === 0;
  const blockedReason = blockReason(
    nameMissing,
    parsed.cards.length,
    parsed.issues.length
  );

  const save = async () => {
    if (blocked) return;
    setSaving(true);
    try {
      await onSave(name.trim(), normalizeSubject(subject), text);
    } finally {
      setSaving(false);
    }
  };

  return (
    <VStack
      as="form"
      align="stretch"
      gap={5}
      onSubmit={event => {
        event.preventDefault();
        void save();
      }}
    >
      <PageHeader
        title={deck ? 'Muokkaa kokonaisuutta' : 'Uusi kokonaisuus'}
        subtitle={
          ownerAllative ? `Lista tallentuu ${ownerAllative}.` : undefined
        }
        onBack={onCancel}
      />
      <Panel p={{ base: 4, md: 6 }}>
        <VStack align="stretch" gap={5}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
            <Box>
              <chakra.label
                htmlFor={nameId}
                fontWeight="medium"
                mb={2}
                display="block"
              >
                Nimi
              </chakra.label>
              <Input
                id={nameId}
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Esimerkiksi Eläimet"
                bg="bg"
                borderColor="border.emphasized"
                borderRadius="xl"
                size="lg"
                autoComplete="off"
              />
            </Box>
            <SubjectField
              id={subjectId}
              value={subject}
              subjects={subjects}
              onChange={setSubject}
            />
          </SimpleGrid>
          <Box>
            <HStack justify="space-between" mb={2} gap={3}>
              <chakra.label htmlFor={cardsId} fontWeight="medium">
                Kortit
              </chakra.label>
              <Badge
                colorPalette={hasIssues ? 'red' : 'orange'}
                variant="subtle"
                borderRadius="full"
                px={2.5}
              >
                {parsed.cards.length}{' '}
                {parsed.cards.length === 1 ? 'kortti' : 'korttia'}
              </Badge>
            </HStack>
            <Textarea
              id={cardsId}
              aria-describedby={helpId}
              aria-invalid={hasIssues || undefined}
              value={text}
              onChange={event => setText(event.target.value)}
              rows={12}
              placeholder={'kissa;cat\nkoira;dog\nhevonen;horse'}
              bg="bg"
              borderColor="border.emphasized"
              borderRadius="xl"
              fontFamily="mono"
              fontSize="md"
              lineHeight="1.7"
              minH={{ base: '260px', md: '340px' }}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <Text id={helpId} color="fg.muted" fontSize="sm" mt={2}>
              Yksi kortti per rivi:{' '}
              <Text as="span" fontFamily="mono" color="fg">
                A-puoli;B-puoli
              </Text>
              . Muuttamattomat rivit säilyttävät tilastonsa.
            </Text>
          </Box>
          <IssueList issues={parsed.issues} />
        </VStack>
      </Panel>

      {onDelete && (
        <HStack
          order={{ base: 0, sm: 1 }}
          pt={{ base: 0, sm: 4 }}
          justify="space-between"
          gap={3}
          px={1}
          flexWrap="wrap"
        >
          <Text fontSize="sm" color="fg.muted">
            Poistettua listaa ei voi palauttaa.
          </Text>
          <Button
            variant="ghost"
            colorPalette="red"
            size="sm"
            borderRadius="full"
            onClick={() => void onDelete()}
          >
            <LuTrash2 />
            Poista kokonaisuus
          </Button>
        </HStack>
      )}

      <ActionBar>
        <VStack align="stretch" gap={1.5}>
          <HStack gap={2}>
            <Button
              type="submit"
              colorPalette="orange"
              borderRadius="full"
              minH="48px"
              flex={{ base: 1, sm: '0 0 auto' }}
              px={6}
              loading={saving}
              disabled={blocked}
            >
              <LuCheck />
              Tallenna
            </Button>
            <Button
              variant="outline"
              borderRadius="full"
              minH="48px"
              bg="bg.panel"
              borderColor="border.emphasized"
              onClick={onCancel}
            >
              Peruuta
            </Button>
          </HStack>
          {blockedReason ? (
            <Text fontSize="xs" color="fg.muted" px={1}>
              {blockedReason}
            </Text>
          ) : null}
        </VStack>
      </ActionBar>
    </VStack>
  );
}
