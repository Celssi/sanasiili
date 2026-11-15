'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  HStack,
  IconButton,
  Image,
  Input,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import {
  LuCamera,
  LuPlus,
  LuSave,
  LuSparkles,
  LuTrash2,
  LuX,
} from 'react-icons/lu';
import { KIND_LABELS, MAX_IMAGES } from '@/lib/materials';
import { analyzePages, photoToPageImage } from '@/lib/materialsClient';
import { normalizeSubject } from '@/lib/subjects';
import { ActionBar, PageHeader, Panel } from '@/components/ui/layout';
import { SubjectField } from '@/components/DeckEditor';
import type { Material, Piece, PieceKind } from '@/types';

export type MaterialDraft = {
  subject: string;
  title: string;
  summary: string;
  pieces: Piece[];
};

type Photo = { id: string; file: File };

function PhotoThumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <Box position="relative" borderRadius="lg" overflow="hidden" bg="bg.muted">
      {url ? (
        <Image src={url} alt={file.name} h="120px" w="full" objectFit="cover" />
      ) : (
        <Box h="120px" />
      )}
      <IconButton
        aria-label="Poista kuva"
        size="xs"
        borderRadius="full"
        position="absolute"
        top={1.5}
        right={1.5}
        colorPalette="gray"
        onClick={onRemove}
      >
        <LuX />
      </IconButton>
    </Box>
  );
}

function PhotoPicker({
  photos,
  busy,
  hasPieces,
  onPhotos,
  onAnalyze,
}: {
  photos: Photo[];
  busy: boolean;
  hasPieces: boolean;
  onPhotos: (photos: Photo[]) => void;
  onAnalyze: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Panel p={{ base: 4, md: 5 }}>
      <Text fontWeight="semibold">
        {hasPieces ? 'Lisää sivuja' : 'Oppikirjan sivut'}
      </Text>
      <Text fontSize="sm" color="fg.muted" mb={3}>
        Ota kuva jokaisesta sivusta, enintään {MAX_IMAGES}. Kuvia ei tallenneta,
        vain niistä luettu teksti.
      </Text>
      <chakra.input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        display="none"
        onChange={event => {
          const added = [...(event.target.files ?? [])].map(file => ({
            id: crypto.randomUUID(),
            file,
          }));
          onPhotos([...photos, ...added].slice(0, MAX_IMAGES));
          event.target.value = '';
        }}
      />
      {photos.length > 0 ? (
        <SimpleGrid columns={{ base: 3, sm: 4, md: 5 }} gap={2} mb={3}>
          {photos.map(photo => (
            <PhotoThumb
              key={photo.id}
              file={photo.file}
              onRemove={() =>
                onPhotos(photos.filter(item => item.id !== photo.id))
              }
            />
          ))}
        </SimpleGrid>
      ) : null}
      <HStack gap={2} flexWrap="wrap">
        <Button
          variant="outline"
          borderRadius="full"
          bg="bg.panel"
          disabled={busy || photos.length >= MAX_IMAGES}
          onClick={() => input.current?.click()}
        >
          <LuCamera />
          {photos.length > 0 ? 'Lisää kuvia' : 'Valitse kuvat'}
        </Button>
        {photos.length > 0 ? (
          <Button
            colorPalette="orange"
            borderRadius="full"
            loading={busy}
            loadingText="Claude lukee sivuja"
            onClick={onAnalyze}
          >
            <LuSparkles />
            Tee tietopalat
          </Button>
        ) : null}
      </HStack>
      {busy ? (
        <HStack gap={2} mt={3} color="fg.muted" fontSize="sm">
          <Spinner size="sm" />
          <Text>Tämä voi kestää minuutin tai kaksi.</Text>
        </HStack>
      ) : null}
    </Panel>
  );
}

const KIND_OPTIONS = Object.entries(KIND_LABELS) as [PieceKind, string][];

