import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Tietosuoja - Sanasiili',
  description: 'Sanasiilin tietosuojaseloste',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Tietosuojaseloste">
      <p>
        Sanasiili on perheen sanalista- ja kertaussovellus. Tässä kerromme, mitä
        tietoja tallennamme ja miten voit hallita niitä.
      </p>
      <h2>Mitä tietoja kerätään</h2>
      <p>
        Google-kirjautuminen tuo nimen ja sähköpostiosoitteen. Sovellus
        tallentaa roolin (vanhempi tai lapsi), sanalistat, oppimateriaalit,
        kertauksen tulokset, päivälaskurit ja perhelinkit.
      </p>
      <h2>Mihin tietoja käytetään</h2>
      <p>
        Tietoja käytetään vain opiskeluun, vanhemman seurantaan ja palvelun
        toimintaan. Kuvia oppikirjan sivuista ei tallenneta, vain niistä luettu
        teksti.
      </p>
      <h2>Kenelle tietoja näytetään</h2>
      <p>
        Lapsen listat ja tulokset näkyvät lapselle ja hyväksytyille vanhemmille.
        Tietoja ei myydä.
      </p>
      <h2>Oikeutesi</h2>
      <p>
        Voit viedä omat tietosi JSON-tiedostona ja poistaa tilisi Tili-sivulta.
        Poisto hävittää omat listasi, tuloksesi ja kirjautumisesi.
      </p>
    </LegalPage>
  );
}
