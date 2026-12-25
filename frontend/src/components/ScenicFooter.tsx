import { Link } from "react-router-dom";

type ScenicFooterProps = {
  whatsappUrl: string;
};

export default function ScenicFooter({ whatsappUrl }: ScenicFooterProps) {
  return (
    <footer className="scenic-banner" aria-label="Msitupath Safaris footer">
      <div className="scenic-footer-content">
        <div>
          <strong>MSITUPATH SAFARIS</strong>
          <span>KENYA · TANZANIA · UGANDA</span>
        </div>
        <div className="footer-team-section">
          <h2>CONTACT</h2>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a>
        </div>
        <div className="footer-team-section">
          <h2>EXPLORE</h2>
          <nav className="footer-explore-links" aria-label="Explore">
            <Link to="/plan">Plan your trip</Link>
            <Link to="/safari-tours">Safari tours</Link>
            <Link to="/safari-cars">Safari cars</Link>
            <Link to="/contact">Contact us</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
