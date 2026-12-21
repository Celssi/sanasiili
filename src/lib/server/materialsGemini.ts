import { z } from 'zod';
import { levelById } from '@/lib/levels';
import {
  evaluateExpression,
  numbersMatch,
  questionFocus,
  randomTheme,
  shuffleChoice,
  suggestedType,
  type PageImage,
  type Question,
} from '@/lib/materials';
import type { Piece } from '@/types';
import {
  GEMINI_VISION_MODEL,
  generateJson,
  GeminiUnavailable,
} from '@/lib/server/gemini';

function schoolLevel(levelId: number) {
  const level = levelById(levelId);
  return `${level.label}, ${level.school}`;
}

// ----- Reading pages -----

const ANALYZE_SYSTEM = `Luet suomalaisen peruskoulun oppikirjan sivuja ja teet niistä oppilaalle harjoiteltavia tietopaloja.
Käytä vain sitä, mitä sivuilla oikeasti lukee tai mitä kuvat ja taulukot selvästi näyttävät. Älä lisää omia tietojasi. Jos jokin kohta on epäselvä tai osin kuvan ulkopuolella, jätä se pois.
Tietopala on yksi pieni, itsenäinen asia, jonka oppilas voi osata tai olla osaamatta:
- fact: muistettava tieto, esimerkiksi "Vesi jäätyy 0 asteessa."
- concept: käsite selityksineen, esimerkiksi "Haihtuminen: vesi muuttuu lämmön vaikutuksesta vesihöyryksi."
- skill: taito, jota harjoitellaan tehtävillä, esimerkiksi laskutoimitus. Anna skill-palalle esimerkkitehtävä vastauksineen kentässä example.
Kirjoita palat selkeällä yleiskielellä, oppilaan tasoon sopivasti, kokonaisina lauseina. Jätä pois sivunumerot, kuvien ulkoasu, tehtävien numerot ja ohjeet opettajalle.
Tee 8–30 palaa sen mukaan, kuinka paljon sivuilla on asiaa. Kirjoita myös 2–4 lauseen tiivistelmä.`;

const AnalysisSchema = z.object({
  summary: z.string(),
  pieces: z.array(
    z.object({
      kind: z.enum(['fact', 'concept', 'skill']),
      text: z.string(),
      example: z.string(),
    })
  ),
});

export async function analyzePages(input: {
  images: PageImage[];
  subject: string;
  title: string;
  level: number;
}): Promise<{ summary: string; pieces: Omit<Piece, 'id'>[] }> {
  const parsed = await generateJson({
    model: GEMINI_VISION_MODEL,
    system: ANALYZE_SYSTEM,
    schema: AnalysisSchema,
    thinking: 'HIGH',
    maxOutputTokens: 16000,
    contents: [
      {
        role: 'user',
        parts: [
          ...input.images.map(image => ({
            inlineData: { mimeType: image.mediaType, data: image.data },
          })),
          {
            text: `Oppiaine: ${input.subject}\nAihe: ${input.title}\nOppilaan taso: ${schoolLevel(input.level)}\n\nTee yllä olevista sivuista tiivistelmä ja tietopalat.`,
          },
        ],
      },
    ],
  });
  return {
    summary: parsed.summary.trim(),
    pieces: parsed.pieces
      .map(piece => ({
        kind: piece.kind,
        text: piece.text.trim(),
        example: piece.kind === 'skill' ? piece.example.trim() : '',
      }))
      .filter(piece => piece.text),
  };
}

// ----- Questions -----

const QUESTION_SYSTEM = `Teet suomalaiselle koululaiselle kertauskysymyksiä tietopaloista, samanlaisia kuin oppikirjan kappaleen lopussa. Jokaisesta palasta tehdään yksi kysymys pyydettyä tyyppiä.
Kysymyksen on perustuttava vain palan sisältöön, ja sen on oltava yksiselitteinen. Älä paljasta vastausta kysymyksessä.
Tyypit:
- short: suora, lyhyt kysymyslause, joka päättyy kysymysmerkkiin ja kysyy yhtä asiaa. Esimerkiksi "Mitä tarkoittaa karttamerkki?", "Miksi vesi haihtuu?", "Missä lämpötilassa vesi jäätyy?" tai "Anna esimerkki nisäkkäästä." Rivin focus kertoo, mitä palasta kysytään tällä kertaa; jos se ei sovi palaan, kysy palan tärkeintä asiaa. Älä keksi tarinoita, tilanteita, henkilöitä tai juhlia, älä kirjoita väitteitä äläkä toista palan lausetta sellaisenaan. Kysymykseen voi vastata muutamalla sanalla tai yhdellä lyhyellä lauseella. reference on lyhyt mallivastaus oppilaan sanoin.
- number: laskutehtävä palan taidosta uusilla luvuilla. Sanallisen tehtävän tilanne voi tulla rivin teemasta, kun se sopii luontevasti. Anna expression, joka laskee vastauksen pelkillä luvuilla ja merkeillä + - * / ( ), sekä numberAnswer ja tarvittaessa yksikkö kentässä unit. Keksi aina uudet luvut, älä käytä esimerkkitehtävän lukuja, ja pidä luvut oppilaan tason mukaisina.
Kirjoita jokaiseen explanation-kenttään lyhyt selitys, joka näytetään vastauksen jälkeen. Täytä tyypille kuulumattomat kentät tyhjällä merkkijonolla, nollalla, false-arvolla tai tyhjällä listalla.
Kieli on selkeää yleiskieltä, ja sanasto ja vaikeus sopivat oppilaan tasoon.`;

