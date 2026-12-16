const MEASUREMENT_ID = "G-XRW6GQDFYZ";
const CONSENT_KEY = "msitupath_analytics_consent";
const VISITOR_ID_KEY = "msitupath_visitor_id";
const SESSION_KEY = "msitupath_analytics_session";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const VISITOR_LIFETIME_MS = 13 * 30 * 24 * 60 * 60 * 1000;

const deniedConsent = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

declare global {
  interface Window {
    dataLayer?: unknown[][];
    gtag?: (...args: unknown[]) => void;
    msitupathGa4Configured?: boolean;
  }
}

export type AnalyticsConsent = "granted" | "denied" | null;

const campaignParameters = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_id",
  "utm_term",
  "utm_content",
];

export interface SiteEventMetadata {
  visitorId: string;
  sessionId: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  language?: string;
}

export function readAnalyticsConsent(): AnalyticsConsent {
  if (typeof window === "undefined") return null;
  const consent = window.localStorage.getItem(CONSENT_KEY);
  return consent === "granted" || consent === "denied" ? consent : null;
}

export function storeAnalyticsConsent(consent: Exclude<AnalyticsConsent, null>) {
  window.localStorage.setItem(CONSENT_KEY, consent);
  window.localStorage.removeItem("msitupath_ga4_consent");
  if (consent === "denied") clearSiteAnalyticsIds();
}

function clearSiteAnalyticsIds() {
  window.localStorage.removeItem(VISITOR_ID_KEY);
  window.localStorage.removeItem(SESSION_KEY);
}

function getVisitorId(now: number): string {
  try {
    const stored = window.localStorage.getItem(VISITOR_ID_KEY);
    if (stored) {
      const value = JSON.parse(stored) as { id?: string; expiresAt?: number };
      if (value.id && value.expiresAt && value.expiresAt > now) return value.id;
    }

    const id = window.crypto.randomUUID();
    window.localStorage.setItem(
      VISITOR_ID_KEY,
      JSON.stringify({ id, expiresAt: now + VISITOR_LIFETIME_MS }),
    );
    return id;
  } catch {
    return window.crypto.randomUUID();
  }
}

function getSessionId(now: number): string {
  try {
    const stored = window.localStorage.getItem(SESSION_KEY);
    if (stored) {
      const value = JSON.parse(stored) as { id?: string; lastActivityAt?: number };
      if (value.id && value.lastActivityAt && now - value.lastActivityAt < SESSION_TIMEOUT_MS) {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify({ ...value, lastActivityAt: now }));
        return value.id;
      }
    }

    const id = window.crypto.randomUUID();
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ id, lastActivityAt: now }));
    return id;
  } catch {
    return window.crypto.randomUUID();
  }
}

export function createSiteEventMetadata(
  pageLocation: string,
): SiteEventMetadata | null {
  if (typeof window === "undefined" || readAnalyticsConsent() !== "granted") return null;

  const parsedLocation = new URL(pageLocation, window.location.origin);
  const parameters = parsedLocation.searchParams;
  const metadata: SiteEventMetadata = {
    visitorId: getVisitorId(Date.now()),
    sessionId: getSessionId(Date.now()),
    language: window.navigator.language.slice(0, 35) || undefined,
  };

  const campaignFields: Array<[string, keyof SiteEventMetadata]> = [
    ["utm_source", "utmSource"],
    ["utm_medium", "utmMedium"],
    ["utm_campaign", "utmCampaign"],
  ];
  for (const [parameter, field] of campaignFields) {
    const value = parameters.get(parameter);
    if (value) metadata[field] = value.slice(0, 200);
  }

  return metadata;
}

export function enableGoogleAnalytics() {
  if (typeof window === "undefined") return;

  if (!window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = (...args) => {
      window.dataLayer?.push(args);
    };
  }

  if (window.msitupathGa4Configured) {
    window.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }

  window.gtag("consent", "default", deniedConsent);
  window.gtag("consent", "update", { analytics_storage: "granted" });
  window.gtag("js", new Date());
  window.gtag("config", MEASUREMENT_ID, { send_page_view: false });
  window.msitupathGa4Configured = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

export function buildAnalyticsPageLocation(pathname: string, search: string) {
  const pageUrl = new URL(pathname, window.location.origin);
  const receivedParameters = new URLSearchParams(search);
  const safeParameters = new URLSearchParams();

  for (const parameter of campaignParameters) {
    const value = receivedParameters.get(parameter);
    if (value) safeParameters.set(parameter, value);
  }

  pageUrl.search = safeParameters.toString();
  return pageUrl.href;
}

export function getAnalyticsPageReferrer(previousPageLocation: string | null) {
  if (previousPageLocation) return previousPageLocation;
  if (!document.referrer) return undefined;

  try {
    return new URL(document.referrer).origin;
  } catch {
    return undefined;
  }
}

export function trackAnalyticsPageView(pageLocation: string, pageReferrer?: string) {
  const parameters: Record<string, string> = {
    page_location: pageLocation,
    page_title: document.title,
  };
  if (pageReferrer) parameters.page_referrer = pageReferrer;
  window.gtag?.("event", "page_view", parameters);
}

export function disableGoogleAnalytics() {
  if (typeof window === "undefined") return;

  window.gtag?.("consent", "update", deniedConsent);
  clearSiteAnalyticsIds();

  const cookieNames = document.cookie
    .split(";")
    .map((cookie) => cookie.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  const hostname = window.location.hostname;
  const labels = hostname.split(".");
  const rootDomain = labels.length > 1 ? `.${labels.slice(-2).join(".")}` : null;

  for (const name of cookieNames) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${hostname}; SameSite=Lax`;
    if (rootDomain) {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${rootDomain}; SameSite=Lax`;
    }
  }
}
