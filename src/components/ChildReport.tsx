'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  SimpleGrid,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { LuHeart, LuSend } from 'react-icons/lu';
import {
  CHEER_PRESETS,
  changeLabel,
  MAX_CHEER_LENGTH,
  previousWeek,
  shortDate,
  weakItems,
  weekSummary,
  type WeakItem,
  type WeekSummary,
} from '@/lib/report';
import { dayKey } from '@/lib/gamification';
import { levelById } from '@/lib/levels';
import { sendCheer, subscribeCheers, type Cheer } from '@/lib/cheers';
import { useNow } from '@/hooks/useNow';
import { useGame } from '@/hooks/useGame';
import type { LearnerData } from '@/hooks/useLearnerData';
import { toaster } from '@/components/ui/toaster-instance';
import { PageHeader, Panel, StatTile } from '@/components/ui/layout';
import type { Account } from '@/lib/accounts';
import type { NameForms } from '@/lib/family';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text fontWeight="semibold" fontSize="lg" mb={3}>
      {children}
    </Text>
  );
}

function DayBars({ week }: { week: WeekSummary }) {
  const max = Math.max(10, ...week.perDay.map(day => day.answers));
  return (
    <HStack
      align="flex-end"
      gap={2}
      h="120px"
      aria-label="Vastaukset päivittäin"
    >
      {week.perDay.map(day => (
        <VStack key={day.label} flex="1" gap={1} justify="flex-end" h="full">
          <Text
            fontSize="xs"
            color="fg.muted"
            fontVariantNumeric="tabular-nums"
          >
            {day.future ? '' : day.answers}
          </Text>
          <Box
            w="full"
            maxW="36px"
            h={`${Math.max(4, (day.answers / max) * 80)}px`}
            borderRadius="md"
            bg={day.answers > 0 ? 'orange.solid' : 'bg.muted'}
            opacity={day.future ? 0.4 : 1}
          />
          <Text
            fontSize="xs"
            color={day.today ? 'fg' : 'fg.muted'}
            fontWeight={day.today ? 'semibold' : 'normal'}
          >
            {day.label}
          </Text>
        </VStack>
      ))}
    </HStack>
  );
}

