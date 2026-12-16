import { useEffect, useRef, useState, type FormEvent } from "react";
import { Users } from "lucide-react";
import { Link } from "react-router-dom";
import * as api from "../api";
import { trackSiteEvent } from "../analytics";
import PayNowButton from "./PayNowButton";
import type { Booking, CarBooking, User } from "../types";

interface AccountPageProps {
  user: User | null;
  bookings: Booking[];
  carBookings: CarBooking[];
  notice: string;
  onSignIn: () => void;
  onCancelBooking: (id: number) => void;
  onCancelCarBooking: (id: number) => void;
}

export default function AccountPage({
  user,
  bookings,
  carBookings,
  notice,
  onSignIn,
  onCancelBooking,
  onCancelCarBooking,
}: AccountPageProps) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewSent, setReviewSent] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const firstStarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!reviewOpen) return;
    firstStarRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !reviewBusy) setReviewOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [reviewOpen, reviewBusy]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reviewBusy || rating === null) return;
    setReviewBusy(true);
    setReviewError("");
    try {
      await api.submitReview({ rating, text: reviewText });
      trackSiteEvent("review_submitted", window.location.pathname, `${rating} stars`);
      setReviewSent(true);
    } catch (reason) {
      setReviewError(reason instanceof Error ? reason.message : "Could not send your review. Please try again.");
    } finally {
      setReviewBusy(false);
    }
  }

  function closeReview() {
    if (reviewBusy) return;
    setReviewOpen(false);
    setRating(null);
    setReviewText("");
    setReviewSent(false);
    setReviewError("");
  }

  return (
    <main className="portal account-page">
      <article className="tour">
        <div className="tour-body">
          <div className="section-head">
            <div><span className="eyebrow dark">YOUR MSITUPATH</span><h2 id="account-title">My <em>account.</em></h2></div>
            {user && <span className="role-tag">{user.role === "ADMIN" ? "ADMINISTRATOR" : "CUSTOMER"}</span>}
          </div>
          {notice && <div className="notice" role="status">{notice}</div>}
          {!user ? (
            <>
              <h3>Your bookings</h3>
              <p>Access your safari and vehicle reservations.</p>
              <button className="primary-btn" onClick={onSignIn}>Sign in <span aria-hidden="true">&#8594;</span></button>
            </>
          ) : user.role === "ADMIN" ? (
            <>
              <h3>Administrator account</h3>
              <p>Manage safari tours, vehicles, departures, and booking requests.</p>
              <Link className="text-link" to="/admin">Open admin dashboard</Link>
            </>
          ) : (
            <>
              <div className="departure-list">
                <b>SAFARI TOUR BOOKINGS</b>
                {bookings.length ? <div className="table-scroll"><table>
                  <thead><tr><th>Safari tour</th><th>Departure</th><th>Guests</th><th>Total</th><th>Booking</th><th>Payment</th></tr></thead>
                  <tbody>{bookings.map((booking) => <tr key={booking.id}>
                    <td>{booking.tourName}<small>{booking.destination}</small>
                      {booking.addons?.map((addon) => <small key={addon.addonId}>Extra: {addon.name} (USD {addon.price.toFixed(2)} per booking)</small>)}
                    </td>
                    <td>{new Date(`${booking.startDate}T00:00:00`).toLocaleDateString()}</td>
                    <td>{booking.guests}</td>
                    <td>{booking.currency} {booking.totalAmount.toLocaleString()}</td>
                    <td>{booking.status}{booking.status === "PENDING" && <button className="text-link" onClick={() => onCancelBooking(booking.id)}>Cancel request</button>}</td>
                    <td><PayNowButton bookingId={booking.id} bookingStatus={booking.status} paymentStatus={booking.paymentStatus} currency={booking.currency} /><small>{booking.paymentStatus}</small></td>
                  </tr>)}</tbody>
                </table></div> : <p className="no-departure">You do not have any safari bookings yet. Browse <Link to="/safari-tours">safari tours</Link> to get started.</p>}
              </div>
              <div className="departure-list">
                <b>SAFARI VEHICLES</b>
                {carBookings.length ? <div className="table-scroll"><table>
                  <thead><tr><th>Vehicle</th><th>Dates</th><th>Route</th><th>Passengers</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead>
                  <tbody>{carBookings.map((booking) => <tr key={booking.id}>
                    <td>{booking.carName}<small>{booking.destination}</small></td>
                    <td>{new Date(`${booking.startDate}T00:00:00`).toLocaleDateString()}{"–"}{new Date(`${booking.endDate}T00:00:00`).toLocaleDateString()}</td>
                    <td>{booking.pickupLocation}<small>to {booking.dropoffLocation}</small></td>
                    <td>{booking.passengers}</td>
                    <td>{booking.currency} {booking.totalAmount.toLocaleString()}</td>
                    <td>{booking.status}{booking.status === "PENDING" && <button className="text-link" onClick={() => onCancelCarBooking(booking.id)}>Cancel request</button>}</td>
                    <td><PayNowButton bookingId={booking.id} bookingType="car" bookingStatus={booking.status} paymentStatus={booking.paymentStatus} currency={booking.currency} /><small>{booking.paymentStatus}</small></td>
                  </tr>)}</tbody>
                </table></div> : <p className="no-departure">You do not have any vehicle bookings yet. Browse <Link to="/safari-cars">safari cars</Link> to get started.</p>}
              </div>
            </>
          )}
          <div className="account-team-summary">
            <span className="account-team-label"><Users size={15} aria-hidden="true" />Our team</span>
            <span className="account-team-people">
              <span className="account-team-avatars" aria-hidden="true">
                <img src="/images/team/mwanza.webp" alt="" loading="lazy" decoding="async" />
                <img src="/images/team/chiku.webp" alt="" loading="lazy" decoding="async" />
                <img src="/images/team/anne.webp" alt="" loading="lazy" decoding="async" />
              </span>
              <span className="account-team-names">Mwanza · Chiku · Anne</span>
            </span>
          </div>
          <div className="tour-meta">
            <strong>Share your experience</strong>
            <button className="text-link" type="button" onClick={() => setReviewOpen(true)}>Write a review <span aria-hidden="true">&#8594;</span></button>
          </div>
        </div>
      </article>
      {reviewOpen && <div className="backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeReview();
      }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="account-review-title">
          <button className="close" type="button" onClick={closeReview} disabled={reviewBusy} aria-label="Close review form"><span aria-hidden="true">&#215;</span></button>
          <h2 id="account-review-title">Safari Online</h2>
          {reviewSent ? <div className="panel" role="status"><p>Thank you for sharing your experience.</p><button className="primary-btn" type="button" onClick={closeReview}>Close</button></div> :
            <form className="stack-form" onSubmit={(event) => void submitReview(event)}>
              <p>How was your experience?</p>
              <div role="group" aria-label="Your rating">{[1, 2, 3, 4, 5].map((value) => <span key={value}><button ref={value === 1 ? firstStarRef : undefined} type="button" className={rating === value ? "primary-btn" : "outline-btn"} onClick={() => setRating(value)} aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value}>&#9733;</button>{" "}</span>)}</div>
              <label htmlFor="account-review-text">Tell us about your experience</label>
              <textarea id="account-review-text" required maxLength={3000} rows={4} value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Share what you liked about your safari" />
              {reviewError && <div className="notice error" role="alert">{reviewError}</div>}
              <div><button className="outline-btn" type="button" onClick={closeReview} disabled={reviewBusy}>Cancel</button>{" "}<button className="primary-btn" type="submit" disabled={reviewBusy || rating === null}>{reviewBusy ? "Sending…" : "Send"}</button></div>
            </form>}
        </section>
      </div>}
    </main>
  );
}
