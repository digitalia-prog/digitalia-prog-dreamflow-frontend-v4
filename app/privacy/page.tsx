import LegalShell, { LegalSection } from "@/components/LegalShell";
import Link from "next/link";
export const metadata = { title: "Confidentialité | UGC Growth" };
export default function PrivacyPage() {
  const operator = process.env.UGC_LEGAL_OPERATOR;
  const contact = process.env.UGC_PRIVACY_EMAIL;
  return <LegalShell title="Politique de confidentialité / Privacy policy" subtitle="Version du 2 janvier 2027 · Bêta privée / Private beta">
    {!operator && <p className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-100">Document de préproduction : identité du responsable et modalités de conservation à valider avant publication.</p>}
    <LegalSection title="1. Responsable du traitement / Controller">
      <p>{operator || "UGC Growth (identification officielle à compléter)"} est responsable des traitements liés aux comptes, à l’administration du service, aux demandes de contact et à sa propre prospection professionnelle. Lorsque vous confiez des contenus de clients pour analyse suivant vos instructions, le rôle de sous-traitant doit être encadré par un accord adapté.</p>
      <p>UGC Growth controls account, service administration, support and its own business outreach data. Client content processed on the client's instructions requires appropriate processor terms.</p>
    </LegalSection>
    <LegalSection title="2. Données et finalités / Data and purposes">
      <p><strong>Compte et service :</strong> adresse e-mail, identifiant, informations d’authentification, préférences, demandes d’analyse, fichiers audio/vidéo/images, URL, textes, métadonnées, transcriptions, résultats et bibliothèque sauvegardée. Base : exécution du service demandé (contrat ou mesures précontractuelles).</p>
      <p><strong>Sécurité :</strong> données techniques, journaux opérationnels, adresse IP et quotas nécessaires à la prévention des abus et au bon fonctionnement. Base : intérêt légitime et, lorsque requis, obligation légale.</p>
      <p><strong>Contact :</strong> coordonnées, messages, rôle et retours transmis par l’utilisateur pour traiter sa demande; consentement distinct pour le suivi facultatif. <strong>Prospection B2B :</strong> coordonnées professionnelles et sources publiques pertinentes, dans le cadre d’un intérêt légitime évalué et avec opposition simple. <strong>Médias externes facultatifs :</strong> consentement préalable pour leur chargement dans le navigateur.</p>
      <p>We process account and authentication data, submitted media/links/text and analysis outputs to deliver the service; technical and quota data for security; contact and feedback to respond; relevant public business contact information for appropriately assessed B2B outreach; optional external previews only with consent.</p>
      <p>N’importez que des contenus autorisés et évitez d’envoyer des données sensibles ou inutiles à l’analyse. L’analyse IA du contenu ne constitue pas un résultat de campagne vérifié ni une décision automatisée sur une personne.</p>
    </LegalSection>
    <LegalSection title="3. Destinataires / Recipients">
      <p>Les données nécessaires au service peuvent être transmises aux prestataires techniques : Vercel (site), Railway (traitement vidéo), Supabase (authentification et bibliothèque), OpenAI (analyse IA et transcription), Supadata (transcription de sources compatibles), Upstash (quotas), Resend (e-mails de service et demandes). Les lecteurs externes, dont YouTube et les hébergeurs de médias, peuvent recevoir des données de connexion uniquement lorsque les aperçus externes sont autorisés ou lorsque vous ouvrez volontairement leur site.</p>
      <p>Necessary service data may be handled by the providers above. External players and media hosts can receive connection information when enabled. The service uses external AI providers; their contractual data-processing and retention terms must be verified for the deployed configuration.</p>
    </LegalSection>
    <LegalSection title="4. Conservation et transferts / Retention and transfers">
      <p>Les données doivent être conservées le temps nécessaire au service, à la gestion du compte et des demandes, puis supprimées ou limitées aux obligations légales et à la défense de droits. La bibliothèque est supprimable par l’utilisateur. Les durées précises des journaux, fichiers temporaires, sauvegardes et prestataires doivent être vérifiées dans la configuration de production.</p>
      <p>Certains prestataires peuvent traiter des données hors Espace économique européen. Les mécanismes applicables (décisions d’adéquation, clauses contractuelles types et garanties complémentaires si nécessaires) doivent être vérifiés avant publication de la politique définitive.</p>
      <p>Retention is limited to the purposes and applicable obligations. Specific operational and vendor retention periods and international transfer safeguards require verification before final publication.</p>
    </LegalSection>
    <LegalSection title="5. Vos droits / Your rights">
      <p>Vous pouvez demander l’accès, la rectification, l’effacement, la limitation, la portabilité lorsque applicable, vous opposer à un traitement fondé sur l’intérêt légitime et retirer votre consentement à tout moment. Vous pouvez refuser toute prospection ultérieure. Le retrait n’annule pas la licéité des traitements antérieurs.</p>
      <p>Adressez votre demande {contact ? <a className="text-violet-300 underline" href={"mailto:" + contact}>{contact}</a> : <Link className="text-violet-300 underline" href="/feedback">via le formulaire de contact</Link>}, avec l’adresse du compte concerné si nécessaire. Une vérification proportionnée de l’identité peut être demandée. Réponse en principe dans un mois, sous réserve des prolongations légales motivées. Vous pouvez saisir la <a className="text-violet-300 underline" href="https://www.cnil.fr/fr/plaintes">CNIL</a> ou une autorité de contrôle compétente.</p>
      <p>You may request access, correction, erasure, restriction, portability where applicable, object to processing or withdraw consent, and lodge a complaint with a competent supervisory authority. Use the contact channel above.</p>
      <p><Link className="text-violet-300 underline" href="/dashboard/settings/privacy">Espace confidentialité / Privacy center</Link> · <Link className="text-violet-300 underline" href="/cookies">Cookies</Link> · <Link className="text-violet-300 underline" href="/extension-privacy">Extension privacy</Link></p>
    </LegalSection>
  </LegalShell>;
}
