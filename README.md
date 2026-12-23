# Sanasiili

Omat sanalistat, oppikirja-aineistot ja henkilökohtainen kertaus. Gemini tekee lauseharjoitukset ja aineistojen kysymykset.

## Käyttäjät ja oikeudet

- Jokaisella käyttäjällä on omat listansa (`sanasiiliDecks`, kenttä `owner`) ja omat tuloksensa (`sanasiiliProgress/{email}/cards`).
- Kuka tahansa voi kirjautua Google-tilillä. Ensimmäisellä kerralla valitaan rooli: vanhempi tai lapsi (`sanasiiliAccounts/{email}`).
- Lapsi antaa enintään kaksi vanhemman sähköpostia. Linkki (`sanasiiliLinks/{lapsi}__{vanhempi}`) on voimassa vasta, kun vanhempi on hyväksynyt sen omalla tilillään.
- Hyväksytty vanhempi voi lisätä, muokata ja poistaa lapsen listoja ja aineistoja sekä katsoa tuloksia. Vanhempi ei vastaa kyselyihin lapsen puolesta.
- Vain vanhemmat voivat lisätä aineistoja. Oikeudet tarkistetaan `firestore.rules`-tiedostossa ja Gemini-reiteillä.
- Tili-sivulta käyttäjä voi viedä omat tietonsa JSON-tiedostona ja poistaa tilinsä. Tietosuoja, käyttöehdot ja ohje ovat sivuilla `/tietosuoja`, `/ehdot` ja `/ohje`.

## Kehitys

```bash
npm install
cp .env.example .env
npm run dev
```

Firebase-avaimet tulevat projektista `sanasiili-celssi`. Gemini käyttää Vertex AI:ta ja paikallisesti application default -tunnuksia.

## Julkaisu

Push haaraan `main` käynnistää Cloud Buildin projektissa `celssi` ja julkaisee Cloud Run -palvelun `sanasiili` alueelle `europe-north1`.
