import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { requestLogger, securityMiddleware } from "../src/security.mjs";

function completeRequest(userAgent, statusCode, t) {
  const logged = [];
  t.mock.method(console, "log", (line) => logged.push(JSON.parse(line)));

  const req = {
    get: (name) => name === "user-agent" ? userAgent : undefined,
    ip: "127.0.0.1",
    method: "GET",
    originalUrl: "/missing",
  };
  const res = new EventEmitter();
  res.statusCode = statusCode;

  requestLogger(req, res, () => {});
  res.emit("finish");

  return logged;
}

test("request logger omits 404 responses even when the user agent impersonates a browser", (t) => {
  assert.deepEqual(
    completeRequest("Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36", 404, t),
    [],
  );
});

test("request logger omits known crawlers without a bot suffix", (t) => {
  assert.deepEqual(
    completeRequest("Mozilla/5.0 (compatible; GoogleOther)", 200, t),
    [],
  );
});

test("good crawlers pass security checks and are not logged", (t) => {
  const userAgent = "Mozilla/5.0 (compatible; Googlebot/2.1)";
  const req = {
    get: (name) => name === "user-agent" ? userAgent : undefined,
    originalUrl: "/",
  };
  let passedSecurity = false;

  securityMiddleware(req, {}, () => {
    passedSecurity = true;
  });

  assert.equal(passedSecurity, true);
  assert.deepEqual(completeRequest(userAgent, 200, t), []);
});

test("request logger retains successful requests from regular browsers", (t) => {
  const logged = completeRequest("Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36", 200, t);

  assert.equal(logged.length, 1);
  assert.equal(logged[0].status, 200);
  assert.equal(logged[0].userAgent, "Google Chrome 131");
});