function CheerComposer({
  account,
  child,
  allative,
}: {
  account: Account;
  child: { email: string; name: string };
  /** "Leeville" */
  allative: string;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const send = async (message: string) => {
    const clean = message.trim().slice(0, MAX_CHEER_LENGTH);
    if (!clean || sending) return;
    setSending(true);
    try {
      await sendCheer({
        from: account.email,
        fromName: account.name,
        to: child.email,
        text: clean,
      });
      setText('');
      toaster.success({ title: `Kannustus lähetetty ${allative}` });
    } catch (err) {
      toaster.error({
        title: 'Lähetys epäonnistui',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSending(false);
    }
  };
  return (
    <VStack align="stretch" gap={3}>
      <HStack gap={2} flexWrap="wrap">
        {CHEER_PRESETS.map(preset => (
          <Button
            key={preset}
            size="sm"
            variant="outline"
            borderRadius="full"
            bg="bg.panel"
            disabled={sending}
            onClick={() => void send(preset)}
          >
            {preset}
          </Button>
        ))}
      </HStack>
      <VStack
        as="form"
        align="stretch"
        gap={2}
        onSubmit={event => {
          event.preventDefault();
          void send(text);
        }}
      >
        <Textarea
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder="Tai kirjoita oma viesti"
          aria-label="Oma kannustusviesti"
          maxLength={MAX_CHEER_LENGTH}
          autoresize
          rows={2}
          bg="bg"
          borderRadius="xl"
        />
        <Button
          type="submit"
          colorPalette="orange"
          borderRadius="full"
          alignSelf="flex-start"
          loading={sending}
          disabled={!text.trim()}
        >
          <LuSend />
          Lähetä
        </Button>
      </VStack>
    </VStack>
  );
}

function SentCheers({ cheers }: { cheers: Cheer[] }) {
  if (cheers.length === 0) return null;
  return (
    <Panel overflow="hidden">
      {cheers.slice(0, 5).map((cheer, index) => (
        <HStack
          key={cheer.id}
          px={{ base: 4, md: 5 }}
          py={3}
          gap={3}
          justify="space-between"
          borderTopWidth={index === 0 ? 0 : '1px'}
          borderColor="border.muted"
        >
          <Box minW={0}>
            <Text overflowWrap="anywhere">{cheer.text}</Text>
            <Text fontSize="xs" color="fg.muted">
              {shortDate(new Date(cheer.sentAt))}
            </Text>
          </Box>
          <Badge
            colorPalette={cheer.read ? 'green' : 'gray'}
            variant="subtle"
            borderRadius="full"
            flexShrink={0}
          >
            {cheer.read ? 'Luettu' : 'Lukematta'}
          </Badge>
        </HStack>
      ))}
    </Panel>
  );
}

function WeakSection({
  items,
  onOpen,
}: {
  items: WeakItem[];
  /** Opens the deck or material a row belongs to. Missing when it is gone. */
  onOpen?: (item: WeakItem) => void;
}) {
  const weak = items;
  const rowProps = (item: WeakItem) => {
    const open = onOpen && (item.deckId || item.materialId) ? onOpen : null;
    return open
      ? {
          as: 'button' as const,
          type: 'button' as const,
          role: 'button' as const,
          w: 'full',
          textAlign: 'left' as const,
          bg: 'transparent',
          borderWidth: 0,
          cursor: 'pointer',
          _hover: { bg: 'bg.muted' },
          onClick: () => open(item),
        }
      : null;
  };
  return (
    <Box>
      <SectionTitle>Harjoittelua kaipaavat</SectionTitle>
      {weak.length === 0 ? (
        <Text color="fg.muted">
          Ei toistuvasti väärin menneitä asioita. Hienoa!
        </Text>
      ) : (
        <Panel overflow="hidden">
          {weak.map((item, index) => (
            <HStack
              key={item.id}
              {...rowProps(item)}
              px={{ base: 4, md: 5 }}
              py={3}
              gap={3}
              justify="space-between"
              align="flex-start"
              borderTopWidth={index === 0 ? 0 : '1px'}
              borderColor="border.muted"
            >
              <Box minW={0}>
                <Box as="span" display="block" overflowWrap="anywhere">
                  {item.text}
                </Box>
                <Box
                  as="span"
                  display="block"
                  fontSize="xs"
                  color="fg.muted"
                  fontWeight="normal"
                >
                  {item.source}
                </Box>
              </Box>
              <Box
                as="span"
                flexShrink={0}
                fontSize="sm"
                color="red.fg"
                fontVariantNumeric="tabular-nums"
              >
                {item.incorrect}/{item.answered} väärin
              </Box>
            </HStack>
          ))}
        </Panel>
      )}
      <Text fontSize="sm" color="fg.muted" mt={2}>
        Näitä voi harjoitella yhdessä vaikka iltapalalla.
      </Text>
    </Box>
  );
}

function LevelSection({
  level,
  next,
  shiny,
  dull,
}: {
  level: number;
  next: number | null;
  shiny: number;
  dull: number;
}) {
  const current = levelById(level);
  return (
    <Box>
      <SectionTitle>Merkit ja taso</SectionTitle>
      <VStack align="stretch" gap={2}>
        <Text>
          Taso: <b>{current.label}</b> ({current.school})
          {next ? `. Valmis tasolle ${levelById(next).label}.` : ''}
        </Text>
        <Text color="fg.muted">
          {shiny + dull === 0
            ? 'Ei vielä merkkejä. Merkin saa, kun koko lista on hallussa.'
            : `${shiny} kiiltävää merkkiä${dull > 0 ? `, ${dull} himmentynyttä odottaa kertausta` : ''}.`}
        </Text>
      </VStack>
    </Box>
  );
}

/** A parent's weekly report of one child, with a way to send cheers. */
export function ChildReport({
  account,
  child,
  forms,
  learner,
  onBack,
  onOpen,
}: {
  account: Account;
  child: { email: string; name: string };
  forms: NameForms;
  learner: LearnerData;
  onBack: () => void;
  /** Opens the deck or material of a weak row; missing when it is gone. */
  onOpen?: (item: WeakItem) => void;
}) {
  const now = useNow(60_000);
  const today = new Date(now);
  const todayKey = dayKey(today);
  const [sent, setSent] = useState<Cheer[]>([]);
  const game = useGame({
    data: learner,
    isOwn: false,
    levelLocked: false,
    onLevel: () => undefined,
  });

  useEffect(
    () =>
      subscribeCheers(
        account.email,
        'from',
        cheers => setSent(cheers.filter(cheer => cheer.to === child.email)),
        err => console.warn('Sent cheers unavailable', err)
      ),
    [account.email, child.email]
  );

  const week = weekSummary(learner.days, today, todayKey);
  const last = previousWeek(learner.days, today, todayKey);
  const percent =
    week.answers > 0 ? Math.round((week.correct / week.answers) * 100) : null;
  const weak = weakItems({
    decks: learner.decks ?? [],
    materials: learner.materials ?? [],
    progress: learner.progress,
    now,
    limit: 6,
  });
  const goal = learner.settings.weeklyGoal;
  const shiny = game?.badges.filter(badge => badge.state === 'shiny') ?? [];
  const dull = game?.badges.filter(badge => badge.state === 'dull') ?? [];

  return (
    <VStack align="stretch" gap={7}>
      <PageHeader
        title={`${forms.genitive} viikko`}
        subtitle={`Viikkoraportti ${shortDate(today, false)}`}
        onBack={onBack}
        backLabel="Takaisin"
      />

      <Box>
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={{ base: 2, md: 3 }}>
          <StatTile
            label="Harjoituspäiviä"
            value={`${week.activeDays}/${goal}`}
            hint={week.activeDays >= goal ? 'Tavoite saavutettu' : undefined}
          />
          <StatTile
            label="Vastauksia"
            value={week.answers}
            hint={changeLabel(week.answers, last.answers) ?? undefined}
          />
          <StatTile
            label="Oikein"
            value={percent === null ? '–' : `${percent} %`}
          />
          <StatTile
            label="Hallussa"
            value={game?.nest.bestKnown ?? 0}
            hint={
              game && game.tasks.some(task => task.id === 'review')
                ? 'Osa kaipaa kertausta'
                : undefined
            }
          />
        </SimpleGrid>
        <Panel p={{ base: 4, md: 5 }} mt={3}>
          <DayBars week={week} />
        </Panel>
      </Box>

      <WeakSection items={weak} onOpen={onOpen} />
      <LevelSection
        level={learner.settings.level}
        next={game?.suggestion?.next ?? null}
        shiny={shiny.length}
        dull={dull.length}
      />
      <Box>
        <HStack gap={2} mb={3}>
          <Flex color="orange.fg">
            <LuHeart />
          </Flex>
          <Text fontWeight="semibold" fontSize="lg">
            Lähetä kannustus
          </Text>
        </HStack>
        <CheerComposer
          account={account}
          child={child}
          allative={forms.allative}
        />
        {sent.length > 0 ? (
          <Box mt={5}>
            <Text fontSize="sm" color="fg.muted" mb={2}>
              Viimeksi lähetetyt
            </Text>
            <SentCheers cheers={sent} />
          </Box>
        ) : null}
      </Box>
    </VStack>
  );
}
