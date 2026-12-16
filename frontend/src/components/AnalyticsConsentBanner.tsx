interface AnalyticsConsentBannerProps {
  canDismiss: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onDismiss: () => void;
}

export default function AnalyticsConsentBanner({
  canDismiss,
  onAccept,
  onDecline,
  onDismiss,
}: AnalyticsConsentBannerProps) {
  return (
    <section className="analytics-consent-banner" aria-labelledby="analytics-consent-title">
      <h2 id="analytics-consent-title">Analyse og besøksstatistikk</h2>
      <p>
        Hvis du godtar, bruker vi Google Analytics og lagrer pseudonymiserte
        besøks- og økt-ID-er, sidevisninger, viste turer, klikk, bookingstarter,
        trafikkilde, medium, kampanje, henvisningsvert, språk, enhet og omtrentlig
        land/by i vår database. Hvis du sender inn en booking, lagres også
        attribusjonskilden sammen med bookingen. IP-adresser og fullstendige
        henvisningsadresser lagres ikke i analysedataene. Rå hendelser slettes
        etter 14 måneder. Du kan endre valget når som helst i bunnteksten.
      </p>
      <div className="analytics-consent-actions">
        {canDismiss && <button className="text-link" type="button" onClick={onDismiss}>Lukk</button>}
        <button className="outline-btn" type="button" onClick={onDecline}>Avslå</button>
        <button className="primary-btn" type="button" onClick={onAccept}>Godta</button>
      </div>
    </section>
  );
}
