import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Käyttöehdot - Sanasiili',
  description: 'Sanasiilin käyttöehdot',
};

export default function TermsPage() {
  return (
    <LegalPage title="Käyttöehdot">
      <p>
        Sanasiili on tarkoitettu perheen omaan opiskeluun. Kirjautumalla
        hyväksyt nämä ehdot.
      </p>
      <h2>Tilit</h2>
      <p>
        Jokainen kirjautuu omalla Google-tilillään. Lapsi voi pyytää enintään
        kahta vanhempaa. Linkki toimii vasta, kun vanhempi hyväksyy sen.
      </p>
      <h2>Sisältö</h2>
      <p>
        Käyttäjä vastaa lisäämistään sanalistoista ja oppimateriaaleista.
        Tekoäly auttaa lauseissa ja kysymyksissä, mutta vastuu harjoittelusta
        jää perheelle.
      </p>
      <h2>Palvelun käyttö</h2>
      <p>
        Palvelu tarjotaan sellaisenaan. Voit lopettaa käytön milloin tahansa
        poistamalla tilisi.
      </p>
    </LegalPage>
  );
}
