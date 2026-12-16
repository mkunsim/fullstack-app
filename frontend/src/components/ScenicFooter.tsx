type ScenicFooterProps = {
  totalPageViews: number | null;
  pageViewCountUnavailable: boolean;
  onOpenAnalyticsSettings: () => void;
};

export default function ScenicFooter({
  totalPageViews,
  pageViewCountUnavailable,
  onOpenAnalyticsSettings,
}: ScenicFooterProps) {
  return (
    <>
      <footer className="scenic-banner" aria-label="Msitupath Safaris footer">
        <div className="scenic-footer-content">
          <div>
            <strong>MSITUPATH SAFARIS</strong>
            <span>KENYA · TANZANIA · UGANDA</span>
            <button className="footer-analytics-settings" type="button" onClick={onOpenAnalyticsSettings}>
              Innstillinger for analyse
            </button>
          </div>
          <p className="visit-count" aria-live="polite">
            {totalPageViews === null
              ? (pageViewCountUnavailable ? "Page-view count unavailable" : "Loading page views…")
              : (
              <>
                <span className="visit-count-icon" aria-hidden="true">👣</span>
                <strong>{totalPageViews.toLocaleString()}</strong>
                <span>total page views</span>
              </>
            )}
          </p>
        </div>
      </footer>
    </>
  );
}
