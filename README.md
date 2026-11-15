# Sanasiili

Yhteiset sanalistat ja henkilökohtainen kertaus. Kolme kyselytapaa: kirjoita, ajattele tai monivalinta.

## Kehitys

```bash
npm install
cp .env.example .env
npm run dev
```

Firebase-avaimet tulevat projektista `sanasiili-celssi`. Sallitut tunnukset ovat `.env`-tiedoston `NEXT_PUBLIC_ALLOWED_EMAILS`.

## Julkaisu

Push haaraan `main` käynnistää Cloud Buildin projektissa `celssi` ja julkaisee Cloud Run -palvelun `sanasiili` alueelle `europe-north1`.