const QuestionSchema = z.object({
  questions: z.array(
    z.object({
      pieceId: z.string(),
      type: z.enum(['choice', 'truefalse', 'short', 'number']),
      prompt: z.string(),
      options: z.array(z.string()),
      answerIndex: z.number(),
      truth: z.boolean(),
      reference: z.string(),
      expression: z.string(),
      numberAnswer: z.number(),
      unit: z.string(),
      explanation: z.string(),
    })
  ),
});

type RawQuestion = z.infer<typeof QuestionSchema>['questions'][number];

/** Turns Gemini's flat answer into a checked question, or null if unusable. */
export function toQuestion(raw: RawQuestion): Question | null {
  const prompt = raw.prompt.trim();
  const explanation = raw.explanation.trim();
  if (!prompt) return null;
  switch (raw.type) {
    case 'choice': {
      const options = raw.options.map(option => option.trim()).filter(Boolean);
      const unique = new Set(options.map(option => option.toLowerCase()));
      if (options.length < 3 || unique.size !== options.length) return null;
      if (!Number.isInteger(raw.answerIndex)) return null;
      if (raw.answerIndex < 0 || raw.answerIndex >= options.length) return null;
      return {
        type: 'choice',
        pieceId: raw.pieceId,
        prompt,
        options,
        answerIndex: raw.answerIndex,
        explanation,
      };
    }
    case 'truefalse':
      return {
        type: 'truefalse',
        pieceId: raw.pieceId,
        prompt,
        answer: raw.truth,
        explanation,
      };
    case 'short':
      return raw.reference.trim()
        ? {
            type: 'short',
            pieceId: raw.pieceId,
            prompt,
            reference: raw.reference.trim(),
            explanation,
          }
        : null;
    case 'number': {
      // The server recomputes the answer; a mismatch means the model slipped.
      const computed = evaluateExpression(raw.expression);
      if (computed === null || !numbersMatch(computed, raw.numberAnswer)) {
        return null;
      }
      return {
        type: 'number',
        pieceId: raw.pieceId,
        prompt,
        answer: computed,
        unit: raw.unit.trim(),
        explanation,
      };
    }
  }
}

export async function makeQuestions(input: {
  pieces: Piece[];
  subject: string;
  level: number;
}): Promise<Question[]> {
  const lines = input.pieces.map(piece =>
    JSON.stringify({
      pieceId: piece.id,
      kind: piece.kind,
      text: piece.text,
      ...(piece.example ? { example: piece.example } : {}),
      type: suggestedType(piece.kind),
      ...(piece.kind === 'skill'
        ? { theme: randomTheme(Math.random) }
        : { focus: questionFocus(piece.kind, Math.random) }),
    })
  );
  const parsed = await generateJson({
    system: QUESTION_SYSTEM,
    schema: QuestionSchema,
    thinking: 'MEDIUM',
    maxOutputTokens: 16000,
    contents: `Oppiaine: ${input.subject}\nOppilaan taso: ${schoolLevel(input.level)}\n\nTietopalat ja pyydetty kysymystyyppi, yksi riviä kohden:\n${lines.join('\n')}`,
  });
  const known = new Set(input.pieces.map(piece => piece.id));
  const seen = new Set<string>();
  return parsed.questions.flatMap(raw => {
    if (!known.has(raw.pieceId) || seen.has(raw.pieceId)) return [];
    const question = toQuestion(raw);
    if (!question) return [];
    seen.add(raw.pieceId);
    return [
      question.type === 'choice'
        ? shuffleChoice(question, Math.random)
        : question,
    ];
  });
}

// ----- Grading written answers -----

const GRADE_SYSTEM = `Arvioit suomalaisen koululaisen lyhyen vastauksen. Puhuttele oppilasta sinä-muodossa, lyhyesti ja kannustavasti.
Vastaus on oikein, kun sen ydinasia vastaa mallivastausta ja tietopalaa. Hyväksy omin sanoin kirjoitetut vastaukset, kirjoitusvirheet ja vajaat lauseet, jos asia on oikein. Väärin on, jos olennainen asia puuttuu tai on väärin.
Palaute on 1–2 lausetta. Kerro väärästä vastauksesta, mikä puuttui tai meni pieleen.`;

const GradeSchema = z.object({
  correct: z.boolean(),
  feedback: z.string(),
});

export async function gradeShortAnswer(input: {
  prompt: string;
  reference: string;
  piece: string;
  answer: string;
  subject: string;
  level: number;
}): Promise<{ correct: boolean; feedback: string }> {
  const parsed = await generateJson({
    system: GRADE_SYSTEM,
    schema: GradeSchema,
    thinking: 'LOW',
    maxOutputTokens: 4000,
    contents: [
      `Oppiaine: ${input.subject}`,
      `Oppilaan taso: ${schoolLevel(input.level)}`,
      `Tietopala: ${input.piece}`,
      `Kysymys: ${input.prompt}`,
      `Mallivastaus: ${input.reference}`,
      `Oppilaan vastaus: ${input.answer}`,
    ].join('\n'),
  });
  return { correct: parsed.correct, feedback: parsed.feedback.trim() };
}

export { GeminiUnavailable };
