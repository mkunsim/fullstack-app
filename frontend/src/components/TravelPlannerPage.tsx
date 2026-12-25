import { ArrowRight, HeartHandshake, MapPin, Sparkles, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import * as api from "../api";
import type {
  CompanionOverview,
  TravelPlannerResponse,
  User,
} from "../types";

type TravelPlannerPageProps = {
  user: User | null;
  onSignIn: () => void;
};

const countries = ["Kenya", "Tanzania", "Uganda"];

function formatPrice(amount: number | null) {
  return amount === null ? "Price on request" : new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount) + " / person";
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function TravelPlannerPage({ user, onSignIn }: TravelPlannerPageProps) {
  const [query, setQuery] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [groupSize, setGroupSize] = useState("");
  const [result, setResult] = useState<TravelPlannerResponse | null>(null);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<CompanionOverview | null>(null);
  const [companionBusy, setCompanionBusy] = useState(false);
  const [companionError, setCompanionError] = useState("");

  async function refreshCompanions() {
    if (!user || user.role !== "CUSTOMER") {
      setOverview(null);
      return;
    }
    try {
      setOverview(await api.getCompanionOverview());
      setCompanionError("");
    } catch (reason) {
      setCompanionError(reason instanceof Error ? reason.message : "Could not load companion matches.");
    }
  }

  useEffect(() => {
    void refreshCompanions();
  }, [user]);

  async function submitPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPlanning(true);
    setError("");
    setResult(null);
    try {
      setResult(await api.planTravel({
        query: query.trim(),
        ...(destination ? { destination } : {}),
        ...(startDate ? { startDate } : {}),
        ...(groupSize ? { groupSize: Number(groupSize) } : {}),
      }));
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(message.includes("local AI service")
        ? "We couldn’t create recommendations just now. Please try again in a moment."
        : message || "Could not plan this trip. Please try again in a moment.");
    } finally {
      setPlanning(false);
    }
  }

  async function publishTrip() {
    if (!user) {
      setCompanionError("Sign in to opt in to traveller matching.");
      onSignIn();
      return;
    }
    if (user.role !== "CUSTOMER") {
      setCompanionError("Traveller matching is available to customer accounts.");
      return;
    }
    if (!destination || !startDate || !groupSize) {
      setCompanionError("Choose a destination and start date, and enter your party size above.");
      return;
    }
    if (!result?.interpretedDurationDays) {
      setCompanionError("Include your trip length in the prompt and get recommendations before opting in to traveller matching.");
      return;
    }
    setCompanionBusy(true);
    setCompanionError("");
    try {
      await api.saveCompanionListing({
        destination,
        startDate,
        durationDays: result.interpretedDurationDays,
        groupSize: Number(groupSize),
      });
      await refreshCompanions();
    } catch (reason) {
      setCompanionError(reason instanceof Error ? reason.message : "Could not publish your trip.");
    } finally {
      setCompanionBusy(false);
    }
  }

  async function removeTripListing() {
    setCompanionBusy(true);
    setCompanionError("");
    try {
      await api.removeCompanionListing();
      await refreshCompanions();
    } catch (reason) {
      setCompanionError(reason instanceof Error ? reason.message : "Could not remove your trip listing.");
    } finally {
      setCompanionBusy(false);
    }
  }

  async function requestConnection(listingId: number) {
    setCompanionBusy(true);
    setCompanionError("");
    try {
      await api.requestCompanionConnection(listingId);
      await refreshCompanions();
    } catch (reason) {
      setCompanionError(reason instanceof Error ? reason.message : "Could not send the connection request.");
    } finally {
      setCompanionBusy(false);
    }
  }

  async function respondToConnection(connectionId: number, accepted: boolean) {
    setCompanionBusy(true);
    setCompanionError("");
    try {
      await api.respondToCompanionConnection(connectionId, accepted);
      await refreshCompanions();
    } catch (reason) {
      setCompanionError(reason instanceof Error ? reason.message : "Could not respond to the connection request.");
    } finally {
      setCompanionBusy(false);
    }
  }

  return (
    <main className="catalog page-catalog">
      <div className="section-head">
        <div>
          <span className="eyebrow dark">YOUR EAST AFRICAN ADVENTURE</span>
          <h2>Let’s plan your <em>trip.</em></h2>
        </div>
        <p>Tell us what you have in mind. Destination, start date, and party size help narrow your matches.</p>
      </div>

      <form className="catalog-controls" aria-busy={planning} onSubmit={(event) => void submitPlan(event)}>
        <label className="planner-query">
          What kind of holiday are you looking for?
          <input
            type="text"
            required
            maxLength={1200}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setResult(null);
            }}
            placeholder="For example: An affordable wildlife safari in Tanzania for two, around five days."
          />
        </label>
        <div className="planner-fields">
          <label>
            Destination
            <select value={destination} onChange={(event) => setDestination(event.target.value)}>
              <option value="">Recommend a destination</option>
              {countries.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>
          <label>
            Preferred start date
            <input type="date" value={startDate} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label>
            People travelling
            <input type="number" min="1" max="20" value={groupSize} onChange={(event) => setGroupSize(event.target.value)} placeholder="e.g. 2" />
          </label>
        </div>
        <button className="primary-btn planner-submit" type="submit" disabled={planning}>
          <Sparkles size={16} /> {planning ? "Please wait…" : "Get recommendations"}
        </button>
      </form>
      {planning && (
        <p className="loading" role="status">
          Please wait while we match your preferences to current safari tours. This can take a little while.
        </p>
      )}
      <p className="catalog-count">Your answers help us suggest matching tours. Don’t include sensitive details. Tour prices and availability can change.</p>

      {error && <div className="notice error" role="alert">{error}</div>}
      {result && (
        <section aria-live="polite">
          <div className="section-head">
            <div>
              <span className="eyebrow dark">YOUR SHORTLIST</span>
              <h2>{result.summary}</h2>
            </div>
            {result.travelTip && <p>{result.travelTip}</p>}
          </div>
          {result.recommendations.length ? (
            <div className="tour-grid">
              {result.recommendations.map((recommendation) => (
                <article className="tour" key={recommendation.id}>
                  <div className="tour-photo">
                    <img src={recommendation.imageUrl} alt={recommendation.name} loading="lazy" decoding="async" />
                  </div>
                  <div className="tour-body">
                    <div className="location"><MapPin size={14} /> {recommendation.destination}</div>
                    <h3>{recommendation.name}</h3>
                    <p>{recommendation.explanation}</p>
                    <div className="tour-meta">
                      <span>{recommendation.durationDays} days</span>
                      <strong>{recommendation.onDemand
                        ? <Link className="price-request-link" to={`/safari-tours/${recommendation.id}?enquiry=open`}>Price on request</Link>
                        : formatPrice(recommendation.pricePerPerson)}</strong>
                    </div>
                    <div className="departure-list">
                      <b>UPCOMING DEPARTURE</b>
                      {recommendation.nextDeparture ? (
                        <p>{formatDate(recommendation.nextDeparture)} · {recommendation.availableGuests} places available</p>
                      ) : (
                        <p className="no-departure">{recommendation.onDemand ? "Dates and price on request" : "Availability on request"}</p>
                      )}
                    </div>
                    <Link className="primary-btn" to={`/safari-tours/${recommendation.id}`}>
                      View tour <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="loading">No current tours match all those preferences. Try widening your budget or dates, or ask for another destination.</p>
          )}
        </section>
      )}

      <section className="on-demand-promo">
        <div>
          <span className="eyebrow dark"><HeartHandshake size={15} /> OPTIONAL · PRIVATE UNTIL YOU CONNECT</span>
          <h3>Find people to travel with.</h3>
          <p>Opt in to discover travellers heading to the same country within a week of your date. Your listing shows destination, dates, trip length, group size, and budget only. Names and email addresses stay private until the listing owner accepts a connection request.</p>
        </div>
        <div>
          {overview?.listing ? (
            <>
              <p role="status">You’re listed for {overview.listing.destination} · {formatDate(overview.listing.startDate)} · party of {overview.listing.groupSize}.</p>
              <button type="button" className="outline-btn" disabled={companionBusy} onClick={() => void removeTripListing()}>
                Stop sharing my trip
              </button>
            </>
          ) : (
            <button type="button" className="primary-btn" disabled={companionBusy} onClick={() => void publishTrip()}>
              {user ? "Opt in and find travellers" : "Sign in to find travellers"} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </section>

      {companionError && <div className="notice error" role="alert">{companionError}</div>}

      {overview?.matches.length ? (
        <section>
          <div className="section-head">
            <div>
              <span className="eyebrow dark">TRAVELLER MATCHES</span>
              <h2>Compatible trip plans</h2>
            </div>
          </div>
          <div className="tour-grid">
            {overview.matches.map((match) => (
              <article className="tour" key={match.id}>
                <div className="tour-body">
                  <div className="location"><Users size={14} /> Another traveller · {match.destination}</div>
                  <h3>{formatDate(match.startDate)}</h3>
                  <p>{match.durationDays} days · party of {match.groupSize}
                    {match.budgetPerPersonUsd ? ` · up to $${match.budgetPerPersonUsd.toLocaleString("en-US")} per person` : ""}
                  </p>
                  <button type="button" className="outline-btn" disabled={companionBusy} onClick={() => void requestConnection(match.id)}>
                    Ask to connect
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : overview?.listing ? (
        <p className="loading">No compatible listings yet. We’ll show them here when travellers opt in for a similar trip.</p>
      ) : null}

      {overview?.connections.length ? (
        <section>
          <div className="section-head">
            <div>
              <span className="eyebrow dark">YOUR CONNECTIONS</span>
              <h2>Traveller requests</h2>
            </div>
          </div>
          <div className="tour-grid">
            {overview.connections.map((connection) => (
              <article className="tour" key={connection.id}>
                <div className="tour-body">
                  <div className="location">{connection.incoming ? "Incoming request" : "Your request"} · {connection.destination}</div>
                  <h3>{formatDate(connection.startDate)}</h3>
                  <p>{connection.durationDays} days · party of {connection.groupSize} · {connection.status.toLowerCase()}</p>
                  {connection.contactEmail && <p>You’re connected. Contact: <a href={`mailto:${connection.contactEmail}`}>{connection.contactEmail}</a></p>}
                  {connection.incoming && connection.status === "REQUESTED" && (
                    <>
                      <button type="button" className="primary-btn" disabled={companionBusy} onClick={() => void respondToConnection(connection.id, true)}>Accept</button>
                      <button type="button" className="outline-btn" disabled={companionBusy} onClick={() => void respondToConnection(connection.id, false)}>Decline</button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
