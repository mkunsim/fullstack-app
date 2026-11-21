
import crypto from "node:crypto";
import { isIP } from "node:net";

// Obvious exploit and sensitive-file probes.
// Keep your existing blockedPatterns here if you already have a larger list.
const blockedPatterns = [
  /(^|\/)\.env(?:$|\/)/i,
  /(^|\/)\.git(?:$|\/)/i,
  /\/wp-admin(?:\/|$)/i,
  /\/wp-login\.php/i,
  /\/xmlrpc\.php/i,
  /\/phpmyadmin(?:\/|$)/i,
  /\/server-status(?:\/|$)/i,
  /\/etc\/passwd/i,
  /\/proc\/self/i,
  /\.(?:sql|bak|backup|old|orig|swp)(?:$|\?)/i,
  /(?:^|\/)(?:id_rsa|authorized_keys)(?:$|\/)/i,
  /\/\.aws(?:\/|$)/i,
];

const maliciousUserAgents =
  /sqlmap|nikto|nmap|masscan|zgrab|gobuster|dirbuster|wpscan/i;

function isMalicious(req) {
  const path = req.originalUrl || req.url || "";

  // Reject malformed URL encoding.
  try {
    decodeURIComponent(path);
  } catch {
    return true;
  }

  if (blockedPatterns.some((pattern) => pattern.test(path))) {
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

function formatUserAgent(userAgent) {
  if (!userAgent || userAgent === "unknown") {
    return userAgent || "unknown";
  }

  // Check Edge and other Chromium browsers before Chrome, whose token they
  // also include for compatibility.
  const browsers = [
    [/\bEdgA?\/([\d.]+)/i, "Microsoft Edge"],
    [/\bEdgiOS\/([\d.]+)/i, "Microsoft Edge"],
    [/\bOPR\/([\d.]+)/i, "Opera"],
    [/\bOpera(?:\/[\d.]*)?/i, "Opera"],
    [/\bSamsungBrowser\/([\d.]+)/i, "Samsung Internet"],
    [/\b(?:CriOS)\/([\d.]+)/i, "Google Chrome"],
    [/\bChrome\/([\d.]+)/i, "Google Chrome"],
    [/\bChromium\/([\d.]+)/i, "Chromium"],
    [/\bFxiOS\/([\d.]+)/i, "Firefox"],
    [/\bFirefox\/([\d.]+)/i, "Firefox"],
    [/\bVersion\/([\d.]+).*\bSafari\//i, "Safari"],
  ];

  for (const [pattern, name] of browsers) {
    const match = userAgent.match(pattern);
    if (match) {
      const version = match[1]?.split(".")[0];
      return version ? `${name} ${version}` : name;
    }
  }

  const bot = userAgent.match(/\b([\w-]*bot)\/([\d.]+)/i);
  if (bot) {
    return `${bot[1]} ${bot[2]}`;
  }

  return "Unknown browser";
}

export function requestLogger(req, res, next) {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();

  res.setHeader("X-Request-ID", requestId);

  res.on("finish", () => {
    const timestamp = new Date().toISOString();
    // The frontend is reached through Cloudflare Tunnel in production. Only
    // trust this header when the published origin port is restricted to localhost.
    const cloudflareIp = req.get("cf-connecting-ip")?.trim();
    const clientIp = cloudflareIp && isIP(cloudflareIp) ? cloudflareIp : req.ip;
    const duration = Date.now() - startedAt;

    console.log(
      JSON.stringify({
        ip: clientIp,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: duration,
        timestamp,
        userAgent: formatUserAgent(req.get("user-agent") || "unknown"),
      })
    );
  });

  next();
}
