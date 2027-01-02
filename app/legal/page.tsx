import LegalShell, { LegalSection } from "@/components/LegalShell";
import Link from "next/link";
export const metadata = { title: "Mentions légales | UGC Growth" };
export default function LegalPage() {
  const operator = process.env.UGC_LEGAL_OPERATOR;
  const status = process.env.UGC_LEGAL_STATUS;
  const address = process.env.UGC_LEGAL_ADDRESS;
  const contact = process.env.UGC_PRIVACY_EMAIL;
  const phone = process.env.UGC_LEGAL_PHONE;
  const registration = process.env.UGC_LEGAL_REGISTRATION;
  const capital = process.env.UGC_LEGAL_CAPITAL;
  const director = process.env.UGC_LEGAL_DIRECTOR;
  const hostDetails = process.env.UGC_LEGAL_HOST_DETAILS;
  const complete = Boolean(operator && status && address && contact && phone && director && hostDetails);
  return <LegalShell title="Mentions légales / Legal notice" subtitle="UGC Growth · Bêta privée / Private beta">
    {!complete && <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-100">Document de préproduction : les informations officielles d’identification de l’éditeur et de l’hébergeur doivent être confirmées avant publication. Draft: official operator and hosting details require verification before publication.</p>}
    <LegalSection title="Éditeur / Publisher">
      <p>UGC Growth — service d’intelligence créative et d’analyse vidéo accessible sur ugcgrowth.io.</p>
      {operator && <p>Nom / Name: {operator}</p>}{status && <p>Statut / Legal form: {status}</p>}{address && <p>Adresse / Address: {address}</p>}{registration && <p>Immatriculation / Registration: {registration}</p>}{capital && <p>Capital: {capital}</p>}{director && <p>Direction de publication / Publication director: {director}</p>}
      {contact && <p>Contact: <a className="text-violet-300 underline" href={"mailto:" + contact}>{contact}</a></p>}{phone && <p>Téléphone / Phone: {phone}</p>}
      <p><Link className="text-violet-300 underline" href="/feedback">Formulaire de contact / Contact form</Link></p>
    </LegalSection>
    <LegalSection title="Hébergement / Hosting"><p>Vercel (application web); Railway (worker de traitement multimédia).</p>{hostDetails && <p className="whitespace-pre-line">{hostDetails}</p>}</LegalSection>
    <LegalSection title="Propriété intellectuelle / Intellectual property"><p>Les éléments originaux du service restent protégés par les droits de leurs titulaires. Les utilisateurs doivent disposer des droits ou autorisations nécessaires pour importer des contenus et restent responsables de leur utilisation.</p><p>Users must have appropriate rights or permission to import and use content. See the <Link className="text-violet-300 underline" href="/terms">terms of use</Link>.</p></LegalSection>
  </LegalShell>;
}
