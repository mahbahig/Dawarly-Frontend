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

const uuid = (n) => `01934f4e-0000-7000-8000-${String(n).padStart(12, "0")}`;
const [G_COROLLA, G_ELANTRA, G_BOXER, V_COROLLA, V_BOXER] = [1, 2, 3, 4, 5].map(uuid);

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
  "md-corolla": [{ id: G_COROLLA, modelId: "md-corolla", slug: "2014-2019", nameEn: "2014–2019", nameAr: "2014–2019", yearFrom: 2014, yearTo: 2019, bodyType: "sedan", variants: [variant(V_COROLLA, "1.6 L manual", "1.6 لتر مانيوال", 1600)] }],
  "md-elantra": [{ id: G_ELANTRA, modelId: "md-elantra", slug: "md-2011-2016", nameEn: "MD 2011–2016", nameAr: "MD 2011–2016", yearFrom: 2011, yearTo: 2016, bodyType: "sedan", variants: [] }],
  "md-boxer": [{ id: G_BOXER, modelId: "md-boxer", slug: "2009", nameEn: "2009–", nameAr: "2009–", yearFrom: 2009, yearTo: null, bodyType: "standard", variants: [variant(V_BOXER, "150 cc", "150 سي سي", 150)] }],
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

// Catalog, offers and search (B7, B8, B10). Two parts: brake pads with offers, an oil filter without.
const C_BRAKES = uuid(10), C_PADS = uuid(11), C_FILTERS = uuid(12), C_OIL = uuid(13);
const CATEGORIES = [
  { id: C_BRAKES, slug: "brakes", nameEn: "Brakes", nameAr: "فرامل", children: [{ id: C_PADS, slug: "brake-pads", nameEn: "Brake pads", nameAr: "تيل فرامل", children: [] }] },
  { id: C_FILTERS, slug: "filters", nameEn: "Filters", nameAr: "فلاتر", children: [{ id: C_OIL, slug: "oil-filters", nameEn: "Oil filters", nameAr: "فلاتر زيت", children: [] }] },
];
const category = (id) => {
  const c = CATEGORIES.flatMap((x) => [x, ...x.children]).find((x) => x.id === id);
  return { id: c.id, slug: c.slug, nameEn: c.nameEn, nameAr: c.nameAr };
};
const brand = (n, en, ar) => ({ id: uuid(n), slug: en.toLowerCase(), nameEn: en, nameAr: ar });
const fit = (generationId, confidence, extra = {}) => {
  const generation = Object.values(GENERATIONS).flat().find((g) => g.id === generationId);
  const model = Object.values(MODELS).flat().find((m) => m.id === generation.modelId);
  const make = MAKES.find((m) => m.id === model.makeId);
  const names = ({ nameEn, nameAr }) => ({ nameEn, nameAr });
  return {
    generationId, variantId: null, vehicleType: make.vehicleType, make: names(make), model: names(model),
    generation: { ...names(generation), yearFrom: generation.yearFrom, yearTo: generation.yearTo },
    variant: null, yearFrom: null, yearTo: null, confidence, notesEn: null, notesAr: null, ...extra,
  };
};
const P_PADS = uuid(20), P_OIL = uuid(21);
const PARTS = {
  [P_PADS]: {
    id: P_PADS, slug: "front-brake-pads-corolla", nameEn: "Front brake pads", nameAr: "تيل فرامل أمامي", categoryId: C_PADS,
    descriptionEn: "Ceramic front pads.", descriptionAr: "تيل أمامي سيراميك.",
    attributes: { position: "front", material: "ceramic", nested: { ignored: true } },
    category: category(C_PADS),
    numbers: [
      { number: "04465-02220", kind: "oem", brand: brand(30, "Toyota", "تويوتا") },
      { number: "FDB4050", kind: "aftermarket", brand: brand(31, "Ferodo", "فيرودو") },
    ],
    fitments: [fit(G_COROLLA, 95), fit(G_ELANTRA, 40, { notesEn: "Check the caliper.", notesAr: "اتأكد من الكالبر." })],
  },
  [P_OIL]: {
    id: P_OIL, slug: "oil-filter-boxer", nameEn: "Oil filter", nameAr: "فلتر زيت", categoryId: C_OIL,
    descriptionEn: null, descriptionAr: null, attributes: {}, category: category(C_OIL), numbers: [], fitments: [fit(G_BOXER, 70)],
  },
};
const OFFERS = {
  [P_PADS]: [
    { id: uuid(40), condition: "new", pricePiastres: 85000, availableQuantity: 10, warrantyDays: 90, notes: null, photos: [], shop: { id: uuid(50), name: "El Nour Parts" }, branch: { id: uuid(51), area: "Sidi Gaber" }, updatedAt: "2026-12-14T00:00:00.000Z" },
    { id: uuid(41), condition: "used", pricePiastres: 42050, availableQuantity: 1, warrantyDays: 0, notes: "Half worn", photos: [{ url: "/v1/files/offers/pads-1.webp?exp=1&sig=x" }], shop: { id: uuid(52), name: "Miami Motors" }, branch: { id: uuid(53), area: "Miami" }, updatedAt: "2026-12-14T00:00:00.000Z" },
  ],
  [P_OIL]: [],
};
const partRequests = new Map(); // phone -> requests
// A 1x1 PNG.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

