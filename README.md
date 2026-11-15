# Sanasiili

Omat sanalistat ja henkilökohtainen kertaus. Kolme kyselytapaa: kirjoita, ajattele tai monivalinta.

## Käyttäjät ja oikeudet

- Jokaisella käyttäjällä on omat listansa (`sanasiiliDecks`, kenttä `owner`) ja omat tuloksensa (`sanasiiliProgress/{email}/cards`).
- Vanhemmat voivat lisätä, muokata ja poistaa Leevin listoja sekä katsoa hänen tuloksiaan. He eivät vastaa kyselyihin Leevin puolesta.
- Huoltajasuhde on kahdessa paikassa, jotka pitää pitää samoina: `src/lib/family.ts` ja `firestore.rules` (`isGuardianOf`).

## Kehitys

```bash
npm install
cp .env.example .env
npm run dev
```

Firebase-avaimet tulevat projektista `sanasiili-celssi`. Sallitut tunnukset ovat `.env`-tiedoston `NEXT_PUBLIC_ALLOWED_EMAILS`.

## Julkaisu

Push haaraan `main` käynnistää Cloud Buildin projektissa `celssi` ja julkaisee Cloud Run -palvelun `sanasiili` alueelle `europe-north1`.
