import { useEffect, useState } from "react";
import { adminSiteEvents, type AdminSiteEvent } from "../api";

function display(value: string | null) {
  return value?.trim() || "—";
}

export default function AdminSiteEventsPanel() {
  const [events, setEvents] = useState<AdminSiteEvent[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void adminSiteEvents().then((rows) => {
      if (active) setEvents(rows);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load site events.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <section className="panel table-panel admin-site-events" aria-labelledby="admin-site-events-title">
      <div className="section-head">
        <div><h3 id="admin-site-events-title">Recent site events</h3><p>Latest 50 rows from <code>site_events</code></p></div>
      </div>
      {loading && <p role="status">Loading site events…</p>}
      {error && <p className="notice" role="alert">{error}</p>}
      {!loading && !error && (events.length ? <div className="table-scroll">
        <table>
          <thead><tr><th>Time</th><th>Event</th><th>Page</th><th>Target</th><th>Source / medium</th><th>Device</th><th>Location</th></tr></thead>
          <tbody>{events.map((event, index) => <tr key={`${event.occurredAt}-${event.eventType}-${index}`}>
            <td>{new Date(event.occurredAt).toLocaleString()}</td>
            <td>{event.eventType}</td>
            <td>{event.pagePath}</td>
            <td>{display(event.target)}</td>
            <td>{[event.source, event.medium].filter(Boolean).join(" / ") || "—"}</td>
            <td>{display(event.deviceCategory)}</td>
            <td>{[event.city, event.countryCode].filter(Boolean).join(", ") || "—"}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No site events have been recorded.</p>)}
    </section>
  );
}
