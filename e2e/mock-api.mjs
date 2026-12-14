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
const garages = new Map(); // phone -> vehicles

const MAKES = [
  { id: "mk-toyota", vehicleType: "car", slug: "toyota", nameEn: "Toyota", nameAr: "تويوتا" },
  { id: "mk-hyundai", vehicleType: "car", slug: "hyundai", nameEn: "Hyundai", nameAr: "هيونداي" },
  { id: "mk-bajaj", vehicleType: "motorcycle", slug: "bajaj", nameEn: "Bajaj", nameAr: "باجاج" },
];
const MODELS = {
  "mk-toyota": [{ id: "md-corolla", makeId: "mk-toyota", slug: "corolla", nameEn: "Corolla", nameAr: "كورولا" }],
  "mk-hyundai": [{ id: "md-elantra", makeId: "mk-hyundai", slug: "elantra", nameEn: "Elantra", nameAr: "إلنترا" }],
  "mk-bajaj": [{ id: "md-boxer", makeId: "mk-bajaj", slug: "boxer", nameEn: "Boxer", nameAr: "بوكسر" }],
};
const variant = (id, en, ar, cc) => ({ id, slug: id, nameEn: en, nameAr: ar, engineCc: cc, fuel: "petrol", transmission: "manual" });
const GENERATIONS = {
  "md-corolla": [{ id: "g-corolla", modelId: "md-corolla", slug: "2014-2019", nameEn: "2014–2019", nameAr: "2014–2019", yearFrom: 2014, yearTo: 2019, bodyType: "sedan", variants: [variant("v-corolla-16", "1.6 L manual", "1.6 لتر مانيوال", 1600)] }],
  "md-elantra": [{ id: "g-elantra", modelId: "md-elantra", slug: "md-2011-2016", nameEn: "MD 2011–2016", nameAr: "MD 2011–2016", yearFrom: 2011, yearTo: 2016, bodyType: "sedan", variants: [] }],
  "md-boxer": [{ id: "g-boxer", modelId: "md-boxer", slug: "2009", nameEn: "2009–", nameAr: "2009–", yearFrom: 2009, yearTo: null, bodyType: "standard", variants: [variant("v-boxer-150", "150 cc", "150 سي سي", 150)] }],
};

function garageVehicle(input) {
  const generation = Object.values(GENERATIONS).flat().find((g) => g.id === input.generationId);
  if (!generation) return null;
  const model = Object.values(MODELS).flat().find((m) => m.id === generation.modelId);
  const make = MAKES.find((m) => m.id === model.makeId);
  const v = generation.variants.find((x) => x.id === input.variantId) ?? null;
  const pick = ({ id, nameEn, nameAr }) => ({ id, nameEn, nameAr });
  return {
    id: `uv-${Math.random().toString(36).slice(2)}`,
    vehicleType: make.vehicleType,
    make: pick(make),
    model: pick(model),
    generation: { ...pick(generation), yearFrom: generation.yearFrom, yearTo: generation.yearTo },
    variant: v && pick(v),
    year: input.year,
    nickname: null,
    plate: null,
    mileageKm: null,
    isActive: false,
    createdAt: new Date().toISOString(),
  };
}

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
      "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const token = cookies(req).dawarly_at;
  const phone = token ? sessions.get(token) : undefined;
  const url = new URL(req.url, "http://x");
  const route = `${req.method} ${url.pathname}`;

  // Vehicle tree (public) and garage (B6).
  let match;
  if (route === "GET /v1/vehicles/makes") {
    return send(res, 200, { items: MAKES.filter((m) => m.vehicleType === url.searchParams.get("type")) });
  }
  if ((match = route.match(/^GET \/v1\/vehicles\/makes\/([^/]+)\/models$/))) {
    return MODELS[match[1]] ? send(res, 200, { items: MODELS[match[1]] }) : send(res, 404, error("NOT_FOUND"));
  }
  if ((match = route.match(/^GET \/v1\/vehicles\/models\/([^/]+)\/generations$/))) {
    return GENERATIONS[match[1]] ? send(res, 200, { items: GENERATIONS[match[1]] }) : send(res, 404, error("NOT_FOUND"));
  }
  if (url.pathname.startsWith("/v1/me/vehicles")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const garage = garages.get(phone) ?? [];
    garages.set(phone, garage);
    const sorted = () => [...garage].sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.createdAt.localeCompare(a.createdAt));
    if (route === "GET /v1/me/vehicles") return send(res, 200, { items: sorted() });
    if (route === "POST /v1/me/vehicles") {
      const vehicle = garageVehicle(body);
      if (!vehicle) return send(res, 400, error("VALIDATION_FAILED"));
      vehicle.isActive = garage.length === 0;
      garage.push(vehicle);
      return send(res, 201, { vehicle });
    }
    const [, , , id, action] = url.pathname.split("/").slice(1).concat([undefined]);
    const vehicle = garage.find((v) => v.id === id);
    if (!vehicle) return send(res, 404, error("NOT_FOUND"));
    if (req.method === "PATCH") {
      if ("nickname" in body) vehicle.nickname = body.nickname.trim() || null;
      return send(res, 200, { vehicle });
    }
    if (req.method === "POST" && action === "activate") {
      for (const v of garage) v.isActive = v.id === id;
      return send(res, 200, { vehicle });
    }
    if (req.method === "DELETE") {
      garage.splice(garage.indexOf(vehicle), 1);
      return send(res, 204);
    }
  }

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
