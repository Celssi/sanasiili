'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Container,
  Heading,
  Input,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react';
import { LuBaby, LuUserRound } from 'react-icons/lu';
import { registerAccount } from '@/lib/accounts';
import { checkParents, type AccountRole } from '@/lib/family';
import { Alert } from '@/components/ui/alert';

function RoleCard({
  active,
  title,
  hint,
  icon,
  onClick,
}: {
  active: boolean;
  title: string;
  hint: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      h="auto"
      py={4}
      px={4}
      borderRadius="2xl"
      whiteSpace="normal"
      flexDirection="column"
      alignItems="flex-start"
      textAlign="left"
      gap={1.5}
      bg={active ? 'orange.subtle' : 'bg.panel'}
      borderColor={active ? 'orange.solid' : 'border.emphasized'}
      borderWidth={active ? '2px' : '1px'}
      color="fg"
      aria-pressed={active}
      onClick={onClick}
    >
      <Box color="orange.fg" fontSize="xl">
        {icon}
      </Box>
      <Text fontWeight="semibold">{title}</Text>
      <Text fontSize="sm" color="fg.muted" fontWeight="normal">
        {hint}
      </Text>
    </Button>
  );
}

function Field({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <Box>
      <chakra.label htmlFor={id} fontWeight="medium" display="block" mb={1.5}>
        {label}
        {hint ? (
          <Text as="span" color="fg.subtle" fontWeight="normal">
            {' '}
            {hint}
          </Text>
        ) : null}
      </chakra.label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        bg="bg"
        borderColor="border.emphasized"
        borderRadius="xl"
        size="lg"
      />
    </Box>
  );
}

/** First visit: pick a role and, for a child, ask for the parents. */
export function Onboarding({
  email,
  suggestedName,
  onSignOut,
}: {
  email: string;
  suggestedName: string;
  onSignOut: () => void;
}) {
  const [role, setRole] = useState<AccountRole | null>(null);
  // Starts from the Google name until the user edits it.
  const [typedName, setName] = useState<string | null>(null);
  const name = typedName ?? suggestedName;
  const [parentOne, setParentOne] = useState('');
  const [parentTwo, setParentTwo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!role) return;
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) {
      setError('Kirjoita nimesi.');
      return;
    }
    let parents: string[] = [];
    if (role === 'child') {
      const checked = checkParents([parentOne, parentTwo], email);
      if ('error' in checked) {
        setError(checked.error);
        return;
      }
      parents = checked.parents;
    }
    setSaving(true);
    setError(null);
    try {
      await registerAccount({ email, role, name: cleanName, parents });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Rekisteröinti ei onnistunut.'
      );
      setSaving(false);
    }
  };

  return (
    <Box
      as="main"
      id="sisalto"
      minH="100dvh"
      bg="bg.canvas"
      py={{ base: 8, md: 14 }}
    >
      <Container maxW="lg" px={4}>
        <VStack
          as="form"
          align="stretch"
          gap={6}
          onSubmit={event => {
            event.preventDefault();
            void submit();
          }}
        >
          <Box>
            <Heading as="h1" size="2xl" mb={2}>
              Tervetuloa Sanasiiliin
            </Heading>
            <Text color="fg.muted">
              Kirjauduit osoitteella {email}. Kerro vielä, kuka olet.
            </Text>
          </Box>
          <SimpleGrid columns={2} gap={3}>
            <RoleCard
              active={role === 'parent'}
              title="Vanhempi"
              hint="Lisäät lapsellesi listoja ja aineistoja ja seuraat tuloksia."
              icon={<LuUserRound />}
              onClick={() => setRole('parent')}
            />
            <RoleCard
              active={role === 'child'}
              title="Lapsi"
              hint="Harjoittelet omia listojasi. Vanhempi hyväksyy sinut."
              icon={<LuBaby />}
              onClick={() => setRole('child')}
            />
          </SimpleGrid>
          {role ? (
            <Field
              id="account-name"
              label="Etunimi"
              value={name}
              onChange={setName}
              placeholder="Esimerkiksi Leevi"
            />
          ) : null}
          {role === 'child' ? (
            <VStack align="stretch" gap={4}>
              <Field
                id="parent-one"
                label="Vanhemman sähköposti"
                type="email"
                value={parentOne}
                onChange={setParentOne}
                placeholder="vanhempi@example.com"
              />
              <Field
                id="parent-two"
                label="Toisen vanhemman sähköposti"
                hint="(valinnainen)"
                type="email"
                value={parentTwo}
                onChange={setParentTwo}
              />
              <Text fontSize="sm" color="fg.muted">
                Vanhempi hyväksyy lisäyksen kirjauduttuaan Sanasiiliin samalla
                osoitteella. Voit harjoitella omia listojasi jo sitä ennen.
              </Text>
            </VStack>
          ) : null}
          {error ? (
            <Alert status="error" title={error} borderRadius="xl" />
          ) : null}
          <VStack align="stretch" gap={2}>
            <Button
              type="submit"
              colorPalette="orange"
              borderRadius="full"
              size="lg"
              minH="52px"
              disabled={!role}
              loading={saving}
            >
              Aloita
            </Button>
            <Button variant="ghost" borderRadius="full" onClick={onSignOut}>
              Kirjaudu ulos
            </Button>
          </VStack>
        </VStack>
      </Container>
    </Box>
  );
}
