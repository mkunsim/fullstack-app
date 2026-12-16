import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { requestLogger, securityMiddleware } from "../src/security.mjs";

function completeRequest({ userAgent, statusCode, path = "/", accept = "text/html", method = "GET" }, t) {
  const logged = [];
  t.mock.method(console, "log", (line) => logged.push(JSON.parse(line)));

  const req = {
    get: (name) => ({
      "user-agent": userAgent,
      accept,
      "cf-connecting-ip": undefined,
    })[name],
    ip: "127.0.0.1",
    method,
    originalUrl: path,
  };
  const res = new EventEmitter();
  res.statusCode = statusCode;

  requestLogger(req, res, () => {});
  res.emit("finish");
  return logged;
}

test("request logger keeps valid page navigations with browser labels", (t) => {
  const userAgent = "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36";
  const logged = completeRequest({
    userAgent,
    statusCode: 200,
    path: "/safari-tours/12?utm_source=facebook",
  }, t);

  assert.equal(logged.length, 1);
  assert.equal(logged[0].path, "/safari-tours/12");
  assert.equal(logged[0].status, 200);
  assert.equal(logged[0].userAgent, "Chrome 131");
});

test("request logger summarizes mobile user agents", (t) => {
  const logged = completeRequest({
    userAgent: "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36",
    statusCode: 200,
  }, t);

  assert.equal(logged[0].userAgent, "Android 14; Chrome 136; mobile");
});

test("request logger records site event POST requests", (t) => {
  const logged = completeRequest({
    userAgent: "Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36",
    statusCode: 202,
    path: "/api/events",
    accept: "application/json",
    method: "POST",
  }, t);

  assert.equal(logged.length, 1);
  assert.equal(logged[0].path, "/api/events");
  assert.equal(logged[0].method, "POST");
  assert.equal(logged[0].status, 202);
});

test("page trails do not filter crawlers by user agent", (t) => {
  const userAgent = "Mozilla/5.0 (compatible; Googlebot/2.1)";
  const req = {
    get: (name) => name === "user-agent" ? userAgent : undefined,
    originalUrl: "/",
  };
  let passedSecurity = false;
  securityMiddleware(req, {}, () => { passedSecurity = true; });

  assert.equal(passedSecurity, true);
  assert.equal(completeRequest({ userAgent, statusCode: 200 }, t).length, 1);
});

test("request logger skips static assets, API calls, and unknown SPA fallback paths", (t) => {
  assert.deepEqual(completeRequest({ statusCode: 200, path: "/assets/index.js", accept: "*/*" }, t), []);
  assert.deepEqual(completeRequest({ statusCode: 200, path: "/api/tours" }, t), []);
  assert.deepEqual(completeRequest({ statusCode: 200, path: "/config.yaml" }, t), []);
});

test("request logger records server failures even outside page routes", (t) => {
  const logged = completeRequest({ statusCode: 502, path: "/api/tours", accept: "application/json" }, t);
  assert.equal(logged.length, 1);
  assert.equal(logged[0].path, "/api/tours");
  assert.equal(logged[0].status, 502);
});

test("security middleware still blocks sensitive path probes", () => {
  const req = {
    get: () => undefined,
    originalUrl: "/.env.production",
  };
  let responseStatus;
  securityMiddleware(req, { status: (status) => ({ end: () => { responseStatus = status; } }) }, () => {
    assert.fail("blocked request should not continue");
  });
  assert.equal(responseStatus, 404);
});
