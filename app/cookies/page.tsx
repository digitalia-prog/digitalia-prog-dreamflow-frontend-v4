import LegalShell, { LegalSection } from "@/components/LegalShell";
import CookieControls from "@/components/CookieControls";
export const metadata = { title: "Cookies | UGC Growth" };
export default function CookiesPage() {
  return <LegalShell title="Cookies et traceurs / Cookies and trackers" subtitle="Version du 2 janvier 2027">
    <LegalSection title="Traceurs nécessaires / Essential storage">
      <p>Les cookies d’authentification Supabase maintiennent et sécurisent votre session. Le cookie NEXT_LOCALE mémorise la langue. Des données locales permettent de conserver les préférences et liens de workflow et, pour les anciens comptes, des données de bibliothèque ou de travail locales. Le choix de confidentialité est enregistré sous ugc_growth_consent_v1 pendant 180 jours, sauf retrait, modification ou suppression de l’espace local.</p>
      <p>Essential session storage, language and requested local settings support the service. Your privacy choice is stored for 180 days unless changed or cleared.</p>
    </LegalSection>
    <LegalSection title="Médias externes facultatifs / Optional external media">
      <p>Les lecteurs YouTube et les aperçus de médias provenant de plateformes ou de serveurs tiers peuvent transmettre votre adresse IP et des informations sur votre navigateur, ou utiliser des traceurs soumis aux politiques de leurs fournisseurs. Ils ne sont activés qu’après votre accord. Le refus n’empêche pas l’analyse de fichiers locaux ni la consultation des rapports.</p>
      <p>Third-party players and media previews may share connection data and use trackers. They are blocked by default. Local media and analysis reports remain accessible if declined. Third-party retention depends on the provider.</p>
    </LegalSection>
    <LegalSection title="Modifier ou retirer votre choix / Change or withdraw your choice">
      <p>Vous pouvez modifier votre choix à tout moment. Le retrait bloque les nouveaux chargements facultatifs; les données précédemment transmises ne peuvent pas être annulées et les cookies tiers existants peuvent être supprimés via les paramètres du navigateur.</p>
      <CookieControls/>
    </LegalSection>
  </LegalShell>;
}