function search(params) {
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const generationId = params.get("generationId");
  const categoryId = params.get("categoryId");
  const condition = params.get("condition");
  const min = params.has("minPrice") ? Number(params.get("minPrice")) : null;
  const max = params.has("maxPrice") ? Number(params.get("maxPrice")) : null;
  if (!q && !generationId && !categoryId) return null;
  const items = [];
  for (const part of Object.values(PARTS)) {
    const text = [part.nameEn, part.nameAr, part.category.nameEn, part.category.nameAr, ...part.numbers.map((n) => n.number)].join(" ").toLowerCase();
    if (q && !q.split(/\s+/).every((word) => text.includes(word))) continue;
    if (categoryId && part.categoryId !== categoryId && !CATEGORIES.some((c) => c.id === categoryId && c.children.some((x) => x.id === part.categoryId))) continue;
    const fitment = generationId ? part.fitments.find((f) => f.generationId === generationId) : null;
    if (generationId && !fitment) continue;
    const offers = OFFERS[part.id].filter((o) => (!condition || o.condition === condition) && (min === null || o.pricePiastres >= min) && (max === null || o.pricePiastres <= max));
    if (offers.length === 0) continue;
    const prices = offers.map((o) => o.pricePiastres);
    items.push({
      part: { id: part.id, slug: part.slug, nameEn: part.nameEn, nameAr: part.nameAr, categoryId: part.categoryId },
      offers: { count: offers.length, minPricePiastres: Math.min(...prices), maxPricePiastres: Math.max(...prices), conditions: [...new Set(offers.map((o) => o.condition))] },
      fit: fitment ? "generation" : null,
    });
  }
  return { items, page: Number(params.get("page") ?? 1), hasMore: false };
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

  if (route === "GET /v1/catalog/categories") return send(res, 200, { items: CATEGORIES });
  if ((match = route.match(/^GET \/v1\/catalog\/parts\/([^/]+)$/))) {
    return PARTS[match[1]] ? send(res, 200, { part: PARTS[match[1]] }) : send(res, 404, error("NOT_FOUND"));
  }
  if ((match = route.match(/^GET \/v1\/catalog\/parts\/([^/]+)\/offers$/))) {
    return OFFERS[match[1]] ? send(res, 200, { items: OFFERS[match[1]] }) : send(res, 404, error("NOT_FOUND"));
  }
  if (route === "GET /v1/search") {
    const result = search(url.searchParams);
    return result ? send(res, 200, result) : send(res, 400, error("VALIDATION_FAILED"));
  }
  if (url.pathname.startsWith("/v1/files/") && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "image/png" });
    return res.end(PIXEL);
  }
  if (url.pathname === "/v1/me/part-requests") {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const list = partRequests.get(phone) ?? [];
    partRequests.set(phone, list);
    if (req.method === "GET") return send(res, 200, { items: list });
    if (req.method === "POST") {
      if (typeof body.query !== "string" || body.query.trim().length < 2) return send(res, 400, error("VALIDATION_FAILED"));
      if (list.filter((r) => r.status === "open").length >= 10) return send(res, 409, error("PART_REQUEST_LIMIT"));
      const request = { id: uuid(100 + list.length), query: body.query, description: body.description ?? null, status: "open", createdAt: new Date().toISOString() };
      list.push(request);
      return send(res, 201, { request });
    }
  }

  function startSession(res, phone, isNewUser) {
    const issued = `tok-${Math.random().toString(36).slice(2)}`;
    sessions.set(issued, phone);
    return send(res, 200, { user: user(phone), isNewUser }, {
      "Set-Cookie": [`dawarly_at=${issued}; Path=/; HttpOnly; SameSite=Lax`],
    });
  }

  switch (route) {
    case "GET /health":
      return send(res, 200, { status: "ok" });
    case "POST /v1/auth/otp/request":
      return send(res, 202, { expiresInSeconds: 300, resendAfterSeconds: 60 });
    case "POST /v1/auth/login": {
      // "secret-pass" signs any number in; "locked-pass" is a locked number.
      if (body.password === "locked-pass") return send(res, 429, error("LOGIN_LOCKED"));
      if (body.password !== "secret-pass") return send(res, 401, error("INVALID_CREDENTIALS"));
      return startSession(res, body.phone, false);
    }
    case "POST /v1/auth/password/setup": {
      if (body.code === "999999") return send(res, 429, error("OTP_LOCKED"));
      if (body.code !== "123456") return send(res, 400, error("OTP_INVALID"));
      if (typeof body.password !== "string" || body.password.length < 8) return send(res, 400, error("VALIDATION_FAILED"));
      return startSession(res, body.phone, true);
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
