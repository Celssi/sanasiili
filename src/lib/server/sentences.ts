import { z } from 'zod';
import type { ApplyGrade, ApplyItem, ApplyWord } from '@/lib/application';
import { levelById } from '@/lib/levels';
import { generateJson, GeminiUnavailable } from '@/lib/server/gemini';

export { GeminiUnavailable };

const SENTENCE_SYSTEM = `Teet kielenopiskelijalle käännöslauseita sanakortista. Opiskelija on suomalainen koululainen.
Jokaisessa kortissa on sanapari: toinen puoli on suomea ja toinen opiskeltavaa vierasta kieltä (yleensä englantia). Päättele itse, kumpi puoli on kumpaa.
Tee jokaisesta kortista yksi luonteva lause, jossa kortin sana on käytössä oikeassa merkityksessään. Noudata pyynnön tasokuvausta lauseen pituudessa, rakenteissa ja muussa sanastossa, jotta tehtävä on opiskelijalle sopivan haastava.
Kirjoita lause pyydetyllä kielellä: "fi" tarkoittaa suomea ja "foreign" kortin vierasta kieltä. Anna lisäksi hyvä käännös toisella kielellä. Käännöksessä kortin sanan vastine on käytössä.
Lauseiden on sovittava lapselle. Älä toista samaa lauserakennetta peräkkäin.`;

const GRADE_SYSTEM = `Arvioit suomalaisen koululaisen käännöksen. Puhuttele opiskelijaa sinä-muodossa, lyhyesti ja kannustavasti suomeksi.
Käännös on oikein, kun sen merkitys vastaa alkuperäistä lausetta ja kortin sana on käännetty oikein. Pienet kirjoitusvirheet, isot ja pienet alkukirjaimet ja välimerkit eivät tee vastauksesta väärää, mutta mainitse ne lyhyesti. Hyväksy myös muut luontevat käännökset kuin mallikäännös.
Väärin on, jos kortin sana puuttuu tai on väärin, tai jos lauseen merkitys muuttuu.
Noudata pyynnön tasokuvausta siinä, kuinka tarkasti arvioit.
Palaute on 1–2 lausetta. Kerro väärästä vastauksesta, mikä meni pieleen. Ehdotus on luonteva oikea käännös, mahdollisimman lähellä opiskelijan omaa vastausta.`;

const SentencesSchema = z.object({
  /** e.g. "englanniksi", for the "Käännä …" label. */
  foreignTranslative: z.string(),
  items: z.array(
    z.object({
      cardId: z.string(),
      sentence: z.string(),
      translation: z.string(),
    }),
  ),
});

const GradeSchema = z.object({
  correct: z.boolean(),
  feedback: z.string(),
  suggestion: z.string(),
});

/** One sentence per word, in the language asked for each word. */
export async function makeSentences(
  words: (ApplyWord & { language: 'fi' | 'foreign' })[],
  levelId: number,
): Promise<{ items: ApplyItem[]; foreignTranslative: string }> {
  const list = words
    .map((word) =>
      JSON.stringify({
        cardId: word.cardId,
        a: word.a,
        b: word.b,
        language: word.language,
      }),
    )
    .join('\n');
  const parsed = await generateJson({
    system: SENTENCE_SYSTEM,
    schema: SentencesSchema,
    thinking: 'LOW',
    maxOutputTokens: 8000,
    contents: `Taso: ${levelById(levelId).label} (${levelById(levelId).school}). ${levelById(levelId).sentences}\n\nKortit, yksi riviä kohden:\n${list}\n\nPalauta vieraan kielen nimi translatiivissa (esim. englanniksi) sekä jokaiselle kortille sen cardId, lause ja käännös.`,
  });
  const byId = new Map(parsed.items.map((item) => [item.cardId, item]));
  const items = words.flatMap((word) => {
    const item = byId.get(word.cardId);
    if (!item?.sentence.trim() || !item.translation.trim()) return [];
    return [
      {
        cardId: word.cardId,
        language: word.language,
        sentence: item.sentence.trim(),
        reference: item.translation.trim(),
        a: word.a,
        b: word.b,
      },
    ];
  });
  const foreign = parsed.foreignTranslative.trim().toLocaleLowerCase('fi');
  return { items, foreignTranslative: foreign || 'vieraalle kielelle' };
}

export async function gradeAnswer(item: ApplyItem, answer: string, levelId: number): Promise<ApplyGrade> {
  const parsed = await generateJson({
    system: GRADE_SYSTEM,
    schema: GradeSchema,
    thinking: 'LOW',
    maxOutputTokens: 4000,
    contents: [
      `Taso: ${levelById(levelId).label} (${levelById(levelId).school}). ${levelById(levelId).grading}`,
      `Kortin sanapari: ${item.a} = ${item.b}`,
      `Käännettävä lause: ${item.sentence}`,
      `Mallikäännös: ${item.reference}`,
      `Opiskelijan käännös: ${answer}`,
    ].join('\n'),
  });
  return {
    correct: parsed.correct,
    feedback: parsed.feedback.trim(),
    suggestion: parsed.suggestion.trim(),
  };
}
