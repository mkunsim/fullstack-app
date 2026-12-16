
import { isIP } from "node:net";

// Obvious exploit and sensitive-file probes.
// Keep your existing blockedPatterns here if you already have a larger list.
const blockedPatterns = [
  // Environment files, VCS metadata, and common backup variants. Match the
  // whole path segment so variants such as .env.production are covered too.
  /(?:^|\/)\.env[^/]*(?:\/|$)/i,
  /(?:^|\/)\.git[^/]*(?:\/|$)/i,
  /(?:^|\/)\.svn(?:\/|$)/i,
  /(?:^|\/)\.hg(?:\/|$)/i,
  /\/wp-admin(?:\/|$)/i,
  /\/wp-login\.php/i,
  /\/wp-includes(?:\/|$)/i,
  /\/wp-content(?:\/|$)/i,
  /\/wp-json(?:\/|$)/i,
  /\/xmlrpc\.php/i,
  /\/phpmyadmin(?:\/|$)/i,
  /\/server-status(?:\.php)?(?:\/|$)/i,
  /\/etc\/passwd/i,
  /\/proc\/self/i,
  /\.(?:sql|bak|backup|old|orig|swp)(?:$|\?)/i,
  /(?:^|\/)(?:id_rsa|authorized_keys)(?:$|\/)/i,
  /\/\.aws(?:\/|$)/i,
];

const maliciousUserAgents =
  /sqlmap|nikto|nmap|masscan|zgrab|gobuster|dirbuster|wpscan/i;

const pagePaths = [
  /^\/$/,
  /^\/(?:safari-tours|safari-cars|account|admin)$/,
  /^\/safari-tours\/\d+$/,
  /^\/safari-cars\/\d+$/,
  /^\/payment\/callback$/,
  /^\/operator\/booking-action$/,
];

function isMalicious(req) {
  const requestUrl = req.originalUrl || req.url || "";
  let pathname;

  // Reject malformed URL encoding and inspect the decoded pathname, not the
  // query string, so encoded traversal and sensitive names are also caught.
  try {
    pathname = decodeURIComponent(new URL(requestUrl, "http://localhost").pathname);
  } catch {
    return true;
  }

  if (blockedPatterns.some((pattern) => pattern.test(pathname))) {
    return true;
  }

  const userAgent = req.get("user-agent") || "";

  if (maliciousUserAgents.test(userAgent)) {
    return true;
  }

  return false;
}

export function securityMiddleware(req, res, next) {
  if (isMalicious(req)) {
    // No individual log entry for blocked requests.
    return res.status(404).end();
  }

  next();
}

function isPageNavigation(req) {
  if (req.method !== "GET") return false;
  const accept = req.get("accept") || "";
  if (!/(?:^|,)\s*text\/html(?:\s*;[^,]*)?(?:,|$)/i.test(accept)) return false;

  try {
    const pathname = decodeURIComponent(new URL(req.originalUrl || req.url || "/", "http://localhost").pathname)
      .replace(/\/+$/, "") || "/";
    return pagePaths.some((pattern) => pattern.test(pathname));
  } catch {
    return false;
  }
}

function summarizeUserAgent(userAgent = "") {
  const platform = userAgent.match(/Android\s[\d.]+/i)?.[0]
    ?? (/(?:iPhone|iPad|iPod)/i.test(userAgent) ? "iOS" : undefined)
    ?? (userAgent.match(/Windows NT\s[\d.]+/i)?.[0].replace("Windows NT", "Windows") ?? undefined)
    ?? (userAgent.includes("Mac OS X") ? "macOS" : undefined)
    ?? (userAgent.includes("Linux") ? "Linux" : undefined);
  const browser = userAgent.match(/(?:EdgA?|EdgiOS|Edge)\/(\d+)/i)
    ? `Edge ${userAgent.match(/(?:EdgA?|EdgiOS|Edge)\/(\d+)/i)[1]}`
    : userAgent.match(/OPR\/(\d+)/i)
      ? `Opera ${userAgent.match(/OPR\/(\d+)/i)[1]}`
      : userAgent.match(/SamsungBrowser\/(\d+)/i)
        ? `Samsung Internet ${userAgent.match(/SamsungBrowser\/(\d+)/i)[1]}`
        : userAgent.match(/(?:Chrome|CriOS)\/(\d+)/i)
          ? `Chrome ${userAgent.match(/(?:Chrome|CriOS)\/(\d+)/i)[1]}`
          : userAgent.match(/(?:Firefox|FxiOS)\/(\d+)/i)
            ? `Firefox ${userAgent.match(/(?:Firefox|FxiOS)\/(\d+)/i)[1]}`
            : userAgent.match(/Version\/(\d+).*Safari/i)
              ? `Safari ${userAgent.match(/Version\/(\d+).*Safari/i)[1]}`
              : undefined;
  const device = /tablet|ipad/i.test(userAgent)
    ? "tablet"
    : /mobile|iphone|ipod|android/i.test(userAgent) ? "mobile" : undefined;
  const summary = [platform, browser, device].filter(Boolean).join("; ");
  return summary || userAgent.slice(0, 120);
}

export function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.on("finish", () => {
    // Keep page navigations, site event submissions, and all server failures.
    // Other API chatter and static assets add volume without helping diagnose
    // visits or event recording.
    const pathname = new URL(req.originalUrl || req.url || "/", "http://localhost").pathname;
    const isSiteEventSubmission = req.method === "POST" && pathname === "/api/events";
    if (res.statusCode < 500 && !isPageNavigation(req) && !isSiteEventSubmission) return;

    const timestamp = new Date().toISOString();
    // The frontend is reached through Cloudflare Tunnel in production. Only
    // trust this header when the published origin port is restricted to localhost.
    const cloudflareIp = req.get("cf-connecting-ip")?.trim();
    const clientIp = cloudflareIp && isIP(cloudflareIp) ? cloudflareIp : req.ip;
    const duration = Date.now() - startedAt;

    console.log(JSON.stringify({
      ip: clientIp,
      method: req.method,
      path: pathname,
      status: res.statusCode,
      userAgent: summarizeUserAgent(req.get("user-agent") || ""),
      durationMs: duration,
      timestamp,
    }));
  });

  next();
}
