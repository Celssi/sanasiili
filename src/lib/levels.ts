/**
 * Sentence levels follow Finnish school years for a language started in
 * first grade, with the matching CEFR level for Claude.
 */
export type SentenceLevel = {
  id: number;
  label: string;
  school: string;
  /** What the learner sees in the picker. */
  hint: string;
  /** What Claude is told about the sentences. */
  sentences: string;
  /** How strictly Claude grades. */
  grading: string;
};

export const SENTENCE_LEVELS: SentenceLevel[] = [
  {
    id: 1,
    label: 'Alkeet',
    school: '1.–3. lk',
    hint: 'Lyhyitä lauseita tutuista asioista.',
    sentences:
      'Taitotaso A1.1. Lauseessa 3–6 sanaa. Vain preesens ja yksinkertainen päälause (kuka tekee mitä tai missä). Muut sanat hyvin tuttuja: koti, perhe, eläimet, värit, numerot, koulu, ruoka, lelut. Ei sivulauseita.',
    grading:
      'Ole lempeä. Hyväksy kirjoitusvirheet, puuttuvat artikkelit ja verbin taivutusvirheet, kun merkitys ja kortin sana ovat oikein. Kerro virheistä yhdellä lyhyellä vinkillä.',
  },
  {
    id: 2,
    label: 'Perustaso',
    school: '4.–5. lk',
    hint: 'Arkisia lauseita, myös kysymyksiä ja menneitä tapahtumia.',
    sentences:
      'Taitotaso A1.2–A1.3. Lauseessa 5–8 sanaa. Preesens ja yksinkertainen imperfekti, kysymykset ja kiellot, sidesanat and, but, because. Arkinen sanasto: harrastukset, sää, vaatteet, kaupunki, päivän kulku.',
    grading:
      'Hyväksy kirjoitusvirheet ja pienet kielioppivirheet, kun merkitys ja kortin sana ovat oikein, mutta kerro niistä. Väärin vain, jos merkitys muuttuu tai kortin sana puuttuu tai on väärin.',
  },
  {
    id: 3,
    label: 'Keskitaso',
    school: '6.–7. lk',
    hint: 'Pidempiä lauseita ja eri aikamuotoja.',
    sentences:
      'Taitotaso A2.1. Lauseessa 6–10 sanaa. Imperfekti, futuuri (will, going to), vertailumuodot, prepositiot ja sivulauseet when, because, if. Monipuolinen arkisanasto.',
    grading:
      'Hyväksy pienet kirjoitusvirheet. Selvä kielioppivirhe, joka muuttaa tai hämärtää merkitystä, tekee vastauksesta väärän. Kerro aina, mikä kohta kannattaa korjata.',
  },
  {
    id: 4,
    label: 'Edistynyt',
    school: '8.–9. lk',
    hint: 'Monipuolisia rakenteita, kuten perfektiä ja ehtolauseita.',
    sentences:
      'Taitotaso A2.2–B1.1. Lauseessa 8–14 sanaa. Perfekti, modaaliverbit, ehtolauseet, relatiivilauseet ja passiivi harkiten. Sanasto voi liittyä yhteiskuntaan, luontoon ja tunteisiin.',
    grading:
      'Arvioi tarkasti. Kielioppi- ja sanajärjestysvirheet tekevät vastauksesta väärän, pienet kirjoitusvirheet eivät. Selitä virhe lyhyesti.',
  },
  {
    id: 5,
    label: 'Lukio',
    school: '2. aste',
    hint: 'Vaativia lauseita ja luontevaa ilmaisua.',
    sentences:
      'Taitotaso B1.2–B2. Lauseessa 10–18 sanaa. Monipuoliset rakenteet, epäsuora esitys, passiivi ja luontevat sanonnat. Sanasto voi olla abstraktia.',
    grading:
      'Arvioi kuin ylioppilaskokeessa: merkityksen, kieliopin ja luontevan ilmaisun on oltava kunnossa. Selitä virheet lyhyesti.',
  },
];

export const DEFAULT_LEVEL = 1;

export function levelById(id: number): SentenceLevel {
  return (
    SENTENCE_LEVELS.find(level => level.id === id) ??
    (SENTENCE_LEVELS[0] as SentenceLevel)
  );
}

export function isLevelId(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    SENTENCE_LEVELS.some(level => level.id === value)
  );
}
