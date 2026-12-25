import { CheckCircle2, Compass, Users, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Breadcrumbs from "./Breadcrumbs";
import CalendarPicker from "./CalendarPicker";
import EnquiryForm from "./EnquiryForm";
import type { SafariCar } from "../types";
import { trackSiteEvent } from "../analytics";

export interface CarReservation {
  carId: number;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  dropoffLocation: string;
  passengers: number;
  guideIncluded: boolean;
  fullName: string;
  email: string;
}

interface CarDetailsPageProps {
  cars: SafariCar[];
  loading: boolean;
  onBook: (reservation: CarReservation) => Promise<void>;
}

export default function CarDetailsPage({ cars, loading, onBook }: CarDetailsPageProps) {
  const { carId } = useParams();
  const car = cars.find((item) => item.id === Number(carId));
  const [reservation, setReservation] = useState<CarReservation>({
    carId: Number(carId),
    startDate: "",
    endDate: "",
    pickupLocation: "",
    dropoffLocation: "",
    passengers: 1,
    guideIncluded: false,
    fullName: "",
    email: "",
  });
  const [busy, setBusy] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const bookingStartTracked = useRef(false);

  useEffect(() => {
    bookingStartTracked.current = false;
  }, [carId]);

  if (loading) return <main className="detail-page"><p className="loading">Loading vehicle…</p></main>;
  if (!car) return <main className="detail-page"><h1>Vehicle not found</h1><Link to="/safari-cars">Back to safari cars</Link></main>;
  const selectedCar = car;

  function trackBookingStart() {
    if (bookingStartTracked.current) return;
    bookingStartTracked.current = true;
    trackSiteEvent("booking_started", window.location.pathname, selectedCar.name);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await onBook({ ...reservation, carId: selectedCar.id });
      setBookingConfirmed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="detail-page">
      <div className="detail-layout">
        <div className="detail-content">
          <img className="detail-image" src={car.imageUrl} alt={car.name} loading="eager" />
          <div className="location"><Compass size={14} />{car.destination}</div>
          <h1>{car.name}</h1>
          <p>{car.description}</p>
          <div className="detail-facts"><span><Users size={16} />Up to {car.passengerCapacity} passengers</span><strong>${car.dailyRateUsd} <small>per day</small></strong></div>
          <p className="car-inclusion"><CheckCircle2 size={14} /> Professional driver included</p>
        </div>
        <Breadcrumbs />
        <section className="panel detail-booking">
          <h2>Request a vehicle</h2>
          <form className="stack-form" onFocusCapture={trackBookingStart} onSubmit={(event) => void submit(event)}>
            <div className="form-row">
              <CalendarPicker label="Pick-up date" value={reservation.startDate} onChange={(v) => setReservation({ ...reservation, startDate: v })} min={new Date().toISOString().slice(0, 10)} required />
              <CalendarPicker label="Drop-off date" value={reservation.endDate} onChange={(v) => setReservation({ ...reservation, endDate: v })} min={reservation.startDate || new Date().toISOString().slice(0, 10)} required />
            </div>
            <div className="form-row">
              <label>Pick-up location<input required maxLength={180} value={reservation.pickupLocation} onChange={(event) => setReservation({ ...reservation, pickupLocation: event.target.value })} /></label>
              <label>Drop-off location<input required maxLength={180} value={reservation.dropoffLocation} onChange={(event) => setReservation({ ...reservation, dropoffLocation: event.target.value })} /></label>
            </div>
            <label>Passengers<input required type="number" min={1} max={car.passengerCapacity} value={reservation.passengers} onChange={(event) => setReservation({ ...reservation, passengers: Number(event.target.value) })} /></label>
            <label className="checkbox-label"><input type="checkbox" checked={reservation.guideIncluded} onChange={(event) => setReservation({ ...reservation, guideIncluded: event.target.checked })} /> Add a safari guide (${car.guideDailyRateUsd}/day)</label>
            <label>Full name<input required maxLength={120} value={reservation.fullName} onChange={(event) => setReservation({ ...reservation, fullName: event.target.value })} /></label>
            <label>Email<input required type="email" maxLength={254} value={reservation.email} onChange={(event) => setReservation({ ...reservation, email: event.target.value })} /></label>
            <p className="booking-contact-note">Mwanza (Tours) and Chiku (Driver): their email addresses and phone numbers will be available after the booking is made.</p>
            <div className="kes-note">
              <strong>Pay in KES:</strong> Prices are shown in USD per day. Payment is processed in Kenyan Shillings (KES) via Paystack at the current exchange rate when you confirm your booking.
            </div>
            <div className="booking-process">
              <div className="booking-process-step">
                <div className="booking-process-step-number">1</div>
                <div className="booking-process-step-title">Choose dates &amp; location</div>
                <div className="booking-process-step-desc">Select pick-up and drop-off details</div>
              </div>
              <div className="booking-process-step">
                <div className="booking-process-step-number">2</div>
                <div className="booking-process-step-title">Request vehicle</div>
                <div className="booking-process-step-desc">We send your request to our operator</div>
              </div>
              <div className="booking-process-step">
                <div className="booking-process-step-number">3</div>
                <div className="booking-process-step-title">Operator confirms</div>
                <div className="booking-process-step-desc">You&rsquo;ll hear back within 24 hours</div>
              </div>
              <div className="booking-process-step">
                <div className="booking-process-step-number">4</div>
                <div className="booking-process-step-title">Pay online</div>
                <div className="booking-process-step-desc">Secure KES payment via Paystack</div>
              </div>
            </div>
            <div className="operator-contact-note">
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <Phone size={14} style={{ flex: "0 0 auto", color: "var(--color-gold-dark)" }} />
                <div>
                  <strong>Questions before booking?</strong>
                  <p style={{ margin: "2px 0 0" }}>Call <a href="tel:+254722373721" style={{ color: "var(--color-gold-dark)", textDecoration: "underline" }}>Mwanza (+254 722 373 721)</a> or <a href="tel:+254720810062" style={{ color: "var(--color-gold-dark)", textDecoration: "underline" }}>Chiku (+254 720 810 062)</a>. You can also <a href="mailto:mmukunga@gmail.com" style={{ color: "var(--color-gold-dark)", textDecoration: "underline" }}>email Anne</a>.</p>
                </div>
              </div>
            </div>
            <button className="primary-btn" type="submit" disabled={busy}>{busy ? "Sending request…" : "Request vehicle"}</button>
            {bookingConfirmed && <div className="email-confirmation-note">
              <strong>Confirmation sent.</strong> We&rsquo;ve emailed your booking details to {reservation.email}. Our team will contact you within 24 hours to confirm availability. You can also reach us on WhatsApp anytime.
            </div>}
          </form>
          <EnquiryForm itemType="VEHICLE" itemName={car.name} />
        </section>
      </div>
    </main>
  );
}
