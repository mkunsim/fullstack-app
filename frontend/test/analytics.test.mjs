import test from "node:test";
import assert from "node:assert/strict";
import { createSiteEventMetadata, recordSiteEvent } from "../src/analytics.ts";

test("site event metadata keeps first-touch Facebook attribution in memory", (t) => {
  const previousWindow = globalThis.window;
  globalThis.window = {
    crypto: { randomUUID: () => "11111111-1111-4111-8111-111111111111" },
    location: { origin: "https://example.com", hostname: "example.com" },
    navigator: { language: "en-GB" },
  };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });

  const landingMetadata = createSiteEventMetadata(
    "https://example.com/?utm_source=facebook&utm_medium=social&utm_campaign=launch",
  );
  const nextPageMetadata = createSiteEventMetadata("https://example.com/safari-tours");

  assert.equal(landingMetadata?.source, "facebook");
  assert.equal(landingMetadata?.medium, "social");
  assert.equal(landingMetadata?.attributionMethod, "utm");
  assert.equal("utmCampaign" in landingMetadata, false);
  assert.equal(nextPageMetadata?.source, "facebook");
  assert.equal(nextPageMetadata?.sessionId, landingMetadata?.sessionId);
});

test("event payload contains attribution and event details without using device storage", async (t) => {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  let requestUrl = "";
  let requestBody = "";

  globalThis.window = {
    crypto: { randomUUID: () => "11111111-1111-4111-8111-111111111111" },
    location: {
      origin: "https://example.com",
      hostname: "example.com",
      href: "https://example.com/?fbclid=opaque",
    },
    navigator: { language: "en-GB" },
  };
  globalThis.fetch = async (url, init) => {
    requestUrl = String(url);
    requestBody = String(init.body);
    return { ok: true, json: async () => ({ totalPageViews: 1 }) };
  };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    globalThis.fetch = previousFetch;
  });

  await recordSiteEvent("whatsapp_click", "/", "WhatsApp");

  assert.equal(requestUrl, "/api/events");
  const payload = JSON.parse(requestBody);
  assert.equal(payload.eventType, "whatsapp_click");
  assert.equal(payload.pagePath, "/");
  assert.equal(payload.target, "WhatsApp");
  assert.match(payload.attribution.sessionId, /^[0-9a-f-]{36}$/i);
  assert.equal(payload.attribution.source, "facebook");
  assert.equal(payload.attribution.medium, "social");
  assert.equal(payload.attribution.attributionMethod, "utm");
  assert.equal(payload.attribution.language, "en-GB");
});
