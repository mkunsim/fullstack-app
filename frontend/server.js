
import express from "express";
import helmet from "helmet";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createSitemapMiddleware } from "./sitemap.mjs";
import { securityMiddleware, requestLogger } from "./security.mjs";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5173;
const BACKEND_URL = process.env.BACKEND_URL || "http://backend:8080";
const SITEMAP_BASE_URL =
  process.env.SITEMAP_BASE_URL || "https://msitupath.com";
const distPath = path.join(__dirname, "dist");
const shareImage = `${SITEMAP_BASE_URL}/media/safari-tours-banner.jpg`;
const safariToursShareImage = `${SITEMAP_BASE_URL}/media/safari-tours-banner.jpg`;
const safariCarsShareImage = `${SITEMAP_BASE_URL}/backend-media/pexels-van-poncha-2700528-35718022.jpg`;

const publicPages = {
  "/": {
    title: "Msitupath Safaris | Find your wild",
    description: "Explore East African safari tours and vehicle hire. Discover destinations, compare trips, and plan your next adventure with Msitupath Safaris.",
    image: shareImage,
    imageAlt: "Guests dining at a safari lodge overlooking elephants at sunset",
  },
  "/safari-tours": {
    title: "Safari Tours in East Africa | Msitupath Safaris",
    description: "Explore East African safari tours, destinations, trip lengths, and upcoming departures with Msitupath Safaris.",
    image: safariToursShareImage,
    imageAlt: "Safari tour wildlife and landscapes in East Africa",
  },
  "/safari-cars": {
    title: "Safari Vehicle Hire in East Africa | Msitupath Safaris",
    description: "Compare safari vehicles for hire across East Africa, including passenger capacity, destinations, and daily rates.",
    image: safariCarsShareImage,
    imageAlt: "Safari vehicle available for hire in East Africa",
  },
};

function escapeHtml(value) {
  return value.replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character]);
}

function renderPageMetadata(html, pathname) {
  const page = publicPages[pathname.replace(/\/+$/, "") || "/"];
  if (!page) return html;

  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const image = escapeHtml(page.image);
  const imageAlt = escapeHtml(page.imageAlt);
  const canonical = `${SITEMAP_BASE_URL}${pathname.replace(/\/+$/, "") || "/"}`;
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*("\s*\/?>)/, `$1${description}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*("\s*\/?>)/, `$1${title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*("\s*\/?>)/, `$1${description}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*("\s*\/?>)/, `$1${canonical}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*("\s*\/?>)/, `$1${canonical}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*("\s*\/?>)/, `$1${image}$2`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*("\s*\/?>)/, `$1${imageAlt}$2`);
}

async function serveSpaPage(req, res, next) {
  try {
    const html = await readFile(path.join(distPath, "index.html"), "utf8");
    res.type("html").send(renderPageMetadata(html, req.path));
  } catch (error) {
    next(error);
  }
}

// --------------------------------------------------
// 1. Basic security
// --------------------------------------------------

app.disable("x-powered-by");

// Security headers.
// CSP is disabled here initially to avoid breaking
// existing React scripts and external resources.
// Configure a restrictive CSP separately.
app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

// --------------------------------------------------
// 1. Block malicious requests
// --------------------------------------------------
app.use(securityMiddleware);

// Log requests only after they pass the sensitive-path filter. Use the socket
// peer address unless Express is configured with a trusted proxy.
app.use(requestLogger);

// Forward API requests to Spring Boot
app.use(
  createProxyMiddleware("/backend-media", {
    target: BACKEND_URL,
    changeOrigin: true
  })
);

app.use(
  "/api",
  createProxyMiddleware({
    target: BACKEND_URL,
    changeOrigin: true,
    ws: true
  })
);

app.get(
  "/sitemap.xml",
  createSitemapMiddleware( BACKEND_URL, SITEMAP_BASE_URL )
);

app.get("/", serveSpaPage);

// Serve React production files
app.use(express.static(distPath));

// Support browser page navigation without returning the app shell for
// arbitrary probes, missing assets, or clients that did not ask for HTML.
app.get(/.*/, (req, res, next) => {
  const accept = req.get("accept") || "";
  if (req.accepts("html") && /(?:^|,)\s*text\/html(?:\s*;[^,]*)?(?:,|$)/i.test(accept)) {
    return serveSpaPage(req, res, next);
  }

  res.status(404).end();
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Safari Tours running on port ${PORT}`);
  console.log(`Backend proxy: ${BACKEND_URL}`);
  console.log(`Sitemap URL: ${SITEMAP_BASE_URL}/sitemap.xml`);
});
