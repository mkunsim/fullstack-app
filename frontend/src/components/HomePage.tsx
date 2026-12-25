import { ArrowRight, Clock3, Heart, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { Tour } from "../types";

type HomePageProps = {
  tours: Tour[];
  loading: boolean;
};

const safariImages = [
  "/backend-media/photo-1516426122078-c23e76319801.avif",
  "/backend-media/photo-1549366021-9f761d450615.avif",
  "/media/Laikipia-safari-scaled.webp",
];

const promisePoints = [
  { icon: Sparkles, title: "Tours you can compare", subtitle: "Prices and departures shown" },
  { icon: ShieldCheck, title: "Plan around your group", subtitle: "Recommendations use your party size" },
  { icon: Heart, title: "Optional travel buddies", subtitle: "Private until you connect" },
  { icon: Users, title: "Talk to the team", subtitle: "Reach us on WhatsApp" },
];

const heroImage = {
  src: "/media/safari-tours-banner.jpg",
  alt: "Safari accommodation",
};

export default function HomePage({ tours, loading }: HomePageProps) {
  const featuredTours = tours.slice(0, 3);
  const destinations = new Map<string, { tour: Tour; count: number }>();
  for (const tour of tours) {
    const destination = tour.destination.trim();
    if (!destination) continue;
    const current = destinations.get(destination);
    if (current) current.count += 1;
    else destinations.set(destination, { tour, count: 1 });
  }
  const destinationHighlights = [...destinations.entries()]
    .sort((left, right) => right[1].count - left[1].count)
    .slice(0, 3);

  return (
    <main className="homepage-shell">
      <section className="hero">
        <img
          src={heroImage.src}
          alt={heroImage.alt}
          loading="eager"
        />
        <div className="hero-overlay" />

        <div className="hero-content">
          <span className="eyebrow">Curated East African safari tours</span>
          <h1>
            Choose your
            <em>adventure.</em>
          </h1>
          <p>Unforgettable safari experiences across Kenya, Tanzania and Uganda.</p>
          <div className="hero-actions">
            <Link className="secondary-btn hero-secondary-btn" to="/plan">
              Plan Your Trip <ArrowRight size={16} />
            </Link>
            <Link className="primary-btn" to="/safari-tours">
              Explore Safari Tours <ArrowRight size={16} />
            </Link>
            <Link className="secondary-btn hero-secondary-btn" to="/safari-cars">
              Browse Safari Vehicles <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="promise-grid" id="promise" aria-label="Our promise">
        {promisePoints.map(({ icon: Icon, title, subtitle }) => (
          <div key={title} className="promise-item">
            <span className="promise-icon">
              <Icon size={18} />
            </span>
            <div>
              <strong>{title}</strong>
              <small>{subtitle}</small>
            </div>
          </div>
        ))}
      </section>

      {destinationHighlights.length > 0 && (
        <section className="destination-highlights">
          <div className="section-head">
            <div>
              <span className="eyebrow dark">EXPLORE EAST AFRICA</span>
              <h2>Explore East Africa’s <em>wild places.</em></h2>
            </div>
            <p>Start with a place that inspires you. Find a safari that fits your journey.</p>
          </div>
          <div className="destination-grid">
            {destinationHighlights.map(([destination, highlight], index) => (
              <Link
                key={destination}
                className="destination-card"
                to={`/safari-tours?destination=${encodeURIComponent(destination)}`}
                aria-label={`Explore safari tours in ${destination}`}
              >
                <img
                  src={highlight.tour.imageUrl || safariImages[index % safariImages.length]}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <div className="destination-card-content">
                  <h3>{destination}</h3>
                  <span className="destination-card-cta">Explore journeys <ArrowRight size={15} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="featured-safaris">
        <div className="featured-copy">
          <span className="eyebrow eyebrow-dark">Featured safaris</span>
          <h2>
            Extraordinary
            <em>Journeys Await</em>
          </h2>
          <p>Discover our handpicked safari tours, designed for unforgettable experiences in the heart of Africa.</p>
          <Link className="secondary-btn" to="/safari-tours">
            View All Tours <ArrowRight size={16} />
          </Link>
        </div>

        <div className="safari-card-grid">
          {loading ? (
            <p className="featured-message" role="status">Loading featured safaris…</p>
          ) : featuredTours.length > 0 ? (
            featuredTours.map((tour, index) => (
              <article key={tour.id} className="safari-card">
                <Link className="safari-card-link" to={`/safari-tours/${tour.id}${tour.onDemand ? "?enquiry=open" : ""}`} aria-label={`View ${tour.name}`}>
                  <div className="safari-image">
                    <img src={tour.imageUrl || safariImages[index % safariImages.length]} alt={tour.name} loading="lazy" decoding="async" />
                    <span className="safari-location">
                      <MapPin size={12} />
                      {tour.destination}
                    </span>
                    <span className="safari-favorite" aria-hidden="true">
                      <Heart size={15} />
                    </span>
                  </div>

                  <div className="safari-body">
                    <h3>{tour.name}</h3>
                    <p>{tour.description}</p>

                    <div className="safari-meta">
                      <span><Clock3 size={12} /> {tour.durationDays} days</span>
                      <span className="price-block">
                        <strong>{tour.onDemand ? "Price on request" : `$${(tour.pricePerPerson ?? 0).toLocaleString("en-US")}`}</strong>
                        {!tour.onDemand && <small>per person</small>}
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))
          ) : (
            <p className="featured-message">No safaris are available yet. Check back soon or browse all tours.</p>
          )}
        </div>
      </section>

      <section className="testimonials-section">
        <h2>What our travellers say</h2>
        <div className="testimonials-grid">
          <article className="testimonial-card">
            <p>&ldquo;The Maasai Mara safari was beyond anything we imagined. Mwanza&rsquo;s knowledge of the wildlife made every game drive unforgettable.&rdquo;</p>
            <div className="author">Sarah J.<small>Nairobi, Kenya &middot; 5-day safari</small></div>
          </article>
          <article className="testimonial-card">
            <p>&ldquo;Chiku was an excellent driver. The vehicle was clean and comfortable, and he knew all the best spots in Serengeti.&rdquo;</p>
            <div className="author">David M.<small>Arusha, Tanzania &middot; Private vehicle hire</small></div>
          </article>
          <article className="testimonial-card">
            <p>&ldquo;Booking was simple and the team responded quickly on WhatsApp. Our family loved the Uganda gorilla trekking experience.&rdquo;</p>
            <div className="author">Grace W.<small>Kampala, Uganda &middot; Gorilla trek</small></div>
          </article>
        </div>
      </section>
    </main>
  );
}
