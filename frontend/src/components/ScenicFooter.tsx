type ScenicFooterProps = {
  totalPageViews: number | null;
};

export default function ScenicFooter({ totalPageViews }: ScenicFooterProps) {
  return (
    <>
      <footer className="scenic-banner" aria-label="Msitupath Safaris footer">
        <div className="scenic-footer-content">
          <div>
            <strong>MSITUPATH SAFARIS</strong>
            <span>KENYA · TANZANIA · UGANDA</span>
          </div>
          <p className="visit-count" aria-live="polite">
            {totalPageViews === null
              ? "Loading page views…"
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
