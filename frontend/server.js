
import express from "express";
import helmet from "helmet";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createSitemapMiddleware } from "./sitemap.mjs";
import { securityMiddleware, requestLogger } from "./src/security.mjs";
import { renderPage } from "./dist/server/entry-server.js";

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
const heroImage = `${SITEMAP_BASE_URL}/media/Laikipia-safari-scaled.webp`;

const publicPages = {
  "/": {
    title: "Msitupath Safaris | Find your wild",
    description: "Explore East African safari tours and vehicle hire. Discover destinations, compare trips, and plan your next adventure with Msitupath Safaris.",
    image: heroImage,
    imageAlt: "Safari vehicle and guests among acacia trees in the Laikipia savanna at sunset",
    indexable: true,
  },
  "/safari-tours": {
    title: "Safari Tours in East Africa | Msitupath Safaris",
    description: "Explore East African safari tours, destinations, trip lengths, and upcoming departures with Msitupath Safaris.",
    image: safariToursShareImage,
    imageAlt: "Safari tour wildlife and landscapes in East Africa",
    indexable: true,
  },
  "/safari-cars": {
    title: "Safari Vehicle Hire in East Africa | Msitupath Safaris",
    description: "Compare safari vehicles for hire across East Africa, including passenger capacity, destinations, and daily rates.",
    image: safariCarsShareImage,
    imageAlt: "Safari vehicle available for hire in East Africa",
    indexable: true,
  },
  "/plan": {
    title: "Plan Your Safari | Msitupath Safaris",
    description: "Get safari recommendations based on your destination, travel dates, party size, and budget.",
    image: heroImage,
    imageAlt: "Safari vehicle and guests among acacia trees in the Laikipia savanna at sunset",
    indexable: true,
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

function replaceMetaValue(html, pattern, value) {
  const escapedValue = escapeHtml(value);
  return html.replace(pattern, (_match, prefix, suffix) => `${prefix}${escapedValue}${suffix}`);
}

function summarize(description) {
  const normalized = description.replace(/\s+/g, " ").trim();
  return normalized.length > 157 ? `${normalized.slice(0, 154).trimEnd()}...` : normalized;
}

function resolvePage(pathname, catalog) {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const knownPage = publicPages[normalizedPath];
  if (knownPage) return knownPage;

  const tourId = normalizedPath.match(/^\/safari-tours\/(\d+)$/)?.[1];
  if (tourId) {
    const tour = catalog?.tours.find((item) => item.id === Number(tourId));
    return tour
      ? {
          title: `${tour.name} in ${tour.destination} | Msitupath Safaris`,
          description: summarize(tour.description),
          image: shareImage,
          imageAlt: `${tour.name} safari in ${tour.destination}`,
          indexable: true,
        }
      : {
          title: "Safari Tours in East Africa | Msitupath Safaris",
          description: "Discover East African safari destinations and find a tour that suits your trip.",
          image: shareImage,
          imageAlt: "Safari tour wildlife and landscapes in East Africa",
          indexable: true,
        };
  }

  const carId = normalizedPath.match(/^\/safari-cars\/(\d+)$/)?.[1];
  if (carId) {
    const car = catalog?.cars.find((item) => item.id === Number(carId));
    return car
      ? {
          title: `${car.name} Hire in ${car.destination} | Msitupath Safaris`,
          description: summarize(car.description),
          image: safariCarsShareImage,
          imageAlt: `${car.name} available for hire in ${car.destination}`,
          indexable: true,
        }
      : {
          title: "Safari Vehicle Hire in East Africa | Msitupath Safaris",
          description: "Explore safari vehicles for hire across East Africa with Msitupath Safaris.",
          image: safariCarsShareImage,
          imageAlt: "Safari vehicle available for hire in East Africa",
          indexable: true,
        };
  }

  return {
    title: "Msitupath Safaris | Find your wild",
    description: "Explore East African safari tours and vehicle hire with Msitupath Safaris.",
    image: heroImage,
    imageAlt: "Safari vehicle and guests among acacia trees in the Laikipia savanna at sunset",
    indexable: false,
  };
}

function renderPageMetadata(html, pathname, catalog) {
  const page = resolvePage(pathname, catalog);

  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const image = escapeHtml(page.image);
  const imageAlt = escapeHtml(page.imageAlt);
  const canonical = `${SITEMAP_BASE_URL}${pathname.replace(/\/+$/, "") || "/"}`;
  const imagePath = new URL(page.image).pathname.toLowerCase();
  const imageType = imagePath.endsWith(".webp")
    ? "image/webp"
    : imagePath.endsWith(".avif")
      ? "image/avif"
      : imagePath.endsWith(".png")
        ? "image/png"
        : "image/jpeg";
  let result = html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${description}${suffix}`)
    .replace(/(<meta name="robots" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${page.indexable ? "index,follow" : "noindex,nofollow"}${suffix}`)
    .replace(/(<meta property="og:title" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${title}${suffix}`)
    .replace(/(<meta property="og:description" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${description}${suffix}`)
    .replace(/(<meta property="og:url" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${escapeHtml(canonical)}${suffix}`)
    .replace(/(<meta property="og:image" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${image}${suffix}`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*("\s*\/?>)/, (_match, prefix, suffix) => `${prefix}${imageAlt}${suffix}`);
  result = replaceMetaValue(
    result,
    /(<meta property="og:image:type" content=")[^"]*("\s*\/?>)/,
    imageType,
  );
  if (page.indexable) {
    result = result.replace(/(<link rel="canonical" href=")[^"]*("\s*\/?>)/, `$1${escapeHtml(canonical)}$2`);
  } else {
    result = result.replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/, "");
  }
  return result;
}

function isPrerenderablePath(pathname) {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  return normalizedPath === "/"
    || normalizedPath === "/plan"
    || normalizedPath === "/safari-tours"
    || normalizedPath === "/safari-cars"
    || /^\/safari-tours\/\d+$/.test(normalizedPath)
    || /^\/safari-cars\/\d+$/.test(normalizedPath);
}

async function loadCatalog() {
  const [tourResponse, carResponse] = await Promise.all([
    fetch(`${BACKEND_URL}/api/tours`, { signal: AbortSignal.timeout(10000) }),
    fetch(`${BACKEND_URL}/api/cars`, { signal: AbortSignal.timeout(10000) }),
  ]);
  if (!tourResponse.ok || !carResponse.ok) {
    throw new Error(`Catalog request failed (tours: ${tourResponse.status}, cars: ${carResponse.status})`);
  }

  const [tours, cars] = await Promise.all([tourResponse.json(), carResponse.json()]);
  if (!Array.isArray(tours) || !Array.isArray(cars)) {
    throw new TypeError("Catalog API returned an invalid response.");
  }
  return { tours, cars };
}

function serializeJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => ({
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    "\u2028": "\\u2028",
    "\u2029": "\\u2029",
  })[character]);
}

function injectPrerenderedPage(html, markup, catalog) {
  const initialCatalog = `<script id="initial-catalog" type="application/json">${serializeJson(catalog)}</script>`;
  return html.replace(
    '<div id="root"></div>',
    `<div id="root" data-ssr="true">${markup}</div>${initialCatalog}`,
  );
}

async function serveSpaPage(req, res, next) {
  try {
    let html = await readFile(path.join(distPath, "index.html"), "utf8");
    let catalog;
    if (isPrerenderablePath(req.path)) {
      try {
        catalog = await loadCatalog();
        const markup = renderPage(req.originalUrl, catalog);
        html = injectPrerenderedPage(html, markup, catalog);
      } catch (error) {
        console.error(`Could not pre-render ${req.path}; serving the client application instead.`, error);
      }
    }
    res.type("html").send(renderPageMetadata(html, req.path, catalog));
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
