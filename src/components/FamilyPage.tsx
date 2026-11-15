'use client';

import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  HStack,
  Input,
  Text,
  VStack,
} from '@chakra-ui/react';
import { LuCheck, LuUserPlus, LuX } from 'react-icons/lu';
import {
  approveLink,
  removeLink,
  updateParents,
  type Account,
  type Link,
} from '@/lib/accounts';
import { checkParents, MAX_PARENTS, ROLE_LABELS } from '@/lib/family';
import { toaster } from '@/components/ui/toaster-instance';
import { PageHeader, Panel } from '@/components/ui/layout';

function failed(title: string) {
  return (error: unknown) =>
    toaster.error({
      title,
      description: error instanceof Error ? error.message : undefined,
    });
}

function Row({
  first,
  children,
}: {
  first: boolean;
  children: React.ReactNode;
}) {
  return (
    <HStack
      px={{ base: 4, md: 5 }}
      py={3.5}
      gap={3}
      justify="space-between"
      flexWrap="wrap"
      borderTopWidth={first ? 0 : '1px'}
      borderColor="border.muted"
    >
      {children}
    </HStack>
  );
}

/** Pending requests from children, with approve and decline. */
export function ParentRequests({ links }: { links: Link[] }) {
  const pending = links.filter(link => link.status === 'pending');
  if (pending.length === 0) return null;
  return (
    <Panel overflow="hidden" mb={5} borderColor="orange.muted">
      <Text px={{ base: 4, md: 5 }} pt={3.5} fontWeight="semibold">
        Hyväksyntää odottaa
      </Text>
      {pending.map((link, index) => (
        <Row key={link.id} first={index === 0}>
          <Box minW={0}>
            <Text>
              <Text as="span" fontWeight="semibold">
                {link.childName || link.child}
              </Text>{' '}
              haluaa lisätä sinut vanhemmakseen.
            </Text>
            <Text fontSize="sm" color="fg.muted" overflowWrap="anywhere">
              {link.child}
            </Text>
          </Box>
          <HStack gap={2}>
            <Button
              size="sm"
              variant="ghost"
              borderRadius="full"
              onClick={() =>
                void removeLink(link.id).catch(failed('Hylkäys epäonnistui'))
              }
            >
              <LuX />
              Hylkää
            </Button>
            <Button
              size="sm"
              colorPalette="orange"
              borderRadius="full"
              onClick={() =>
                void approveLink(link.id).then(
                  () =>
                    toaster.success({
                      title: `${link.childName || link.child} lisätty`,
                    }),
                  failed('Hyväksyntä epäonnistui')
                )
              }
            >
              <LuCheck />
              Hyväksy
            </Button>
          </HStack>
        </Row>
      ))}
    </Panel>
  );
}

function ChildFamily({ account, links }: { account: Account; links: Link[] }) {
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const status = (parent: string) =>
    links.find(link => link.parent === parent)?.status ?? 'removed';

  const save = (next: string[]) => {
    setSaving(true);
    return updateParents(account, next)
      .catch(failed('Tallennus epäonnistui'))
      .finally(() => setSaving(false));
  };

  const add = () => {
    const checked = checkParents([...account.parents, draft], account.email);
    if ('error' in checked) {
      toaster.error({ title: checked.error });
      return;
    }
    void save(checked.parents).then(() => setDraft(''));
  };

  return (
    <VStack align="stretch" gap={4}>
      <Panel overflow="hidden">
        {account.parents.length === 0 ? (
          <Text px={5} py={4} color="fg.muted">
            Et ole vielä lisännyt vanhempia.
          </Text>
        ) : (
          account.parents.map((parent, index) => {
            const state = status(parent);
            return (
              <Row key={parent} first={index === 0}>
                <Box minW={0}>
                  <Text overflowWrap="anywhere">{parent}</Text>
                  <Badge
                    mt={1}
                    colorPalette={
                      state === 'approved'
                        ? 'green'
                        : state === 'pending'
                          ? 'orange'
                          : 'gray'
                    }
                    variant="subtle"
                    borderRadius="full"
                  >
                    {state === 'approved'
                      ? 'Hyväksytty'
                      : state === 'pending'
                        ? 'Odottaa hyväksyntää'
                        : 'Hylätty tai poistettu'}
                  </Badge>
                </Box>
                <Button
                  size="sm"
                  variant="ghost"
                  borderRadius="full"
                  disabled={saving}
                  onClick={() =>
                    void save(account.parents.filter(item => item !== parent))
                  }
                >
                  Poista
                </Button>
              </Row>
            );
          })
        )}
      </Panel>
      {account.parents.length < MAX_PARENTS ? (
        <HStack
          as="form"
          gap={2}
          onSubmit={event => {
            event.preventDefault();
            add();
          }}
        >
          <Input
            type="email"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            placeholder="Vanhemman sähköposti"
            aria-label="Vanhemman sähköposti"
            bg="bg"
            borderRadius="xl"
            autoComplete="off"
          />
          <Button
            type="submit"
            colorPalette="orange"
            borderRadius="full"
            loading={saving}
            disabled={!draft.trim()}
            flexShrink={0}
          >
            <LuUserPlus />
            Lisää
          </Button>
        </HStack>
      ) : (
        <Text fontSize="sm" color="fg.muted">
          Vanhempia voi olla enintään {MAX_PARENTS}.
        </Text>
      )}
    </VStack>
  );
}

function ParentFamily({ links }: { links: Link[] }) {
  const approved = links.filter(link => link.status === 'approved');
  return (
    <VStack align="stretch" gap={4}>
      <ParentRequests links={links} />
      <Panel overflow="hidden">
        {approved.length === 0 ? (
          <Text px={5} py={4} color="fg.muted">
            Lapsesi voi lisätä sinut vanhemmakseen rekisteröityessään lapsena.
            Hän tarvitsee siihen tämän tilin sähköpostiosoitteen.
          </Text>
        ) : (
          approved.map((link, index) => (
            <Row key={link.id} first={index === 0}>
              <Box minW={0}>
                <Text fontWeight="semibold">{link.childName}</Text>
                <Text fontSize="sm" color="fg.muted" overflowWrap="anywhere">
                  {link.child}
                </Text>
              </Box>
              <Button
                size="sm"
                variant="ghost"
                borderRadius="full"
                onClick={() => {
                  if (
                    !window.confirm(
                      `Poistetaanko ${link.childName} lapsistasi? Et näe sen jälkeen hänen listojaan.`
                    )
                  ) {
                    return;
                  }
                  void removeLink(link.id).catch(failed('Poisto epäonnistui'));
                }}
              >
                Poista
              </Button>
            </Row>
          ))
        )}
      </Panel>
    </VStack>
  );
}

export function FamilyPage({
  account,
  links,
  onBack,
}: {
  account: Account;
  /** Links where this account is the parent, or the child for children. */
  links: Link[];
  onBack: () => void;
}) {
  return (
    <VStack align="stretch" gap={5}>
      <PageHeader
        title={account.role === 'parent' ? 'Lapset' : 'Vanhemmat'}
        subtitle={`${account.name} · ${ROLE_LABELS[account.role]} · ${account.email}`}
        onBack={onBack}
        backLabel="Takaisin"
      />
      {account.role === 'parent' ? (
        <ParentFamily links={links} />
      ) : (
        <ChildFamily account={account} links={links} />
      )}
    </VStack>
  );
}
