import { MessageCircle, Mail, Phone, Clock, MapPin } from "lucide-react";

const WHATSAPP_URL =
  "https://wa.me/254113098156?text=" +
  encodeURIComponent("Hi, I'm interested in Msitupath safaris.");

export default function ContactPage() {
  return (
    <main className="detail-page contact-page">
      <div className="two-column-grid">
        <section className="panel contact-info">
          <span className="eyebrow dark">GET IN TOUCH</span>
          <h2>Have a question? We&rsquo;d love to hear from you.</h2>
          <p>
            Whether you&rsquo;re ready to book or just want to ask about a
            destination, our team is here to help. Reach us any time on
            WhatsApp or send us a message below.
          </p>
          <div className="contact-methods">
            <div className="contact-method">
              <div className="contact-method-icon">
                <MessageCircle size={18} />
              </div>
              <div>
                <strong>WhatsApp</strong>
                <p>Chat with us directly</p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-method-link"
                >
                  Open WhatsApp chat <span aria-hidden="true">&#8594;</span>
                </a>
              </div>
            </div>
            <div className="contact-method">
              <div className="contact-method-icon">
                <Phone size={18} />
              </div>
              <div>
                <strong>Kazi Moto (Tours)</strong>
                <p>Safari bookings &amp; enquiries</p>
                <a href="tel:+254113098156" className="contact-method-link">
                  +254 113 098 156
                </a>
              </div>
            </div>
            <div className="contact-method">
              <div className="contact-method-icon">
                <Phone size={18} />
              </div>
              <div>
                <strong>Car hire &amp; transport</strong>
                <a href="tel:+4741522386" className="contact-method-link">
                  +47 415 22 386
                </a>
              </div>
            </div>
            <div className="contact-method">
              <div className="contact-method-icon">
                <Mail size={18} />
              </div>
              <div>
                <strong>Admin &amp; general enquiries</strong>
                <a href="mailto:mkunsim@gmail.com" className="contact-method-link">
                  mkunsim@gmail.com
                </a>
              </div>
            </div>
            <div className="contact-method">
              <div className="contact-method-icon">
                <MapPin size={18} />
              </div>
              <div>
                <strong>Where we operate</strong>
                <p>Kenya · Tanzania · Uganda</p>
              </div>
            </div>
            <div className="contact-method">
              <div className="contact-method-icon">
                <Clock size={18} />
              </div>
              <div>
                <strong>Response time</strong>
                <p>We aim to reply within 24 hours</p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel contact-form-section">
          <span className="eyebrow dark">SEND A MESSAGE</span>
          <h2>Send us an enquiry</h2>
          <p>Ask about availability, pricing, or anything else before you book.</p>
          <form className="stack-form contact-form">
            <label>
              Your name
              <input
                required
                maxLength={120}
                placeholder="e.g. Jane Doe"
              />
            </label>
            <label>
              Your email
              <input
                required
                type="email"
                maxLength={254}
                placeholder="e.g. jane@example.com"
              />
            </label>
            <label>
              Subject
              <input
                required
                maxLength={120}
                placeholder="e.g. Safari booking question"
              />
            </label>
            <label>
              Your message
              <textarea
                required
                maxLength={3000}
                rows={5}
                placeholder="Tell us about your safari plans"
              />
            </label>
            <button className="primary-btn" type="submit">
              Send message
            </button>
          </form>
          <p className="contact-form-note">
            Messages go to our team&rsquo;s inbox. For urgent booking questions,
            WhatsApp is the fastest way to reach us.
          </p>
        </section>
      </div>
    </main>
  );
}