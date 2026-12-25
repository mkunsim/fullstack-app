import { ArrowRight, CalendarDays, Compass, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import CardItem from "./CardItem";
import { filterCatalog, paginate, type CatalogSort } from "../catalogUtils.mjs";
import type { Tour } from "../types";

const money = (amount: number) => new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}).format(amount);

interface SafariToursPageProps {
  tours: Tour[];
  loading: boolean;
  error: string;
  notice: string;
  dismissNotice: () => void;
}

export default function SafariToursPage({
  tours,
  loading,
  error,
  notice,
  dismissNotice,
}: SafariToursPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [destination, setDestination] = useState(() => searchParams.get("destination") ?? "");
  const [sort, setSort] = useState<CatalogSort>("recommended");
  const [page, setPage] = useState(1);
  const [onDemandOpen, setOnDemandOpen] = useState(false);
  const pageSize = 6;
  const regularTours = useMemo(() => tours.filter((tour) => !tour.onDemand), [tours]);
  const onDemandTours = useMemo(() => tours.filter((tour) => tour.onDemand), [tours]);
  const destinations = [...new Set(regularTours.map((tour) => tour.destination))].sort();
  const filteredTours = useMemo(() => filterCatalog(regularTours, query, destination, sort, (tour) => tour.pricePerPerson ?? Number.MAX_SAFE_INTEGER),
  [regularTours, destination, query, sort]);
  const pageCount = Math.max(1, Math.ceil(filteredTours.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleTours = paginate(filteredTours, currentPage, pageSize);

  function selectDestination(value: string) {
    setDestination(value);
    setPage(1);
    const nextSearchParams = new URLSearchParams(searchParams);
    if (value) nextSearchParams.set("destination", value);
    else nextSearchParams.delete("destination");
    setSearchParams(nextSearchParams, { replace: true });
  }

  useEffect(() => {
    setDestination(searchParams.get("destination") ?? "");
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    if (!onDemandOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOnDemandOpen(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [onDemandOpen]);

  return (
    <main className="catalog page-catalog">
      <div className="section-head">
        <div><span className="eyebrow dark">CURATED EAST AFRICAN SAFARI TOURS</span><h2>Choose your <em>adventure.</em></h2></div>
        <p>Prices shown in USD.<br />Departures subject to availability.</p>
      </div>
      <div className="safari-category-selector" aria-label="Safari tour category">
        <button type="button" className="safari-category-tab active" aria-current="page">
          Regular Safaris
        </button>
        <button type="button" className="safari-category-tab" onClick={() => setOnDemandOpen(true)} aria-describedby="on-demand-info">
          On-Demand Safaris
          {onDemandTours.length > 0 && <span>{onDemandTours.length}</span>}
        </button>
        <span id="on-demand-info" className="on-demand-info">On-demand safaris are personally quoted based on your dates, group size, and preferences.</span>
      </div>
      {onDemandTours.length > 0 && (
        <section className="on-demand-promo">
          <div>
            <span className="eyebrow dark">PERSONALISED ITINERARY REQUESTS</span>
            <h3>Looking for a personalised safari experience?</h3>
            <p>Discover exclusive on-demand safaris with itineraries and pricing tailored to you.</p>
          </div>
          <button type="button" className="primary-btn" onClick={() => setOnDemandOpen(true)}>
            Explore On-Demand Safaris <ArrowRight size={16} />
          </button>
        </section>
      )}
      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={dismissNotice} aria-label="Dismiss">×</button></div>}
      {error && <div className="notice error" role="alert">{error}. Check that the backend and PostgreSQL are running.</div>}
      {!loading && tours.length > 0 && <div className="catalog-controls">
        <label>Search experiences<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Name, destination, or detail" /></label>
        <label>Destination<select value={destination} onChange={(event) => selectDestination(event.target.value)}><option value="">All destinations</option>{destinations.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Sort by<select value={sort} onChange={(event) => { setSort(event.target.value as CatalogSort); setPage(1); }}><option value="recommended">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name</option></select></label>
        <span className="catalog-count" role="status">{filteredTours.length} experience{filteredTours.length === 1 ? "" : "s"}</span>
      </div>}
      {loading ? <p className="loading">Loading journeys…</p> : visibleTours.length ? (
        <div className="tour-grid">
          {visibleTours.map((tour, index) => (
            <CardItem key={tour.id} ariaLabel={`View safari tour ${tour.name}`} onActivate={() => navigate(`/safari-tours/${tour.id}`)}>
              <div className="tour-photo"><img src={tour.imageUrl} alt={tour.name} loading="lazy" decoding="async" /><span>0{(currentPage - 1) * pageSize + index + 1}</span></div>
              <div className="tour-body">
                <div className="location"><Compass size={13} />{tour.destination}</div>
                <h3>{tour.name}</h3>
                <p>{tour.description}</p>
                <div className="tour-meta"><span><CalendarDays size={14} />{tour.durationDays} days</span><strong>{tour.onDemand ? "Price on request" : <>{money(tour.pricePerPerson ?? 0)} <small>/ person</small></>}</strong></div>
                <div className="departure-list">
                  <b>UPCOMING DEPARTURES</b>
                  {tour.departures?.length ? tour.departures.slice(0, 3).map((departure) => (
                    <div className="departure" key={departure.id}>
                      <span>{new Date(`${departure.startDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}<small>{departure.availableGuests} places left</small></span>
                      <Link to={`/safari-tours/${tour.id}`}>Details <ArrowRight size={14} /></Link>
                    </div>
                  )) : <p className="no-departure">No dates scheduled yet.</p>}
                </div>
              </div>
            </CardItem>
          ))}
        </div>
      ) : <p className="loading">{tours.length ? "No experiences match your search." : "No safari tours are available yet."}</p>}
      {!loading && filteredTours.length > pageSize && <nav className="catalog-pagination" aria-label="Safari tour pages">
        <button type="button" className="outline-btn" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
        <span>Page {currentPage} of {pageCount}</span>
        <button type="button" className="outline-btn" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
      </nav>}
      {onDemandOpen && (
        <div className="backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOnDemandOpen(false);
        }}>
          <section className="modal on-demand-modal" role="dialog" aria-modal="true" aria-labelledby="on-demand-title">
            <button type="button" className="close" aria-label="Close on-demand safaris" onClick={() => setOnDemandOpen(false)}><X size={20} aria-hidden="true" /></button>
            <span className="eyebrow dark">PERSONALISED SAFARI EXPERIENCES</span>
            <h2 id="on-demand-title">On-Demand Safaris</h2>
            <p>On-demand safaris are personally quoted based on your dates, group size, and preferences. Select a tour below to see available departures and request a personalised price.</p>
            {onDemandTours.length ? (
              <div className="tour-grid">
                {onDemandTours.map((tour, index) => (
                  <CardItem
                    key={tour.id}
                    ariaLabel={`View on-demand safari ${tour.name}`}
                    onActivate={() => {
                      setOnDemandOpen(false);
                      navigate(`/safari-tours/${tour.id}`);
                    }}
                  >
                    <div className="tour-photo"><img src={tour.imageUrl} alt={tour.name} loading="lazy" decoding="async" /><span>{String(index + 1).padStart(2, "0")}</span></div>
                    <div className="tour-body">
                      <div className="location"><Compass size={13} />{tour.destination}</div>
                      <h3>{tour.name}</h3>
                      <p>{tour.description}</p>
                      <div className="tour-meta"><span><CalendarDays size={14} />{tour.durationDays} days</span><strong><Link className="price-request-link" to={`/safari-tours/${tour.id}?enquiry=open`} onClick={() => setOnDemandOpen(false)}>Price on request</Link></strong></div>
                      <div className="departure-list">
                        <b>PERSONALISED DEPARTURES</b>
                        {tour.departures?.length ? tour.departures.slice(0, 3).map((departure) => (
                          <div className="departure" key={departure.id}>
                            <span>{new Date(`${departure.startDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}<small>{departure.availableGuests} places left</small></span>
                            <Link to={`/safari-tours/${tour.id}`} onClick={() => setOnDemandOpen(false)}>Details <ArrowRight size={14} /></Link>
                          </div>
                        )) : <p className="no-departure">Availability on request.</p>}
                      </div>
                    </div>
                  </CardItem>
                ))}
              </div>
            ) : <p>No on-demand safaris are available yet.</p>}
          </section>
        </div>
      )}
    </main>
  );
}
