// A stand-in for the Dawarly API, for Playwright only. It follows the API's
// contract (Backend specs B02, B03, B05) closely enough to drive the
// Frontend's server-side guards, which page.route cannot intercept.
//
// Phones: one ending in 1111 owns a shop; any other is a buyer.
// Codes: 123456 signs in; 999999 is "locked"; anything else is wrong.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 4010);
const ORIGIN = process.env.MOCK_API_ORIGIN ?? "http://localhost:3100";
const sessions = new Map(); // token -> phone

const user = (phone) => ({ id: `u-${phone}`, phone, displayName: null, locale: "en", createdAt: "2026-12-14T00:00:00.000Z" });
const error = (code) => ({ code, message: code, requestId: "mock" });

function cookies(req) {
  return Object.fromEntries(
    (req.headers.cookie ?? "").split(";").map((c) => c.trim().split("=")).filter(([k]) => k),
  );
}

function send(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    "Content-Type": "application/json",
    ...extraHeaders,
  });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

const clear = ["dawarly_at=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"];

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET,POST",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const token = cookies(req).dawarly_at;
  const phone = token ? sessions.get(token) : undefined;
  const route = `${req.method} ${new URL(req.url, "http://x").pathname}`;

  switch (route) {
    case "GET /health":
      return send(res, 200, { status: "ok" });
    case "POST /v1/auth/otp/request":
      return send(res, 202, { expiresInSeconds: 300, resendAfterSeconds: 60 });
    case "POST /v1/auth/otp/verify": {
      if (body.code === "999999") return send(res, 429, error("OTP_LOCKED"));
      if (body.code !== "123456") return send(res, 400, error("OTP_INVALID"));
      const issued = `tok-${Math.random().toString(36).slice(2)}`;
      sessions.set(issued, body.phone);
      return send(res, 200, { user: user(body.phone), isNewUser: false }, {
        "Set-Cookie": [`dawarly_at=${issued}; Path=/; HttpOnly; SameSite=Lax`],
      });
    }
    case "POST /v1/auth/refresh":
      return send(res, 401, error("UNAUTHENTICATED"), { "Set-Cookie": clear });
    case "POST /v1/auth/logout":
      if (token) sessions.delete(token);
      return send(res, 204, undefined, { "Set-Cookie": clear });
    case "POST /v1/auth/logout-all":
      if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
      for (const [key, value] of sessions) if (value === phone) sessions.delete(key);
      return send(res, 204, undefined, { "Set-Cookie": clear });
    case "GET /v1/auth/me":
      return phone ? send(res, 200, { user: user(phone) }) : send(res, 401, error("UNAUTHENTICATED"));
    case "GET /v1/me/organizations": {
      if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
      const items = phone.endsWith("1111")
        ? [{ id: "o1", type: "parts_shop", name: "El Nour Parts", phone: "+2035551234", verificationStatus: "pending", createdAt: "2026-12-14T00:00:00.000Z", role: "owner", permissions: ["org.read"] }]
        : [];
      return send(res, 200, { items });
    }
    case "POST /v1/leads":
      return send(res, 202, { status: "received" });
    default:
      return send(res, 404, error("NOT_FOUND"));
  }
}).listen(PORT, () => console.log(`mock API on ${PORT}`));