function PieceRow({
  piece,
  index,
  onChange,
  onRemove,
}: {
  piece: Piece;
  index: number;
  onChange: (piece: Piece) => void;
  onRemove: () => void;
}) {
  return (
    <Box
      px={{ base: 4, md: 5 }}
      py={3.5}
      borderTopWidth={index === 0 ? 0 : '1px'}
      borderColor="border.muted"
    >
      <HStack gap={2} mb={2}>
        <NativeSelect.Root size="sm" width="auto">
          <NativeSelect.Field
            aria-label="Palan tyyppi"
            value={piece.kind}
            borderRadius="lg"
            bg="bg"
            onChange={event =>
              onChange({ ...piece, kind: event.target.value as PieceKind })
            }
          >
            {KIND_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Box flex="1" />
        <IconButton
          aria-label="Poista tietopala"
          size="sm"
          variant="ghost"
          borderRadius="full"
          color="fg.muted"
          onClick={onRemove}
        >
          <LuTrash2 />
        </IconButton>
      </HStack>
      <Textarea
        value={piece.text}
        onChange={event => onChange({ ...piece, text: event.target.value })}
        aria-label="Tietopala"
        autoresize
        rows={1}
        bg="bg"
        borderRadius="lg"
      />
      {piece.kind === 'skill' ? (
        <Input
          mt={2}
          value={piece.example}
          onChange={event =>
            onChange({ ...piece, example: event.target.value })
          }
          placeholder="Esimerkkitehtävä ja vastaus, esim. 7 · 10 = 70"
          aria-label="Esimerkkitehtävä"
          bg="bg"
          borderRadius="lg"
        />
      ) : null}
    </Box>
  );
}

function validationIssue(draft: MaterialDraft): string | null {
  if (!normalizeSubject(draft.subject)) return 'Valitse oppiaine.';
  if (!draft.title.trim()) return 'Anna aineistolle nimi.';
  if (!draft.pieces.some(piece => piece.text.trim())) {
    return 'Lisää kuvat ja tee tietopalat, tai kirjoita ne itse.';
  }
  return null;
}

export function MaterialEditor({
  material,
  subjects,
  level,
  ownerAllative,
  newPieceId,
  onCancel,
  onSave,
  onDelete,
}: {
  material: Material | null;
  subjects: string[];
  level: number;
  ownerAllative?: string;
  newPieceId: () => string;
  onCancel: () => void;
  onSave: (draft: MaterialDraft) => Promise<void>;
  onDelete?: () => void;
}) {
  const [draft, setDraft] = useState<MaterialDraft>(() => ({
    subject: material?.subject ?? '',
    title: material?.title ?? '',
    summary: material?.summary ?? '',
    pieces: material?.pieces ?? [],
  }));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const issue = validationIssue(draft);

  const analyze = async () => {
    const subject = normalizeSubject(draft.subject);
    const title = draft.title.trim();
    if (!subject || !title) {
      setError(
        'Anna ensin oppiaine ja nimi, niin Claude osaa lukea sivut oikein.'
      );
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const images = await Promise.all(
        photos.map(photo => photoToPageImage(photo.file))
      );
      const result = await analyzePages({ images, subject, title, level });
      setDraft(current => ({
        ...current,
        summary: current.summary.trim()
          ? `${current.summary.trim()}\n${result.summary}`
          : result.summary,
        pieces: [
          ...current.pieces,
          ...result.pieces.map(piece => ({ ...piece, id: newPieceId() })),
        ],
      }));
      setPhotos([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Sivujen lukeminen ei onnistunut.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const updatePiece = (index: number, piece: Piece) =>
    setDraft(current => ({
      ...current,
      pieces: current.pieces.map((item, position) =>
        position === index ? piece : item
      ),
    }));

  return (
    <VStack
      as="form"
      align="stretch"
      gap={5}
      onSubmit={event => {
        event.preventDefault();
        if (issue || saving) return;
        setSaving(true);
        void onSave({
          subject: normalizeSubject(draft.subject),
          title: draft.title.trim(),
          summary: draft.summary.trim(),
          pieces: draft.pieces
            .map(piece => ({
              ...piece,
              text: piece.text.trim(),
              example: piece.kind === 'skill' ? piece.example.trim() : '',
            }))
            .filter(piece => piece.text),
        }).finally(() => setSaving(false));
      }}
    >
      <PageHeader
        title={material ? 'Muokkaa aineistoa' : 'Uusi aineisto'}
        subtitle={
          ownerAllative
            ? `Aineisto ${ownerAllative}. Tarkista tietopalat ennen tallennusta.`
            : 'Tarkista tietopalat ennen tallennusta.'
        }
        onBack={onCancel}
        backLabel="Aineistot"
      />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        <SubjectField
          id="material-subject"
          value={draft.subject}
          subjects={subjects}
          required
          placeholder="Esimerkiksi Ympäristöoppi"
          onChange={subject => setDraft(current => ({ ...current, subject }))}
        />
        <Box>
          <chakra.label
            htmlFor="material-title"
            fontWeight="medium"
            mb={2}
            display="block"
          >
            Nimi
          </chakra.label>
          <Input
            id="material-title"
            value={draft.title}
            onChange={event =>
              setDraft(current => ({ ...current, title: event.target.value }))
            }
            placeholder="Esimerkiksi Vesi ja sen olomuodot"
            bg="bg"
            borderColor="border.emphasized"
            borderRadius="xl"
            size="lg"
            autoComplete="off"
          />
        </Box>
      </SimpleGrid>
      <PhotoPicker
        photos={photos}
        busy={analyzing}
        hasPieces={draft.pieces.length > 0}
        onPhotos={setPhotos}
        onAnalyze={() => void analyze()}
      />
      {error ? (
        <Text
          role="alert"
          color="red.fg"
          bg="red.subtle"
          borderRadius="xl"
          px={4}
          py={3}
          fontSize="sm"
        >
          {error}
        </Text>
      ) : null}
      {draft.pieces.length > 0 || draft.summary ? (
        <Box>
          <chakra.label
            htmlFor="material-summary"
            fontWeight="medium"
            mb={2}
            display="block"
          >
            Tiivistelmä
          </chakra.label>
          <Textarea
            id="material-summary"
            value={draft.summary}
            onChange={event =>
              setDraft(current => ({ ...current, summary: event.target.value }))
            }
            autoresize
            rows={2}
            bg="bg"
            borderColor="border.emphasized"
            borderRadius="xl"
          />
        </Box>
      ) : null}
      <Box>
        <HStack justify="space-between" mb={2}>
          <Text fontWeight="medium">
            Tietopalat{' '}
            <Text as="span" color="fg.subtle" fontWeight="normal">
              ({draft.pieces.length})
            </Text>
          </Text>
          <Button
            size="sm"
            variant="ghost"
            borderRadius="full"
            onClick={() =>
              setDraft(current => ({
                ...current,
                pieces: [
                  ...current.pieces,
                  { id: newPieceId(), kind: 'fact', text: '', example: '' },
                ],
              }))
            }
          >
            <LuPlus />
            Lisää pala
          </Button>
        </HStack>
        {draft.pieces.length > 0 ? (
          <Panel overflow="hidden">
            {draft.pieces.map((piece, index) => (
              <PieceRow
                key={piece.id}
                piece={piece}
                index={index}
                onChange={next => updatePiece(index, next)}
                onRemove={() =>
                  setDraft(current => ({
                    ...current,
                    pieces: current.pieces.filter(item => item.id !== piece.id),
                  }))
                }
              />
            ))}
          </Panel>
        ) : (
          <Text fontSize="sm" color="fg.muted">
            Tietopalat näkyvät tässä, kun Claude on lukenut sivut.
          </Text>
        )}
      </Box>
      <ActionBar>
        <VStack align="stretch" gap={2}>
          {issue && draft.pieces.length > 0 ? (
            <Text fontSize="sm" color="fg.muted">
              {issue}
            </Text>
          ) : null}
          <HStack gap={2} justify="space-between" flexWrap="wrap">
            {onDelete ? (
              <Button
                variant="ghost"
                colorPalette="red"
                borderRadius="full"
                onClick={onDelete}
              >
                <LuTrash2 />
                Poista
              </Button>
            ) : (
              <Box />
            )}
            <HStack gap={2}>
              <Button variant="ghost" borderRadius="full" onClick={onCancel}>
                Peruuta
              </Button>
              <Button
                type="submit"
                colorPalette="orange"
                borderRadius="full"
                minH="48px"
                px={6}
                disabled={issue !== null || analyzing}
                loading={saving}
              >
                <LuSave />
                Tallenna
              </Button>
            </HStack>
          </HStack>
        </VStack>
      </ActionBar>
    </VStack>
  );
}
