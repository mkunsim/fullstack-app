let inMemorySessionId: string | undefined;
let inMemoryAttribution: SessionAttribution | undefined;

export interface SiteEventMetadata {
  sessionId: string;
  source: string;
  medium: string;
  attributionMethod: string;
  referrerHost?: string;
  language?: string;
}

export type MarketingAttribution = Omit<SiteEventMetadata, "language">;
export type SiteEventType = "page_view" | "click" | "booking_completed" | "vehicle_booking_completed"
  | "enquiry_submitted" | "review_submitted" | "sign_in_completed" | "payment_completed"
  | "tour_view" | "whatsapp_click" | "booking_started" | "booking_submitted"
  | "vehicle_booking_submitted";

type SessionAttribution = Pick<SiteEventMetadata,
  "source" | "medium" | "attributionMethod" | "referrerHost"
>;

const API = typeof import.meta.env === "undefined"
  ? "/api"
  : import.meta.env.VITE_API_URL ?? "/api";

export function removeLegacyAnalyticsStorage() {
  if (typeof window === "undefined") return;
  try {
    for (const key of ["msitupath_analytics_consent", "msitupath_ga4_consent", "msitupath_analytics_session", "msitupath_visitor_id"]) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage may be disabled; analytics does not depend on it.
  }

  const hostname = window.location.hostname;
  const rootDomain = hostname.split(".").length > 1 ? `.${hostname.split(".").slice(-2).join(".")}` : null;
  const names = document.cookie.split(";").map((cookie) => cookie.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${hostname}; SameSite=Lax`;
    if (rootDomain) document.cookie = `${name}=; Max-Age=0; path=/; domain=${rootDomain}; SameSite=Lax`;
  }
}

function getReferrerHost(referrer: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host === window.location.hostname.toLowerCase() ? undefined : host.slice(0, 255);
  } catch {
    return undefined;
  }
}

function inferAttribution(
  parameters: URLSearchParams,
  referrerHost: string | undefined,
): SessionAttribution {
  const utmSource = parameters.get("utm_source")?.trim().slice(0, 200) || undefined;
  const utmMedium = parameters.get("utm_medium")?.trim().slice(0, 200) || undefined;

  if (utmSource) {
    return {
      source: utmSource.toLowerCase(),
      medium: utmMedium?.toLowerCase() || "unclassified",
      attributionMethod: "utm",
      referrerHost,
    };
  }

  if (parameters.has("fbclid")) {
    return {
      source: "facebook",
      medium: "social",
      attributionMethod: "click_id",
      referrerHost,
    };
  }

  if (parameters.has("gclid") || parameters.has("gbraid") || parameters.has("wbraid")) {
    return {
      source: "google",
      medium: "cpc",
      attributionMethod: "click_id",
      referrerHost,
    };
  }

  const hostParts = referrerHost?.split(".") ?? [];
  if (hostParts.includes("google")) {
    return { source: "google", medium: "organic", attributionMethod: "referrer", referrerHost };
  }
  if (hostParts.includes("facebook") || hostParts.includes("fb")) {
    return { source: "facebook", medium: "social", attributionMethod: "referrer", referrerHost };
  }
  if (hostParts.includes("bing") || hostParts.includes("duckduckgo") || hostParts.includes("yahoo")) {
    return { source: hostParts.includes("bing") ? "bing" : hostParts.includes("yahoo") ? "yahoo" : "duckduckgo",
      medium: "organic", attributionMethod: "referrer", referrerHost };
  }
  if (referrerHost) {
    return { source: referrerHost, medium: "referral", attributionMethod: "referrer", referrerHost };
  }
  return { source: "direct", medium: "none", attributionMethod: "direct" };
}

function getSessionAttribution(pageLocation: string, referrer: string): SessionAttribution {
  if (inMemoryAttribution) return inMemoryAttribution;
  const parameters = new URL(pageLocation, window.location.origin).searchParams;
  const referrerHost = getReferrerHost(referrer);
  inMemoryAttribution = inferAttribution(parameters, referrerHost);
  return inMemoryAttribution;
}

export function createSiteEventMetadata(
  pageLocation: string,
  referrer = typeof document === "undefined" ? "" : document.referrer,
): SiteEventMetadata | null {
  if (typeof window === "undefined") return null;
  inMemorySessionId ??= window.crypto.randomUUID();
  const metadata: SiteEventMetadata = {
    sessionId: inMemorySessionId,
    ...getSessionAttribution(pageLocation, referrer),
    language: window.navigator.language.slice(0, 35) || undefined,
  };

  return metadata;
}

export function getMarketingAttribution(): MarketingAttribution | null {
  if (typeof window === "undefined") return null;
  const metadata = createSiteEventMetadata(window.location.href);
  if (!metadata) return null;
  const { language: _language, ...attribution } = metadata;
  return attribution;
}

export async function recordSiteEvent(
  eventType: SiteEventType,
  pagePath: string,
  target?: string,
): Promise<{ totalPageViews: number }> {
  const attribution = createSiteEventMetadata(window.location.href);
  if (!attribution) throw new Error("Site events can only be recorded in a browser.");

  const response = await fetch(`${API}/events`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, pagePath, target, attribution }),
  });
  if (!response.ok) {
    throw new Error(`Could not record ${eventType} site event (${response.status}).`);
  }
  return response.json() as Promise<{ totalPageViews: number }>;
}

export function trackSiteEvent(eventType: SiteEventType, pagePath: string, target?: string): void {
  void recordSiteEvent(eventType, pagePath, target).catch((reason: unknown) => {
    console.warn(`Could not record ${eventType} site event`, reason);
  });
}

