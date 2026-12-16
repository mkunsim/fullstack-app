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
        besøksdata i vår egen database for å måle sidevisninger, økter,
        nye og returnerende besøkende, trafikkilder, språk, enhet og omtrentlig
        land/by. Rå hendelser slettes etter 14 måneder. IP-adressen lagres
        ikke i analysedatabasen, og by vises bare når den er tilgjengelig. Du kan endre
        valget når som helst i bunnteksten.
      </p>
      <div className="analytics-consent-actions">
        {canDismiss && <button className="text-link" type="button" onClick={onDismiss}>Lukk</button>}
        <button className="outline-btn" type="button" onClick={onDecline}>Avslå</button>
        <button className="primary-btn" type="button" onClick={onAccept}>Godta</button>
      </div>
    </section>
  );
}
