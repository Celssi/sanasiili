import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Ohje - Sanasiili',
  description: 'Sanasiilin käyttöohje',
};

export default function HelpPage() {
  return (
    <LegalPage title="Ohje">
      <h2>Aloitus</h2>
      <p>
        Kirjaudu Google-tilillä ja valitse, oletko vanhempi vai lapsi. Lapsi
        antaa vanhemman sähköpostin. Vanhempi hyväksyy pyynnön Lapset-näkymässä.
      </p>
      <h2>Sanalistat</h2>
      <p>
        Luo lista, lisää kortit ja kertaa. Vanhempi voi muokata lapsen listoja.
        Lapsi vastaa kyselyihin itse.
      </p>
      <h2>Aineistot</h2>
      <p>
        Vain vanhempi lisää oppikirja-aineistoja. Jos aineistolista on tyhjä,
        lapsi odottaa vanhempaa. Vanhempi kuvaa sivut omalla tilillään.
      </p>
      <h2>Omat tiedot</h2>
      <p>
        Tili-sivulta voit viedä listat ja tulokset JSON-tiedostona tai poistaa
        tilin. Vie tiedot ensin, jos haluat säilyttää ne.
      </p>
    </LegalPage>
  );
}
