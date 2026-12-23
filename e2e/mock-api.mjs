// A stand-in for the Dawarly API, for Playwright only. It follows the API's
// contract (Backend specs B02, B03, B05) closely enough to drive the
// Frontend's server-side guards, which page.route cannot intercept.
//
// Phones: one ending in 1111 owns a shop; any other is a buyer.
// Codes: 123456 signs in; 999999 is "locked"; anything else is wrong.
// Admins (B15): phones ending in 9999; 2FA accepts 123456 (setup, enable, verify).
// Orders (B11): carts, checkout with idempotency keys and price checks, and
// orders per buyer. Test-only routes under /__test change prices and order states.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 4010);
const ORIGIN = process.env.MOCK_API_ORIGIN ?? "http://localhost:3100";
const sessions = new Map(); // token -> phone
const sessionInfo = new Map(); // token -> { id, createdAt, userAgent }
const profiles = new Map(); // phone -> { displayName, locale }
const passwords = new Map(); // phone -> password set via the account page
// One-time access links (test deployments without SMS): token -> phone. MOCK_ACCESS_LINKS=off answers 404 like a server with them off.
const accessLinks = new Map();
const accessLinksOn = process.env.MOCK_ACCESS_LINKS !== "off";
// Demo accounts (DEMO_ACCOUNTS_ENABLED on the API): on unless MOCK_DEMO_ACCOUNTS=off. Phones ending 1111 own shop o1.
const demoAccountsOn = process.env.MOCK_DEMO_ACCOUNTS !== "off";
const DEMO_PHONES = { buyer: "+201055502222", mechanic: "+201055503333", shop_owner: "+201055501111", shop_staff: "+201055511111" };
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
const carts = new Map(); // phone -> Map(offerId -> quantity)
const orders = []; // every order, with its buyer's phone
const checkoutKeys = new Map(); // phone + key -> order id
const priceFor = new Map(); // phone + offerId -> price, set by a test for that buyer only
const feeds = new Map(); // phone -> notifications (B16), newest last
const adminTwoFactor = new Map(); // admin phone -> { role, enabled, verified: Map(token -> verified at), grantedAt }
const tickets = []; // support tickets (platform Phase 3), every creator's
const challenges = new Map(); // admin sign-in second step: token -> { phone, isNewUser }
let ticketSeq = 0;
const disputes = []; // marketplace disputes (platform Phase 3), mediated: each party sees only its own and Dawarly's entries
let disputeSeq = 0;
const D_FINAL = ["resolved", "rejected"];
const disputeRef = (id) => id.replace(/-/g, "").slice(-6).toUpperCase();
function newDispute({ subOrderId, orderId, orgId, buyerPhone, shopPhone, shopName, party, by, kind, description }) {
  disputeSeq += 1;
  const now = new Date().toISOString();
  const dp = {
    id: uuid(40000 + disputeSeq), number: disputeSeq, subOrderId, orderId, orgId, buyerPhone, shopPhone, shopName, party, openedBy: by, kind, description,
    severity: "medium", status: "open", assignee: null, resolution: null, resolutionKind: null, financial: null, adjustment: null, resolvedAt: null,
    createdAt: now, updatedAt: now, events: [],
  };
  disputeEvent(dp, by, party, "opened", "all");
  disputes.push(dp);
  return dp;
}
function disputeEvent(dp, actor, actorParty, kind, visibleTo, extra = {}) {
  dp.events.push({ id: uuid(41000 + disputeSeq * 100 + dp.events.length), actor, actorParty, kind, visibleTo, body: null, from: null, to: null, createdAt: new Date().toISOString(), ...extra });
  dp.updatedAt = new Date().toISOString();
}
const disputeView = (dp, viewer) => ({
  id: dp.id, reference: `D-${String(dp.number).padStart(6, "0")}`, subOrderId: dp.subOrderId, orderId: dp.orderId, orderRef: disputeRef(dp.orderId), shopName: dp.shopName,
  party: dp.party, openedByYou: viewer === dp.party, kind: dp.kind, description: viewer === dp.party || viewer === "staff" ? dp.description : null, status: dp.status,
  resolution: dp.resolution, resolutionKind: dp.resolutionKind, createdAt: dp.createdAt, updatedAt: dp.updatedAt, resolvedAt: dp.resolvedAt,
});
const partyDetail = (dp, viewer) => ({
  dispute: disputeView(dp, viewer),
  events: dp.events.filter((e) => e.visibleTo === "all" || e.visibleTo === viewer).map((e) => ({ id: e.id, kind: e.kind, body: e.body, from: e.from, to: e.to, by: e.actorParty === viewer ? "you" : "dawarly", createdAt: e.createdAt })),
});
function partyReply(res, dp, phone, viewer, body) {
  if (D_FINAL.includes(dp.status)) return send(res, 409, error("DISPUTE_STATUS"));
  if (typeof body.body !== "string" || !body.body.trim()) return send(res, 400, error("VALIDATION_FAILED"));
  disputeEvent(dp, phone, viewer, "message", viewer, { body: body.body.trim() });
  if (dp.status === "awaiting_party") {
    disputeEvent(dp, phone, viewer, "status_changed", viewer, { from: "awaiting_party", to: "under_review" });
    dp.status = "under_review";
  }
  return send(res, 201, partyDetail(dp, viewer));
}
const DISPUTE_KINDS = ["incorrect_item", "damaged_item", "missing_item", "delivery_refusal", "delivery_problem", "financial", "other"];
const validOpen = (body) => DISPUTE_KINDS.includes(body.kind) && typeof body.description === "string" && body.description.trim().length >= 10;
const FEE = 3000;
let orderSeq = 0;

const offerById = (id, phone) => {
  for (const [partId, list] of Object.entries(OFFERS)) {
    const offer = list.find((o) => o.id === id);
    if (offer) return { ...offer, partId, pricePiastres: priceFor.get(`${phone}:${id}`) ?? offer.pricePiastres };
  }
  return null;
};

function cartView(phone) {
  const cart = carts.get(phone) ?? new Map();
  const items = [...cart].map(([offerId, quantity]) => {
    const offer = offerById(offerId, phone);
    const problem = !offer ? "unavailable" : offer.availableQuantity < quantity ? "insufficient_stock" : null;
    return {
      offerId, quantity, title: offer ? "Brake pads" : "Gone", problem,
      offer: offer ? { partId: offer.partId, condition: offer.condition, pricePiastres: offer.pricePiastres, availableQuantity: offer.availableQuantity, warrantyDays: offer.warrantyDays, photo: null, shop: offer.shop, branch: offer.branch } : null,
      lineTotalPiastres: offer ? offer.pricePiastres * quantity : null,
    };
  });
  const buyable = items.filter((i) => i.problem === null);
  const groups = [];
  for (const i of buyable) {
    let group = groups.find((g) => g.branch.id === i.offer.branch.id);
    if (!group) groups.push((group = { shop: i.offer.shop, branch: i.offer.branch, offerIds: [], itemsPiastres: 0, deliveryFeePiastres: FEE, totalPiastres: FEE }));
    group.offerIds.push(i.offerId);
    group.itemsPiastres += i.lineTotalPiastres;
    group.totalPiastres += i.lineTotalPiastres;
  }
  const itemsPiastres = groups.reduce((n, g) => n + g.itemsPiastres, 0);
  return {
    items, groups,
    totals: { itemsPiastres, deliveryPiastres: FEE * groups.length, totalPiastres: itemsPiastres + FEE * groups.length, pickupPoints: groups.length },
    canCheckout: items.length > 0 && buyable.length === items.length,
  };
}

/** An order as the API returns it: without the buyer key the mock keeps. */
// Shop dashboard (B8): the shop "o1" (pending) and its offers, kept per owner phone
// so tests running in parallel never see each other's offers.
const OWNER_PERMISSIONS = ["branches.read", "disputes.respond", "exports.run", "members.manage", "members.read", "offers.read", "offers.write", "org.read", "orders.manage", "orders.read"];
// Managers do everything but staff changes and exports (B3, B14).
const MANAGER_PERMISSIONS = OWNER_PERMISSIONS.filter((p) => p !== "exports.run" && p !== "members.manage");
const shopRoles = new Map(); // phone -> "manager" when a test says so; 1111 phones are owners otherwise
const permissionsOf = (phone) => (shopRoles.get(phone) === "manager" ? MANAGER_PERMISSIONS : OWNER_PERMISSIONS);
const shopExports = new Map(); // owner phone -> exports (B14), newest first
// Control Plane operations (F12): a seeded world per admin phone, so parallel tests never see each other's changes.
const adminWorlds = new Map();
let adminSeq = 0;
function adminWorld(phone) {
  if (adminWorlds.has(phone)) return adminWorlds.get(phone);
  const id = () => uuid(60000 + ++adminSeq);
  const at = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const shop = (name, status, days, branches, ownerPhone) => ({
    id: id(), type: "parts_shop", name, phone: "+2035550000", verificationStatus: status, createdAt: at(days),
    branches: branches.map(([bname, area, addressLine]) => ({ id: id(), name: bname, area, addressLine, phone: "+2035550001", isActive: true })),
    members: [{ role: "owner", phone: ownerPhone, displayName: "Hany Mostafa" }],
  });
  const riders = [
    { id: id(), phone: "+201011112222", displayName: "Ahmed Samir", vehicleType: "motorcycle", status: "active", createdAt: at(30) },
    { id: id(), phone: "+201022223333", displayName: "Karim Fathy", vehicleType: "motorcycle", status: "active", createdAt: at(20) },
    { id: id(), phone: "+201233334444", displayName: "Youssef Ali", vehicleType: "car", status: "suspended", createdAt: at(40) },
  ];
  const job = (status, items, wave, extra = {}) => ({
    id: id(), kind: "delivery", status, organizationId: "o1", shopName: "El Nour Parts", pickupArea: "Smouha", dropoffArea: "Sidi Gaber",
    riderId: null, itemsPiastres: items, deliveryFeePiastres: 3000, wave, createdAt: at(0.02), assignedAt: null, lockedCodes: [], ...extra,
  });
  const world = {
    shops: [
      shop("Delta Auto Parts", "pending", 3, [["Main branch", "Smouha", "22 Victor Emmanuel St"], ["Miami branch", "Miami", "5 Gamal Abdel Nasser Rd"]], "+201055556666"),
      shop("Sidi Bishr Motors", "pending", 1, [], "+201066667777"),
      shop("El Nour Parts", "verified", 60, [["Main branch", "Smouha", "14 Fawzi Moaz St"]], "+201077778888"),
      shop("Gomaa Spare Parts", "suspended", 90, [["Main branch", "Sporting", "3 Port Said St"]], "+201088889999"),
    ],
    riders,
    jobs: [
      job("needs_assignment", 84000, 3),
      job("needs_assignment", 450000, 3, { shopName: "Delta Auto Parts", dropoffArea: "Miami" }),
      job("searching", 52000, 1, { dropoffArea: "Louran" }),
      job("assigned", 61000, 1, { riderId: riders[1].id, assignedAt: at(0.01), lockedCodes: ["pickup"] }),
    ],
    audit: [],
  };
  adminWorlds.set(phone, world);
  return world;
}
// Money (F12): one world per admin, or per team (POST /__test/admin-team) so a
// second admin can approve what the first asked for (I2.7).
const moneyTeams = new Map(); // admin phone -> team key
const moneyWorlds = new Map();
function moneyWorld(phone) {
  const key = moneyTeams.get(phone) ?? phone;
  if (moneyWorlds.has(key)) return moneyWorlds.get(key);
  const id = () => uuid(62000 + ++adminSeq);
  const at = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const owners = {
    r1: { id: id(), name: "Ahmed Samir", phone: "+201011112222", type: "rider" },
    r2: { id: id(), name: null, phone: "+201022223333", type: "rider" },
    s1: { id: id(), name: "El Nour Parts", phone: "+2035550000", type: "organization" },
    s2: { id: id(), name: "Delta Auto Parts", phone: "+2035550001", type: "organization" },
  };
  const account = (kind, owner, balance) => ({ accountId: id(), kind, ownerType: owner ? owner.type : "platform", ownerId: owner?.id ?? null, ownerName: owner?.name ?? null, ownerPhone: owner?.phone ?? null, balancePiastres: balance, entries: 4 });
  const other = { id: "u-+201000000001", phone: "+201000000001" };
  const decision = (requester, days) => ({ status: "pending", requestedBy: requester.id, requestedByPhone: requester.phone, decidedBy: null, decidedByPhone: null, createdAt: at(days), decidedAt: null });
  const world = {
    owners,
    accounts: [
      account("rider_cash", owners.r1, 87000),
      account("rider_wallet", owners.r1, -86500),
      account("rider_cash", owners.r2, 42000),
      account("rider_wallet", owners.r2, -3000),
      account("shop_balance", owners.s1, 12600),
      account("shop_balance", owners.s2, 4200),
      account("platform_cash", null, 150000),
      account("order_clearing", null, 0),
      account("delivery_fees", null, -9000),
      account("commission", null, -16800),
    ],
    settlements: [
      { id: id(), kind: "rider", ownerId: owners.r1.id, ownerName: owners.r1.name, ownerPhone: owners.r1.phone, cashHandedOverPiastres: 87000, paidPiastres: 86500, note: "Handed over at the Smouha office", ...decision(other, 0.1), transactionId: null },
    ],
    adjustments: [
      { id: id(), account: "shop_balance", ownerId: owners.s2.id, ownerName: owners.s2.name, ownerPhone: owners.s2.phone, amountPiastres: -4200, reason: "Commission charged twice on order 72DF6A", ...decision(other, 0.2) },
    ],
    reconciliations: [{ id: id(), ok: true, accountsChecked: 10, mismatches: [], unbalancedTransactions: [], createdAt: at(0.4) }],
  };
  moneyWorlds.set(key, world);
  return world;
}
const LEADS = [
  { type: "shop", name: "Mohamed Adel", phone: "+201055501234", area: "Smouha", shopName: "Adel Auto", shopType: "parts_shop", vehicleType: null, locale: "ar", submissions: 1, days: 0.3 },
  { type: "rider", name: "Mostafa Hamed", phone: "+201155502345", area: "Miami", shopName: null, shopType: null, vehicleType: "motorcycle", locale: "ar", submissions: 2, days: 1 },
  { type: "shop", name: "Sara Nabil", phone: "+201255503456", area: "Sidi Gaber", shopName: "Nabil Motors", shopType: "parts_shop", vehicleType: null, locale: "en", submissions: 1, days: 2 },
].map((l, i) => ({ id: uuid(63000 + i), ...l, consentAt: null, consentVersion: "v1", createdAt: new Date(Date.now() - l.days * 86400000).toISOString(), lastSubmittedAt: null }));
function shopSummary(s) {
  const { branches, members, ...rest } = s;
  return { ...rest, ownerPhone: members.find((m) => m.role === "owner")?.phone ?? null, branchCount: branches.length, areas: [...new Set(branches.map((b) => b.area))] };
}
// Riders (F11): state per rider phone. Handover codes are fixed in the mock.
const riders = new Map();
const RIDER_PICKUP_CODE = "123456";
const RIDER_DELIVERY_CODE = "654321";
let riderSeq = 0;
const riderOf = (phone) => {
  if (!riders.has(phone)) riders.set(phone, { online: false, location: null, offers: [], jobs: [], settlements: [] });
  return riders.get(phone);
};
const ACTIVE = ["assigned", "picked_up"];
function riderPublic(job) {
  // What any offered rider may see: no buyer details, no shop address.
  return { id: job.id, kind: job.kind, status: job.status, shop: job.shop, pickup: job.pickup, money: job.money,
    dropoff: { area: job.kind === "return" ? job.pickup.area : job.dropoff.area } };
}
function riderView(job) {
  const pub = riderPublic(job);
  return {
    ...pub,
    pickup: { ...pub.pickup, address: job.pickupAddress, phone: job.pickupPhone },
    // The buyer's details only while this rider holds the job (as the database does).
    buyer: job.kind === "delivery" && ACTIVE.includes(job.status) ? job.buyer : null,
    assignedAt: job.assignedAt, pickedUpAt: job.pickedUpAt, finishedAt: job.finishedAt,
  };
}
function riderWallet(r) {
  const today = new Date().toISOString().slice(0, 10);
  const done = r.jobs.filter((j) => j.finishedAt?.startsWith(today));
  const delivered = r.jobs.filter((j) => j.kind === "delivery" && j.status === "delivered");
  const picked = r.jobs.filter((j) => j.kind === "delivery" && ["picked_up", "delivered", "refused"].includes(j.status));
  return {
    cashHeldPiastres: delivered.reduce((s, j) => s + j.money.cashToCollectPiastres, 0),
    owedToYouPiastres: picked.reduce((s, j) => s + j.money.cashToPayPiastres, 0) + delivered.reduce((s, j) => s + j.money.riderFeePiastres, 0),
    cashLimitPiastres: 300000,
    today: {
      delivered: done.filter((j) => j.kind === "delivery" && j.status === "delivered").length,
      returned: done.filter((j) => j.kind === "return" && j.status === "returned").length,
      feesPiastres: done.filter((j) => j.kind === "delivery" && j.status === "delivered").reduce((s, j) => s + j.money.riderFeePiastres, 0),
    },
    settlements: r.settlements,
  };
}
const failNextExport = new Set(); // phones whose next export fails (too many rows)
let exportSeq = 0;
function exportView(e) {
  // Ready about a second after it was asked for, like the background job.
  if (e.status === "queued" && Date.now() - Date.parse(e.createdAt) > 1200) {
    Object.assign(e, e.fail
      ? { status: "failed", error: "too_many_rows", finishedAt: new Date().toISOString() }
      : { status: "done", rowCount: e.dataset === "orders" ? 12 : 3, byteSize: 2048, finishedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString() });
  }
  const view = { ...e };
  delete view.fail;
  return view;
}
const members = new Map(); // owner phone -> members of their copy of "o1"
const shopOrders = new Map(); // owner phone -> sub-orders of their copy of "o1" (F9), seeded by a test control
const shopJobs = new Map(); // owner phone -> delivery jobs of those sub-orders
let shopOrderSeq = 0;
const SHOP_CLOSE_REASONS = ["out_of_stock", "damaged", "price_error", "other"];
const BRANCHES = [{ id: uuid(60), name: "Main", area: "Sidi Gaber", isActive: true }];
const shopOffers = new Map(); // phone -> offers
let offerSeq = 0;

function shopOfferView(offer) {
  const blockers = ["shop_not_verified"];
  if (offer.status !== "active") blockers.push("archived");
  if (offer.quantity <= 0) blockers.push("out_of_stock");
  if (!offer.part) blockers.push("needs_catalog_match");
  if (offer.condition !== "new" && offer.photos.length === 0) blockers.push("needs_photos");
  return { ...offer, listing: { isPublic: false, blockers } };
}

function offerFields(body, existing = {}) {
  const merged = { ...existing, ...body };
  if (typeof merged.title !== "string" || merged.title.trim().length < 2) return null;
  if (!Number.isInteger(merged.pricePiastres) || merged.pricePiastres < 100) return null;
  if (!Number.isInteger(merged.quantity) || merged.quantity < 0) return null;
  const branch = BRANCHES.find((b) => b.id === (body.branchId ?? existing.branch?.id));
  if (!branch) return null;
  const partId = "partId" in body ? body.partId : existing.part?.id ?? null;
  const part = partId && PARTS[partId] ? { id: partId, slug: PARTS[partId].slug, nameEn: PARTS[partId].nameEn, nameAr: PARTS[partId].nameAr } : null;
  return {
    title: merged.title.trim(), partNumber: merged.partNumber ?? null, sku: merged.sku ?? null, condition: merged.condition ?? "new",
    pricePiastres: merged.pricePiastres, quantity: merged.quantity, warrantyDays: merged.warrantyDays ?? 0, notes: merged.notes ?? null,
    status: merged.status ?? "active", branch: { id: branch.id, name: branch.name, isActive: true }, part,
  };
}

// Stock import (B9): sources and runs per owner phone. An upload is read here
// (CSV only) with the source's mapping; the run is "queued" until it is next read.
const sources = new Map(); // phone -> sources
const runs = new Map(); // phone -> runs
let importSeq = 0;

function fileFromMultipart(raw) {
  const start = raw.indexOf("\r\n\r\n", raw.indexOf('name="file"'));
  if (start < 0) return null;
  const nameMatch = /filename="([^"]*)"/.exec(raw);
  const body = raw.slice(start + 4);
  return { name: nameMatch?.[1] ?? null, text: body.slice(0, body.lastIndexOf("\r\n--")) };
}

function importCsv(source, text) {
  const counts = { rowsRead: 0, created: 0, updated: 0, unchanged: 0, zeroed: 0, matched: 0, unmatched: 0, errors: 0 };
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) return { counts, errors: [], failure: { code: "EMPTY_FILE", details: {} } };
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const column = (field) => (source.mapping[field] ? headers.indexOf(source.mapping[field].toLowerCase()) : -1);
  const missing = ["sku", "name", "price", "quantity"].filter((f) => column(f) < 0);
  if (missing.length) return { counts, errors: [], failure: { code: "MISSING_COLUMNS", details: { missing } } };
  const errors = [];
  const seen = new Set();
  lines.slice(1).forEach((line, i) => {
    const cells = line.split(",").map((c) => c.trim());
    const cell = (field) => cells[column(field)] ?? "";
    counts.rowsRead += 1;
    const n = i + 2;
    let problem = null;
    for (const field of ["sku", "name", "price", "quantity"]) if (!problem && !cell(field)) problem = { field, problem: "required" };
    if (!problem && !/^\d+(\.\d{1,2})?$/.test(cell("price"))) problem = { field: "price", problem: "invalid_price" };
    if (!problem && !/^\d+$/.test(cell("quantity"))) problem = { field: "quantity", problem: "invalid_quantity" };
    if (!problem && seen.has(cell("sku"))) problem = { field: "sku", problem: "duplicate_sku" };
    seen.add(cell("sku"));
    if (problem) errors.push({ line: n, ...problem });
    else counts.created += 1;
  });
  counts.errors = errors.length;
  counts.unmatched = counts.created;
  if (counts.rowsRead > 0 && errors.length / counts.rowsRead > 0.2) {
    return { counts: { ...counts, created: 0, unmatched: 0 }, errors, failure: { code: "TOO_MANY_ERRORS", details: {} } };
  }
  return { counts, errors, failure: null };
}

/** Runs are "queued" when made and finish the first time they are read again. */
function settle(run) {
  if (run.status === "queued") run.status = run.failure ? "failed" : "succeeded";
  if (run.status !== "queued") run.finishedAt ??= new Date().toISOString();
  return run;
}
/** A run as the API returns it: no owner key; the row errors only on the detailed view. */
const runView = (run, detailed) => Object.fromEntries(Object.entries(run).filter(([key]) => key !== "phone" && (detailed || key !== "errors")));

const publicOrder = (order) => Object.fromEntries(Object.entries(order).filter(([key]) => key !== "phone"));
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

const user = (phone) => ({ id: `u-${phone}`, phone, displayName: profiles.get(phone)?.displayName ?? null, locale: profiles.get(phone)?.locale ?? "en", createdAt: "2026-12-14T00:00:00.000Z" });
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

/** Open SSE responses per phone (B22 live updates). */
const liveStreams = new Map();
function pushLive(phone, event) {
  for (const res of liveStreams.get(phone) ?? []) res.write(`event: notification\nid: ${event.id}\ndata: ${JSON.stringify(event)}\n\n`);
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE",
      "Access-Control-Allow-Headers": "Content-Type,Idempotency-Key",
    });
    return res.end();
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw && (req.headers["content-type"] ?? "").includes("application/json") ? JSON.parse(raw) : {};
  const token = cookies(req).dawarly_at;
  const phone = token ? sessions.get(token) : undefined;
  const url = new URL(req.url, "http://x");
  const route = `${req.method} ${url.pathname}`;

  // Live notification streams (B22, SSE): held open; the test hooks below push to them.
  let match;
  if ((match = route.match(/^GET \/v1\/(?:me|orgs\/[^/]+)\/notifications\/stream$/))) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    res.writeHead(200, { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Credentials": "true", "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(": connected\n\n");
    const set = liveStreams.get(phone) ?? new Set();
    liveStreams.set(phone, set);
    set.add(res);
    req.on("close", () => set.delete(res));
    return;
  }

  // Vehicle tree (public) and garage (B6).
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
  // The sitemap source: parts with at least one listed offer (only the brake pads here).
  if (route === "GET /v1/catalog/sitemap") {
    const items = Object.keys(PARTS)
      .filter((id) => (OFFERS[id] ?? []).length > 0)
      .sort()
      .map((partId) => ({ partId, lastModified: "2026-12-14T00:00:00.000Z" }));
    return send(res, 200, { items, nextCursor: null });
  }
  if ((match = route.match(/^GET \/v1\/catalog\/parts\/([^/]+)\/offers$/))) {
    return OFFERS[match[1]] ? send(res, 200, { items: OFFERS[match[1]] }) : send(res, 404, error("NOT_FOUND"));
  }
  if (route === "GET /v1/search") {
    const result = search(url.searchParams);
    return result ? send(res, 200, result) : send(res, 400, error("VALIDATION_FAILED"));
  }
  if (url.pathname.startsWith("/v1/files/exports/") && req.method === "GET") {
    const name = url.pathname.split("/").pop();
    res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="dawarly-${name}"`, "Cache-Control": "private, no-store" });
    return res.end("\uFEFFreference,status,total\n72DF6A,delivered,840.00\n");
  }
  if (url.pathname.startsWith("/v1/files/") && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "image/png" });
    return res.end(PIXEL);
  }
  // Test controls (Playwright only).
  if ((match = route.match(/^POST \/__test\/offers\/([^/]+)\/price$/))) {
    // For one buyer's view only, so tests running in parallel never see it.
    priceFor.set(`${body.phone}:${match[1]}`, body.pricePiastres);
    return send(res, 204);
  }
  if ((match = route.match(/^POST \/__test\/orders\/([^/]+)\/status$/))) {
    const order = orders.find((o) => o.id === match[1]);
    for (const sub of order.subOrders) {
      sub.status = body.status;
      sub.delivery = body.status === "picked_up" ? { status: "picked_up", code: "482913" } : null;
    }
    return send(res, 204);
  }

  // A buyer's order with one shop's part in the given status (disputes start after the shop answers).
  if (route === "POST /__test/buyer-orders") {
    const id = uuid(9000 + ++orderSeq);
    orders.push({
      id, phone: body.phone, paymentMethod: "cash_on_delivery", reference: null,
      delivery: { contactName: "Mona Adel", contactPhone: "01012345678", area: "Smouha", addressLine: "14 Victor Emmanuel St", landmark: null, notes: null },
      totals: { itemsPiastres: 84_000, deliveryPiastres: FEE, totalPiastres: 84_000 + FEE },
      subOrders: [{
        id: uuid(9500 + orderSeq * 10), shop: { id: uuid(50), name: "El Nour Parts" }, branch: { id: uuid(51), area: "Sidi Gaber" }, status: body.status ?? "delivered",
        totals: { itemsPiastres: 84_000, deliveryFeePiastres: FEE, totalPiastres: 84_000 + FEE }, closed: null, delivery: null, confirmedAt: new Date().toISOString(),
        lines: [{ id: uuid(9700 + orderSeq * 10), offerId: uuid(40), partId: null, title: "Front brake pads", condition: "new", warrantyDays: 90, unitPricePiastres: 42_000, quantity: 2, totalPiastres: 84_000 }],
      }],
      createdAt: new Date().toISOString(),
    });
    return send(res, 201, { order: { id, subOrderId: uuid(9500 + orderSeq * 10) } });
  }
  // Riders (F11): offer a job to a rider phone; settle with them.
  if (route === "POST /__test/rider/offer") {
    const r = riderOf(body.phone);
    const n = ++riderSeq;
    const items = body.itemsPiastres ?? 84000;
    const job = {
      id: uuid(45000 + n), kind: "delivery", status: "searching",
      shop: { name: "El Nour Parts" },
      pickup: { area: "Smouha", location: { latitude: 31.2156, longitude: 29.9553 } },
      dropoff: { area: "Sidi Gaber" },
      money: { cashToPayPiastres: items, cashToCollectPiastres: items + 3000, riderFeePiastres: 2500 },
      pickupAddress: "14 Fawzi Moaz St, Smouha", pickupPhone: "+2035551234",
      buyer: { name: "Mona Adel", phone: "+201012345678", addressLine: "14 Victor Emmanuel St, flat 3", landmark: "Next to the pharmacy", notes: "Call when downstairs" },
      assignedAt: null, pickedUpAt: null, finishedAt: null, failed: { pickup: 0, delivery: 0 },
    };
    const offer = { id: uuid(44000 + n), wave: 1, expiresAt: new Date(Date.now() + (body.seconds ?? 60) * 1000).toISOString(), job };
    r.offers.push(offer);
    return send(res, 201, { offerId: offer.id, jobId: job.id });
  }
  if (route === "POST /__test/rider/state") {
    const r = riderOf(body.phone);
    return send(res, 200, { online: r.online, location: r.location });
  }
  if (route === "POST /__test/rider/take") {
    // Another rider wins: the offer stays on screen but accepting fails.
    for (const o of riderOf(body.phone).offers) o.taken = true;
    return send(res, 204);
  }
  if (route === "POST /__test/rider/settlement") {
    riderOf(body.phone).settlements.unshift({ id: uuid(47000 + ++riderSeq), status: body.status ?? "approved", cashHandedOverPiastres: body.cash ?? 87000, paidPiastres: body.paid ?? 86500, createdAt: new Date().toISOString(), decidedAt: new Date().toISOString() });
    return send(res, 204);
  }
  // Shop roles and exports (B14) for tests.
  if (route === "POST /__test/admin-team") {
    for (const p of body.phones) moneyTeams.set(p, body.team);
    return send(res, 204);
  }
  if (route === "POST /__test/shop-role") {
    shopRoles.set(body.phone, body.role);
    return send(res, 204);
  }
  if (route === "POST /__test/exports/fail-next") {
    failNextExport.add(body.phone);
    return send(res, 204);
  }
  if (route === "POST /__test/exports/expire") {
    for (const e of shopExports.get(body.phone) ?? []) if (exportView(e).status === "done") Object.assign(e, { status: "expired", expiresAt: new Date(Date.now() - 1000).toISOString() });
    return send(res, 204);
  }
  // A pending sub-order for one owner's copy of "o1" (F9), like a buyer's checkout would make.
  if (route === "POST /__test/shop-orders") {
    const list = shopOrders.get(body.phone) ?? [];
    shopOrders.set(body.phone, list);
    const n = ++shopOrderSeq;
    const sub = {
      id: uuid(12000 + n), orderId: uuid(11000 + n), branch: { id: BRANCHES[0].id, area: BRANCHES[0].area }, status: "pending_shop",
      totals: { itemsPiastres: 84_000, commissionPiastres: 0 }, closed: null,
      fulfilment: body.fulfilment ?? "delivery",
      customer: body.fulfilment === "pickup" ? { name: "Hassan Garage", phone: "+201012345678" } : null,
      readyAt: null, collectedAt: null, pickupCode: "482913", failedAttempts: 0,
      lines: [{ id: uuid(13000 + n), offerId: uuid(8001), partId: null, title: body.title ?? "Front brake pads", condition: "new", warrantyDays: 30, unitPricePiastres: 42_000, quantity: 2, totalPiastres: 84_000 }],
      createdAt: new Date().toISOString(), confirmedAt: null,
    };
    list.unshift(sub);
    pushLive(body.phone, { id: uuid(16000 + n), template: "new_order", createdAt: sub.createdAt, title: `New order ${sub.orderId.slice(-6).toUpperCase()}`, body: "Confirm or reject it on Dawarly.", link: null });
    return send(res, 201, { subOrder: sub });
  }
  // Move a sub-order's delivery along (a rider accepted, or a refused part is coming back).
  if ((match = route.match(/^POST \/__test\/shop-orders\/([^/]+)\/job$/))) {
    const jobs = shopJobs.get(body.phone) ?? [];
    shopJobs.set(body.phone, jobs);
    const sub = (shopOrders.get(body.phone) ?? []).find((s) => s.id === match[1]);
    if (body.kind === "return" && sub) sub.status = "returned";
    else if (sub && body.status === "assigned") sub.status = "dispatched";
    const job = jobs.find((j) => j.subOrderId === match[1] && j.kind === body.kind);
    const next = {
      id: job?.id ?? uuid(14000 + ++shopOrderSeq), kind: body.kind, status: body.status, subOrderId: match[1],
      rider: body.status === "searching" ? null : { id: uuid(15000), vehicleType: "motorcycle" },
      itemsPiastres: sub?.totals.itemsPiastres ?? 0,
      pickupCode: body.kind === "delivery" && body.status === "assigned" ? "731406" : null,
      createdAt: new Date().toISOString(),
    };
    if (job) Object.assign(job, next);
    else jobs.unshift(next);
    return send(res, 204);
  }

  // Cart, checkout and orders (B11).
  if (url.pathname.startsWith("/v1/me/cart") || url.pathname === "/v1/me/checkout" || url.pathname.startsWith("/v1/me/orders")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const cart = carts.get(phone) ?? new Map();
    carts.set(phone, cart);
    if (route === "GET /v1/me/cart") return send(res, 200, cartView(phone));
    if ((match = route.match(/^(PUT|DELETE) \/v1\/me\/cart\/items\/([^/]+)$/))) {
      if (match[1] === "DELETE") {
        cart.delete(match[2]);
        return send(res, 200, cartView(phone));
      }
      const offer = offerById(match[2], phone);
      if (!offer) return send(res, 404, error("NOT_FOUND"));
      if (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 10) return send(res, 400, error("VALIDATION_FAILED"));
      if (body.quantity > offer.availableQuantity) return send(res, 409, error("CONFLICT"));
      cart.set(match[2], body.quantity);
      return send(res, 200, cartView(phone));
    }
    if (route === "POST /v1/me/checkout") {
      const key = req.headers["idempotency-key"];
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(key ?? "")) return send(res, 400, error("VALIDATION_FAILED"));
      const known = checkoutKeys.get(`${phone}:${key}`);
      if (known) return send(res, 201, { order: publicOrder(orders.find((o) => o.id === known)) }, { "Idempotent-Replayed": "true" });
      const view = cartView(phone);
      if (view.items.length === 0) return send(res, 409, error("CART_EMPTY"));
      if (!view.canCheckout) return send(res, 409, { ...error("CART_CHANGED"), details: view.items.filter((i) => i.problem).map((i) => ({ offerId: i.offerId, problem: i.problem, available: 0 })) });
      if (body.expectedTotalPiastres !== view.totals.totalPiastres) {
        return send(res, 409, { ...error("PRICE_CHANGED"), details: [{ path: "expectedTotalPiastres", issue: "total changed", totalPiastres: view.totals.totalPiastres }] });
      }
      const id = uuid(9000 + ++orderSeq);
      const order = {
        id, phone, paymentMethod: "cash_on_delivery",
        delivery: { landmark: null, notes: null, ...body.delivery },
        reference: body.reference ?? null,
        totals: { itemsPiastres: view.totals.itemsPiastres, deliveryPiastres: view.totals.deliveryPiastres, totalPiastres: view.totals.totalPiastres },
        subOrders: view.groups.map((g, i) => ({
          id: uuid(9500 + orderSeq * 10 + i), shop: g.shop, branch: g.branch, status: "pending_shop",
          totals: { itemsPiastres: g.itemsPiastres, deliveryFeePiastres: g.deliveryFeePiastres, totalPiastres: g.totalPiastres },
          closed: null, delivery: null, confirmedAt: null,
          lines: view.items.filter((it) => g.offerIds.includes(it.offerId)).map((it, n) => ({
            id: uuid(9700 + orderSeq * 10 + n), offerId: it.offerId, partId: it.offer.partId, title: it.title, condition: it.offer.condition,
            warrantyDays: it.offer.warrantyDays, unitPricePiastres: it.offer.pricePiastres, quantity: it.quantity, totalPiastres: it.lineTotalPiastres,
          })),
        })),
        createdAt: new Date().toISOString(),
      };
      orders.push(order);
      checkoutKeys.set(`${phone}:${key}`, id);
      const feed = feeds.get(phone) ?? [];
      feeds.set(phone, feed);
      feed.push({ id: uuid(9900 + orderSeq), template: "order_placed", link: `/orders/${id}`, createdAt: new Date().toISOString(), readAt: null });
      cart.clear();
      return send(res, 201, { order: publicOrder(order) });
    }
    if (route === "GET /v1/me/orders") {
      return send(res, 200, { items: orders.filter((o) => o.phone === phone).reverse().map(publicOrder), nextCursor: null });
    }
    if ((match = route.match(/^GET \/v1\/me\/orders\/([^/]+)$/))) {
      // Someone else's order is "not found", exactly like a missing one.
      const order = orders.find((o) => o.id === match[1] && o.phone === phone);
      return order ? send(res, 200, { order: publicOrder(order) }) : send(res, 404, error("NOT_FOUND"));
    }
    if ((match = route.match(/^POST \/v1\/me\/orders\/([^/]+)\/sub-orders\/([^/]+)\/disputes$/))) {
      const order = orders.find((o) => o.id === match[1] && o.phone === phone);
      const sub = order?.subOrders.find((s) => s.id === match[2]);
      if (!sub) return send(res, 404, error("NOT_FOUND"));
      if (!validOpen(body)) return send(res, 400, error("VALIDATION_FAILED"));
      if (sub.status === "pending_shop") return send(res, 409, error("DISPUTE_NOT_ALLOWED"));
      if (disputes.some((d) => d.subOrderId === sub.id && d.party === "buyer" && !D_FINAL.includes(d.status))) return send(res, 409, error("DISPUTE_OPEN"));
      const dp = newDispute({ subOrderId: sub.id, orderId: order.id, orgId: null, buyerPhone: phone, shopPhone: null, shopName: sub.shop.name, party: "buyer", by: phone, kind: body.kind, description: body.description.trim() });
      return send(res, 201, partyDetail(dp, "buyer"));
    }
    if ((match = route.match(/^POST \/v1\/me\/orders\/([^/]+)\/sub-orders\/([^/]+)\/cancel$/))) {
      const order = orders.find((o) => o.id === match[1] && o.phone === phone);
      const sub = order?.subOrders.find((s) => s.id === match[2]);
      if (!sub) return send(res, 404, error("NOT_FOUND"));
      if (!["pending_shop", "confirmed"].includes(sub.status)) return send(res, 409, error("ORDER_STATUS_CONFLICT"));
      sub.status = "cancelled";
      sub.closed = { by: "buyer", reason: body.reason, note: null, at: new Date().toISOString() };
      return send(res, 200, { order: publicOrder(order) });
    }
  }

  // A shop's own pages (B3, B8). Only the 1111 phones are members of "o1".
  if (url.pathname.startsWith("/v1/orgs/")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const [, , , orgId, area, offerId, sub, photoId] = url.pathname.split("/");
    if (orgId !== "o1" || !phone.endsWith("1111")) return send(res, 404, error("NOT_FOUND"));
    if (route === "GET /v1/orgs/o1/branches") return send(res, 200, { items: BRANCHES });
    // Disputes, the shop's side (platform Phase 3), per owner phone.
    if (area === "sub-orders" && sub === "disputes" && req.method === "POST") {
      const subOrder = (shopOrders.get(phone) ?? []).find((s) => s.id === offerId);
      if (!subOrder) return send(res, 404, error("NOT_FOUND"));
      if (!validOpen(body)) return send(res, 400, error("VALIDATION_FAILED"));
      if (subOrder.status === "pending_shop") return send(res, 409, error("DISPUTE_NOT_ALLOWED"));
      if (disputes.some((d) => d.subOrderId === subOrder.id && d.party === "shop" && !D_FINAL.includes(d.status))) return send(res, 409, error("DISPUTE_OPEN"));
      const dp = newDispute({ subOrderId: subOrder.id, orderId: subOrder.orderId, orgId: "o1", buyerPhone: null, shopPhone: phone, shopName: "El Nour Parts", party: "shop", by: phone, kind: body.kind, description: body.description.trim() });
      return send(res, 201, partyDetail(dp, "shop"));
    }
    if (area === "exports") {
      if (!permissionsOf(phone).includes("exports.run")) return send(res, 403, error("FORBIDDEN"));
      const list = shopExports.get(phone) ?? [];
      shopExports.set(phone, list);
      if (route === "POST /v1/orgs/o1/exports") {
        const ok = ["offers", "orders"].includes(body.dataset) && ["csv", "xlsx", "json"].includes(body.format) && (!body.from || !body.to || body.from <= body.to);
        if (!ok) return send(res, 400, error("VALIDATION_FAILED"));
        if (list.filter((e) => ["queued", "running"].includes(exportView(e).status)).length >= 3) return send(res, 429, error("EXPORT_LIMIT"));
        const filters = body.dataset === "orders" ? { ...(body.from && { from: body.from }), ...(body.to && { to: body.to }) } : {};
        const e = { id: uuid(43000 + ++exportSeq), dataset: body.dataset, format: body.format, filters, status: "queued", rowCount: null, byteSize: null, error: null,
          createdAt: new Date().toISOString(), finishedAt: null, expiresAt: null, downloadUrl: null, fail: failNextExport.delete(phone) };
        list.unshift(e);
        return send(res, 202, { export: exportView(e) });
      }
      if (route === "GET /v1/orgs/o1/exports") return send(res, 200, { items: list.map(exportView) });
      const e = list.find((x) => x.id === offerId);
      if (!e) return send(res, 404, error("NOT_FOUND"));
      const v = exportView(e);
      const live = v.status === "done" && Date.parse(v.expiresAt) > Date.now();
      return send(res, 200, { export: { ...v, downloadUrl: live ? `/v1/files/exports/o1/${e.id}.${e.format}?exp=9999999999&sig=${"x".repeat(43)}` : null } });
    }
    if (area === "disputes") {
      if (route === "GET /v1/orgs/o1/disputes") return send(res, 200, { items: disputes.filter((d) => d.shopPhone === phone).reverse().map((d) => disputeView(d, "shop")), nextCursor: null });
      const dp = disputes.find((d) => d.id === offerId && d.shopPhone === phone);
      if (!dp) return send(res, 404, error("NOT_FOUND"));
      if (req.method === "GET" && !sub) return send(res, 200, partyDetail(dp, "shop"));
      if (req.method === "POST" && sub === "messages") return partyReply(res, dp, phone, "shop", body);
      return send(res, 404, error("NOT_FOUND"));
    }
    // Incoming orders (B11) and their deliveries (B13), per owner phone.
    if (area === "sub-orders") {
      const list = shopOrders.get(phone) ?? [];
      const status = url.searchParams.get("status");
      if (route === "GET /v1/orgs/o1/sub-orders") return send(res, 200, { items: list.filter((s) => !status || s.status === status), nextCursor: null });
      const subOrder = list.find((s) => s.id === offerId);
      if (!subOrder) return send(res, 404, error("NOT_FOUND"));
      if (req.method === "GET" && !sub) return send(res, 200, { subOrder });
      if (req.method === "POST" && sub === "confirm") {
        if (subOrder.status === "confirmed") return send(res, 200, { subOrder }); // idempotent, like the API
        if (subOrder.status !== "pending_shop") return send(res, 409, error("ORDER_STATUS_CONFLICT"));
        Object.assign(subOrder, { status: "confirmed", confirmedAt: new Date().toISOString() });
        if (subOrder.fulfilment === "pickup") return send(res, 200, { subOrder }); // B22: no rider for pickup
        const jobs = shopJobs.get(phone) ?? [];
        shopJobs.set(phone, jobs);
        jobs.unshift({ id: uuid(14000 + ++shopOrderSeq), kind: "delivery", status: "searching", subOrderId: subOrder.id, rider: null, itemsPiastres: subOrder.totals.itemsPiastres, pickupCode: null, createdAt: new Date().toISOString() });
        return send(res, 200, { subOrder });
      }
      // Pickup (B22): ready at the counter, then handed over against the buyer's code.
      if (req.method === "POST" && sub === "ready") {
        if (subOrder.fulfilment !== "pickup" || subOrder.status !== "confirmed") return send(res, 409, error("ORDER_STATUS_CONFLICT"));
        Object.assign(subOrder, { status: "ready_for_pickup", readyAt: new Date().toISOString() });
        return send(res, 200, { subOrder });
      }
      if (req.method === "POST" && sub === "collect") {
        if (subOrder.fulfilment !== "pickup" || subOrder.status !== "ready_for_pickup") return send(res, 409, error("ORDER_STATUS_CONFLICT"));
        if (subOrder.failedAttempts >= 5) return send(res, 409, error("HANDOVER_CODE_LOCKED"));
        if (body.code !== subOrder.pickupCode) {
          subOrder.failedAttempts += 1;
          return send(res, 422, { ...error("HANDOVER_CODE_INVALID"), details: [{ path: "code", issue: "wrong code", attemptsLeft: 5 - subOrder.failedAttempts }] });
        }
        Object.assign(subOrder, { status: "collected", collectedAt: new Date().toISOString() });
        return send(res, 200, { subOrder });
      }
      if (req.method === "POST" && (sub === "reject" || sub === "cancel")) {
        if (!SHOP_CLOSE_REASONS.includes(body.reason) && body.reason !== "not_collected") return send(res, 400, error("VALIDATION_FAILED"));
        const open = sub === "reject" ? ["pending_shop"] : ["confirmed", "ready_for_pickup"];
        if (!open.includes(subOrder.status)) return send(res, 409, error("ORDER_STATUS_CONFLICT"));
        Object.assign(subOrder, { status: sub === "reject" ? "rejected" : "cancelled", closed: { by: "shop", reason: body.reason, note: body.note ?? null, at: new Date().toISOString() } });
        for (const job of shopJobs.get(phone) ?? []) if (job.subOrderId === subOrder.id && job.status === "searching") job.status = "cancelled";
        return send(res, 200, { subOrder });
      }
      return send(res, 404, error("NOT_FOUND"));
    }
    if (area === "delivery-jobs") {
      const jobs = shopJobs.get(phone) ?? [];
      if (route === "GET /v1/orgs/o1/delivery-jobs") return send(res, 200, { items: jobs });
      const job = jobs.find((j) => j.id === offerId);
      if (!job) return send(res, 404, error("NOT_FOUND"));
      if (req.method === "POST" && sub === "receive-return") {
        if (job.kind !== "return" || job.status !== "assigned") return send(res, 409, error("JOB_STATUS_CONFLICT"));
        job.status = "returned";
        return send(res, 200, { job });
      }
      return send(res, 404, error("NOT_FOUND"));
    }
    if (area === "members") {
      if (!members.has(phone)) members.set(phone, [{ id: uuid(6000 + members.size * 10), userId: user(phone).id, role: "owner", phone: user(phone).phone, displayName: null, createdAt: "2026-12-14T00:00:00.000Z" }]);
      const list = members.get(phone);
      const memberId = offerId;
      if (!memberId && req.method === "GET") return send(res, 200, { items: list });
      if (!memberId && req.method === "POST") {
        const e164 = /^01[0125]\d{8}$/.test(body.phone ?? "") ? `+2${body.phone}` : body.phone;
        if (!/^\+201[0125]\d{8}$/.test(e164 ?? "") || !["owner", "manager", "staff"].includes(body.role)) return send(res, 400, error("VALIDATION_FAILED"));
        if (list.some((m) => m.phone === e164)) return send(res, 409, error("ALREADY_MEMBER"));
        const member = { id: uuid(6000 + members.size * 10 + list.length), userId: user(e164).id, role: body.role, phone: e164, displayName: null, createdAt: new Date().toISOString() };
        list.push(member);
        return send(res, 201, { member });
      }
      const member = list.find((m) => m.id === memberId);
      if (!member) return send(res, 404, error("NOT_FOUND"));
      const lastOwner = member.role === "owner" && list.filter((m) => m.role === "owner").length === 1;
      if (req.method === "PATCH") {
        if (lastOwner && body.role !== "owner") return send(res, 409, error("LAST_OWNER"));
        member.role = body.role;
        return send(res, 200, { member });
      }
      if (req.method === "DELETE") {
        if (lastOwner) return send(res, 409, error("LAST_OWNER"));
        list.splice(list.indexOf(member), 1);
        return send(res, 204);
      }
    }
    if (area === "sync-sources" || area === "sync-runs") {
      const mine = sources.get(phone) ?? [];
      sources.set(phone, mine);
      const myRuns = runs.get(phone) ?? [];
      runs.set(phone, myRuns);
      if (area === "sync-runs" && req.method === "GET") {
        const run = myRuns.find((r) => r.id === offerId);
        return run ? send(res, 200, { run: runView(settle(run), true) }) : send(res, 404, error("NOT_FOUND"));
      }
      const sourceId = offerId;
      if (!sourceId && req.method === "GET") return send(res, 200, { items: mine });
      if (!sourceId && req.method === "POST") {
        const m = body.mapping ?? {};
        if (typeof body.name !== "string" || body.name.trim().length < 2 || !m.sku || !m.name || !m.price || !m.quantity) return send(res, 400, error("VALIDATION_FAILED"));
        if (body.kind === "google_sheet" && !/^https:\/\/docs\.google\.com\/spreadsheets\/d\//.test(body.sheetUrl ?? "")) return send(res, 400, error("VALIDATION_FAILED"));
        const source = {
          id: uuid(7000 + ++importSeq), kind: body.kind, name: body.name.trim(), branchId: body.branchId, sheetUrl: body.sheetUrl ?? null,
          mapping: { partNumber: null, brand: null, condition: null, notes: null, ...m }, defaultCondition: body.defaultCondition ?? "new",
          isActive: true, lastRunAt: null, createdAt: new Date().toISOString(),
        };
        mine.push(source);
        return send(res, 201, { source });
      }
      const source = mine.find((s) => s.id === sourceId);
      if (!source) return send(res, 404, error("NOT_FOUND"));
      if (!sub && req.method === "GET") return send(res, 200, { source });
      if (!sub && req.method === "PATCH") {
        if (typeof body.isActive === "boolean") source.isActive = body.isActive;
        return send(res, 200, { source });
      }
      if (sub === "runs" && req.method === "GET") {
        return send(res, 200, { items: myRuns.filter((r) => r.sourceId === source.id).reverse().map((r) => runView(settle(r), false)), nextCursor: null });
      }
      if ((sub === "uploads" || sub === "sync") && req.method === "POST") {
        if (!source.isActive) return send(res, 409, error("SYNC_SOURCE_INACTIVE"));
        if ((sub === "uploads") !== (source.kind === "upload")) return send(res, 409, error("SYNC_SOURCE_KIND"));
        const file = sub === "uploads" ? fileFromMultipart(raw) : { name: null, text: "" };
        if (sub === "uploads" && !file) return send(res, 400, error("UNSUPPORTED_FILE"));
        const result = sub === "uploads" ? importCsv(source, file.text) : { counts: { rowsRead: 0, created: 0, updated: 0, unchanged: 0, zeroed: 0, matched: 0, unmatched: 0, errors: 0 }, errors: [], failure: { code: "DOWNLOAD_FAILED", details: {} } };
        const now = new Date().toISOString();
        const run = {
          id: uuid(7500 + ++importSeq), phone, sourceId: source.id, trigger: sub === "uploads" ? "upload" : "manual", status: "queued",
          file: file.name ? { name: file.name, bytes: file.text.length } : null, ...result, createdAt: now, finishedAt: null,
        };
        myRuns.push(run);
        source.lastRunAt = now;
        return send(res, 202, { run: runView(run, false) });
      }
    }
    if (area === "offers") {
      const list = shopOffers.get(phone) ?? [];
      shopOffers.set(phone, list);
      if (!offerId && req.method === "GET") {
        const status = url.searchParams.get("status") ?? "active";
        const q = (url.searchParams.get("q") ?? "").toLowerCase();
        const items = list.filter((o) => o.status === status && (!q || o.title.toLowerCase().includes(q))).reverse().map(shopOfferView);
        return send(res, 200, { items, nextCursor: null });
      }
      if (!offerId && req.method === "POST") {
        const fields = offerFields(body);
        if (!fields) return send(res, 400, error("VALIDATION_FAILED"));
        const now = new Date().toISOString();
        const offer = { id: uuid(8000 + ++offerSeq), brand: null, syncSourceId: null, photos: [], createdAt: now, updatedAt: now, ...fields };
        list.push(offer);
        return send(res, 201, { offer: shopOfferView(offer) });
      }
      const offer = list.find((o) => o.id === offerId);
      if (!offer) return send(res, 404, error("NOT_FOUND"));
      if (!sub && req.method === "GET") return send(res, 200, { offer: shopOfferView(offer) });
      if (!sub && req.method === "PATCH") {
        const fields = offerFields(body, offer);
        if (!fields) return send(res, 400, error("VALIDATION_FAILED"));
        Object.assign(offer, fields, { updatedAt: new Date().toISOString() });
        return send(res, 200, { offer: shopOfferView(offer) });
      }
      if (sub === "photos" && req.method === "POST") {
        if (!raw.includes('name="photo"')) return send(res, 400, error("UNSUPPORTED_FILE"));
        const id = uuid(8500 + offer.photos.length + offerSeq * 10);
        offer.photos.push({ id, url: `/v1/files/offers/o1/${id}.webp?exp=1&sig=x` });
        return send(res, 201, { offer: shopOfferView(offer) });
      }
      if (sub === "photos" && req.method === "DELETE") {
        offer.photos = offer.photos.filter((p) => p.id !== photoId);
        return send(res, 204);
      }
    }
  }

  // Riders (B13, F11): phones ending 3333 are active riders; nobody else is.
  if (url.pathname.startsWith("/v1/rider/")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    if (!phone.endsWith("3333")) return send(res, 403, error("NOT_A_RIDER"));
    const r = riderOf(phone);
    const live = () => r.offers.filter((o) => Date.parse(o.expiresAt) > Date.now());
    const sub = url.pathname.slice("/v1/rider/".length);
    if (route === "GET /v1/rider/availability") return send(res, 200, { online: r.online });
    if (route === "PUT /v1/rider/availability") {
      r.online = Boolean(body.online);
      if (!r.online) r.location = null;
      return send(res, 200, { online: r.online });
    }
    if (route === "PUT /v1/rider/location") {
      if (!r.online) return send(res, 409, error("RIDER_OFFLINE"));
      r.location = { latitude: body.latitude, longitude: body.longitude };
      return send(res, 204);
    }
    if (route === "GET /v1/rider/offers") return send(res, 200, { items: live().map(({ job, ...o }) => ({ ...o, job: riderPublic(job) })) });
    if (sub === "offers/stream") return send(res, 404, error("NOT_FOUND"));
    const offerMatch = sub.match(/^offers\/([^/]+)\/(accept|decline)$/);
    if (offerMatch && req.method === "POST") {
      const offer = r.offers.find((o) => o.id === offerMatch[1]);
      r.offers = r.offers.filter((o) => o.id !== offerMatch[1]);
      if (offerMatch[2] === "decline") return send(res, 204);
      if (!offer) return send(res, 409, error("JOB_TAKEN"));
      if (Date.parse(offer.expiresAt) <= Date.now()) return send(res, 409, error("JOB_OFFER_EXPIRED"));
      if (r.jobs.some((j) => ["assigned", "picked_up"].includes(j.status))) return send(res, 409, error("RIDER_BUSY"));
      if (offer.taken) return send(res, 409, error("JOB_TAKEN"));
      Object.assign(offer.job, { status: "assigned", assignedAt: new Date().toISOString() });
      r.jobs.unshift(offer.job);
      return send(res, 200, { job: riderView(offer.job) });
    }
    if (route === "GET /v1/rider/jobs") return send(res, 200, { items: r.jobs.map(riderView) });
    if (route === "GET /v1/rider/wallet") return send(res, 200, { wallet: riderWallet(r) });
    const jobMatch = sub.match(/^jobs\/([^/]+)(?:\/(pickup|deliver|refused))?$/);
    const job = jobMatch && r.jobs.find((j) => j.id === jobMatch[1]);
    if (!job) return send(res, 404, error("NOT_FOUND"));
    if (!jobMatch[2]) return send(res, 200, { job: riderView(job) });
    const step = jobMatch[2];
    const want = step === "pickup" ? "assigned" : "picked_up";
    if (job.kind !== "delivery" || job.status !== want) return send(res, 409, error("JOB_STATUS_CONFLICT"));
    const kind = step === "pickup" ? "pickup" : "delivery";
    if (job.failed[kind] >= 5) return send(res, 423, error("HANDOVER_CODE_LOCKED"));
    const code = String(body.code ?? "").replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
    if (code !== (kind === "pickup" ? RIDER_PICKUP_CODE : RIDER_DELIVERY_CODE)) {
      job.failed[kind] += 1;
      if (job.failed[kind] >= 5) return send(res, 423, error("HANDOVER_CODE_LOCKED"));
      return send(res, 422, { ...error("HANDOVER_CODE_INVALID"), details: [{ path: "code", issue: "wrong code", attemptsLeft: 5 - job.failed[kind] }] });
    }
    const now = new Date().toISOString();
    if (step === "pickup") Object.assign(job, { status: "picked_up", pickedUpAt: now });
    else if (step === "deliver") Object.assign(job, { status: "delivered", finishedAt: now });
    else {
      if (String(body.reason ?? "").trim().length < 3) return send(res, 400, error("VALIDATION_FAILED"));
      Object.assign(job, { status: "refused", finishedAt: now });
      r.jobs.unshift({ ...job, id: uuid(46000 + ++riderSeq), kind: "return", status: "assigned", assignedAt: now, pickedUpAt: null, finishedAt: null, failed: { pickup: 0, delivery: 0 } });
    }
    return send(res, 200, { job: riderView(job) });
  }

  // Support tickets (platform Phase 3): the creator's side. Shop phones (ending 1111) are refused, as the API does.
  const systemRole = (p) => adminTwoFactor.get(p)?.role ?? (p.endsWith("8888") ? "super_admin" : p.endsWith("9999") ? "admin" : "member");
  const ticketView = (tk) => ({ id: tk.id, reference: tk.reference, subject: tk.subject, description: tk.description, category: tk.category, severity: tk.severity, status: tk.status, createdAt: tk.createdAt, updatedAt: tk.updatedAt, closedAt: tk.closedAt });
  const addEvent = (tk, actor, kind, extra = {}) => {
    tk.events.push({ id: uuid(20000 + tk.events.length + ticketSeq * 100), kind, body: null, internal: false, from: null, to: null, actor, createdAt: new Date().toISOString(), ...extra });
    tk.updatedAt = new Date().toISOString();
  };
  // Disputes, the buyer's side (platform Phase 3): someone else's dispute is "not found".
  if (url.pathname === "/v1/me/disputes" || url.pathname.startsWith("/v1/me/disputes/")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const [, , , , id, action] = url.pathname.split("/");
    if (route === "GET /v1/me/disputes") return send(res, 200, { items: disputes.filter((d) => d.buyerPhone === phone).reverse().map((d) => disputeView(d, "buyer")), nextCursor: null });
    const dp = disputes.find((d) => d.id === id && d.buyerPhone === phone);
    if (!dp) return send(res, 404, error("NOT_FOUND"));
    if (req.method === "GET" && !action) return send(res, 200, partyDetail(dp, "buyer"));
    if (req.method === "POST" && action === "messages") return partyReply(res, dp, phone, "buyer", body);
    return send(res, 404, error("NOT_FOUND"));
  }
  if (url.pathname === "/v1/me/tickets" || url.pathname.startsWith("/v1/me/tickets/")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const [, , , , id, action] = url.pathname.split("/");
    if (route === "POST /v1/me/tickets") {
      if (systemRole(phone) === "member" && phone.endsWith("1111")) return send(res, 403, error("TICKET_NOT_ELIGIBLE"));
      const valid = typeof body.subject === "string" && body.subject.trim().length >= 3 && typeof body.description === "string" && body.description.trim().length >= 10 &&
        ["account", "order", "delivery", "payment", "shop", "app", "other"].includes(body.category) && ["low", "medium", "high", undefined].includes(body.severity);
      if (!valid) return send(res, 400, error("VALIDATION_FAILED"));
      ticketSeq += 1;
      const now = new Date().toISOString();
      const tk = { id: uuid(30000 + ticketSeq), reference: `T-${String(ticketSeq).padStart(6, "0")}`, subject: body.subject.trim(), description: body.description.trim(), category: body.category,
        severity: body.severity ?? "medium", status: "open", createdAt: now, updatedAt: now, closedAt: null, deleted: false, creator: phone, creatorRole: systemRole(phone), assignee: null, events: [] };
      addEvent(tk, phone, "created");
      tickets.push(tk);
      return send(res, 201, { ticket: ticketView(tk) });
    }
    if (route === "GET /v1/me/tickets") return send(res, 200, { items: tickets.filter((tk) => tk.creator === phone && !tk.deleted).reverse().map(ticketView), nextCursor: null });
    const tk = tickets.find((x) => x.id === id && x.creator === phone && !x.deleted);
    if (!tk) return send(res, 404, error("NOT_FOUND"));
    const mine = () => ({ ticket: ticketView(tk), events: tk.events.filter((e) => !e.internal).map((e) => ({ id: e.id, kind: e.kind, body: e.body, from: e.from, to: e.to, byYou: e.actor === phone, createdAt: e.createdAt })) });
    if (req.method === "GET" && !action) return send(res, 200, mine());
    if (action === "messages") {
      if (tk.status === "closed") return send(res, 409, error("TICKET_STATUS"));
      addEvent(tk, phone, "message", { body: body.body });
      return send(res, 201, mine());
    }
    if (action === "reopen") {
      if (tk.status !== "resolved") return send(res, 409, error("TICKET_STATUS"));
      tk.status = "reopened";
      addEvent(tk, phone, "reopened", { from: "resolved", to: "reopened" });
      return send(res, 200, mine());
    }
  }

  // Admins (B15): /admin/me and 2FA work before 2FA; everything else needs it in this session.
  // System roles (platform Phase 2): phones ending 9999 are admins, 8888 super admins; more can be granted.
  if (route === "POST /__test/admin/stale") {
    // Makes the caller's last 2FA check older than five minutes (role changes need a fresh one).
    const state = phone && adminTwoFactor.get(phone);
    if (state && state.verified.has(token)) state.verified.set(token, Date.now() - 10 * 60_000);
    return send(res, 204);
  }
  if (url.pathname.startsWith("/v1/admin/")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    if (!adminTwoFactor.has(phone) && (phone.endsWith("9999") || phone.endsWith("8888"))) {
      adminTwoFactor.set(phone, { role: phone.endsWith("8888") ? "super_admin" : "admin", enabled: false, verified: new Map(), grantedAt: "2026-12-14T00:00:00.000Z" });
    }
    const state = adminTwoFactor.get(phone);
    if (!state) return send(res, 403, error("FORBIDDEN"));
    const status = () => ({ role: state.role, twoFactorEnabled: state.enabled, sessionVerified: state.verified.has(token) });
    if (route === "GET /v1/admin/me") return send(res, 200, status());
    if (route === "POST /v1/admin/2fa/setup") {
      if (state.enabled) return send(res, 409, error("TWO_FACTOR_ALREADY_ENABLED"));
      return send(res, 200, { secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", otpauthUri: "otpauth://totp/Dawarly:admin?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Dawarly" });
    }
    if (route === "POST /v1/admin/2fa/enable" || route === "POST /v1/admin/2fa/verify") {
      if (body.code !== "123456") return send(res, 400, error("TWO_FACTOR_INVALID"));
      state.enabled = true;
      state.verified.set(token, Date.now());
      return send(res, 200, status());
    }
    if (!state.enabled) return send(res, 403, error("ADMIN_2FA_SETUP_REQUIRED"));
    if (!state.verified.has(token)) return send(res, 403, error("ADMIN_2FA_REQUIRED"));

    if (route === "POST /v1/admin/access-links") {
      if (!accessLinksOn) return send(res, 404, error("NOT_FOUND"));
      if (state.role !== "super_admin") return send(res, 403, error("FORBIDDEN"));
      if (!(Date.now() - state.verified.get(token) <= 5 * 60_000)) return send(res, 403, error("ADMIN_2FA_FRESH_REQUIRED"));
      const e164 = /^01[0125]\d{8}$/.test(body.phone ?? "") ? `+2${body.phone}` : body.phone;
      if (!/^\+201[0125]\d{8}$/.test(e164 ?? "")) return send(res, 400, error("VALIDATION_FAILED"));
      if (e164.endsWith("0000")) return send(res, 409, error("ACCOUNT_DISABLED"));
      for (const [key, value] of accessLinks) if (value.phone === e164) accessLinks.delete(key);
      const linkToken = (Math.random().toString(36).slice(2) + "x".repeat(43)).replace(/[^a-z0-9]/g, "x").slice(0, 43);
      accessLinks.set(linkToken, { phone: e164, isNewUser: !passwords.has(e164) });
      return send(res, 201, { link: { token: linkToken, expiresAt: new Date(Date.now() + 86_400_000).toISOString(), userId: user(e164).id, phone: e164 } }, { "Cache-Control": "no-store" });
    }

    if (url.pathname === "/v1/admin/admins" || url.pathname.startsWith("/v1/admin/admins/")) {
      if (state.role !== "super_admin") return send(res, 403, error("FORBIDDEN"));
      const view = ([p, s]) => ({ userId: user(p).id, phone: p, displayName: null, role: s.role, twoFactorEnabled: s.enabled, grantedAt: s.grantedAt, grantedBy: null });
      const list = () => [...adminTwoFactor.entries()].sort(([, a], [, b]) => (a.role === b.role ? 0 : a.role === "super_admin" ? -1 : 1)).map(view);
      if (route === "GET /v1/admin/admins") return send(res, 200, { items: list() });
      const fresh = Date.now() - state.verified.get(token) <= 5 * 60_000;
      if (!fresh) return send(res, 403, error("ADMIN_2FA_FRESH_REQUIRED"));
      if (route === "POST /v1/admin/admins") {
        const e164 = /^01[0125]\d{8}$/.test(body.phone ?? "") ? `+2${body.phone}` : body.phone;
        if (!/^\+201[0125]\d{8}$/.test(e164 ?? "")) return send(res, 400, error("VALIDATION_FAILED"));
        if (adminTwoFactor.has(e164)) return send(res, 409, error("ALREADY_ADMIN"));
        // Numbers ending 0000 stand for a disabled account; any other number is invited (created if new).
        if (e164.endsWith("0000")) return send(res, 409, error("ACCOUNT_DISABLED"));
        adminTwoFactor.set(e164, { role: "admin", enabled: false, verified: new Map(), grantedAt: new Date().toISOString() });
        return send(res, 201, { admin: view([e164, adminTwoFactor.get(e164)]) });
      }
      const targetId = decodeURIComponent(url.pathname.split("/")[4] ?? "");
      const target = [...adminTwoFactor.entries()].find(([p]) => user(p).id === targetId);
      if (!target) return send(res, 404, error("NOT_FOUND"));
      if (target[0] === phone) return send(res, 403, error("OWN_ROLE"));
      if (req.method === "PATCH") {
        if (body.role === "super_admin" && !target[1].enabled) return send(res, 409, error("TARGET_2FA_REQUIRED"));
        target[1].role = body.role;
        return send(res, 200, { admin: view(target) });
      }
      if (req.method === "DELETE") {
        adminTwoFactor.delete(target[0]);
        return send(res, 204);
      }
    }
    // Disputes inbox (platform Phase 3): every admin sees every dispute.
    if (url.pathname === "/v1/admin/disputes" || url.pathname.startsWith("/v1/admin/disputes/")) {
      const person = (p) => (p ? { userId: user(p).id, phone: p, displayName: null } : null);
      const item = (dp) => ({ ...disputeView(dp, "staff"), severity: dp.severity, assigneeId: dp.assignee ? user(dp.assignee).id : null });
      if (route === "GET /v1/admin/disputes") {
        const f = Object.fromEntries(url.searchParams);
        const items = disputes.filter((dp) => (!f.status || dp.status === f.status) && (!f.severity || dp.severity === f.severity) && (!f.kind || dp.kind === f.kind) &&
          (!f.assignee || (f.assignee === "me" ? dp.assignee === phone : f.assignee === "none" ? !dp.assignee : user(dp.assignee ?? "").id === f.assignee)));
        return send(res, 200, { items: [...items].reverse().map(item), nextCursor: null });
      }
      const [, , , , id, action] = url.pathname.split("/");
      const dp = disputes.find((x) => x.id === id);
      if (!dp) return send(res, 404, error("NOT_FOUND"));
      const detail = () => ({
        dispute: {
          ...item(dp), organizationId: "o1", buyer: person(dp.buyerPhone ?? "+201000000000"), openedBy: person(dp.openedBy), assignee: person(dp.assignee),
          subOrder: { id: dp.subOrderId, status: "delivered", itemsPiastres: 84_000, deliveryFeePiastres: 3000 },
          deliveryJob: null, financialImpactPiastres: dp.financial, adjustment: dp.adjustment,
        },
        events: dp.events.map((e) => ({ id: e.id, kind: e.kind, actorParty: e.actorParty, actor: person(e.actor), visibleTo: e.visibleTo, body: e.body, from: e.from, to: e.to, createdAt: e.createdAt })),
      });
      if (req.method === "GET") return send(res, 200, detail());
      if (D_FINAL.includes(dp.status)) return send(res, 409, error("DISPUTE_STATUS"));
      if (action === "messages") {
        if (!["buyer", "shop", "all", "staff"].includes(body.to) || !body.body?.trim()) return send(res, 400, error("VALIDATION_FAILED"));
        disputeEvent(dp, phone, "staff", "message", body.to, { body: body.body.trim() });
        return send(res, 201, detail());
      }
      if (req.method === "PATCH") {
        if (body.status && body.status !== dp.status) {
          disputeEvent(dp, phone, "staff", "status_changed", "all", { from: dp.status, to: body.status });
          dp.status = body.status;
        }
        if (body.severity && body.severity !== dp.severity) {
          disputeEvent(dp, phone, "staff", "severity_changed", "staff", { from: dp.severity, to: body.severity });
          dp.severity = body.severity;
        }
        if (body.assigneeId !== undefined) dp.assignee = body.assigneeId ? phone : null;
        return send(res, 200, detail());
      }
      if (action === "escalate") {
        if (dp.status === "escalated") return send(res, 409, error("DISPUTE_STATUS"));
        const order = ["low", "medium", "high", "critical"];
        dp.severity = order[Math.min(order.indexOf(dp.severity) + 1, 3)];
        disputeEvent(dp, phone, "staff", "escalated", "staff", { body: body.note, from: dp.status, to: "escalated" });
        disputeEvent(dp, phone, "staff", "status_changed", "all", { from: dp.status, to: "escalated" });
        dp.status = "escalated";
        return send(res, 200, detail());
      }
      if (action === "decide") {
        if (!["resolved", "rejected"].includes(body.outcome) || !body.resolution?.trim()) return send(res, 400, error("VALIDATION_FAILED"));
        if (body.outcome === "rejected" && (body.resolutionKind !== "no_action" || body.adjustment)) return send(res, 400, error("VALIDATION_FAILED"));
        disputeEvent(dp, phone, "staff", body.outcome, "all", { body: body.resolution.trim(), from: dp.status, to: body.outcome });
        Object.assign(dp, { status: body.outcome, resolutionKind: body.resolutionKind, resolution: body.resolution.trim(), resolvedAt: new Date().toISOString() });
        if (body.adjustment) Object.assign(dp, { financial: body.adjustment.amountPiastres, adjustment: { id: uuid(42000 + dp.number), status: "pending" } });
        return send(res, 200, detail());
      }
      return send(res, 404, error("NOT_FOUND"));
    }
    // Support inbox: admins see members' tickets, super admins all; anything else is 404.
    if (url.pathname === "/v1/admin/tickets" || url.pathname.startsWith("/v1/admin/tickets/")) {
      const sees = (tk) => !tk.deleted && (state.role === "super_admin" || tk.creatorRole === "member");
      const person = (p) => (p ? { userId: user(p).id, phone: p, displayName: null } : null);
      if (route === "GET /v1/admin/tickets") {
        const f = Object.fromEntries(url.searchParams);
        const items = tickets.filter(sees).filter((tk) => (!f.status || tk.status === f.status) && (!f.severity || tk.severity === f.severity) && (!f.category || tk.category === f.category) &&
          (!f.assignee || (f.assignee === "me" ? tk.assignee === phone : f.assignee === "none" ? !tk.assignee : user(tk.assignee ?? "").id === f.assignee)));
        return send(res, 200, { items: items.reverse().map((tk) => ({ ...ticketView(tk), creator: { ...person(tk.creator), systemRole: tk.creatorRole }, assigneeId: tk.assignee ? user(tk.assignee).id : null })), nextCursor: null });
      }
      const [, , , , id, action] = url.pathname.split("/");
      const tk = tickets.find((x) => x.id === id);
      if (!tk || !sees(tk)) return send(res, 404, error("NOT_FOUND"));
      const detail = () => ({
        ticket: { ...ticketView(tk), creator: { ...person(tk.creator), systemRole: tk.creatorRole }, assignee: person(tk.assignee) },
        events: tk.events.map((e) => ({ id: e.id, kind: e.kind, body: e.body, internal: e.internal, from: e.from, to: e.to, actor: person(e.actor), createdAt: e.createdAt })),
      });
      if (req.method === "GET") return send(res, 200, detail());
      if (req.method === "DELETE") {
        if (state.role !== "super_admin") return send(res, 403, error("FORBIDDEN"));
        tk.deleted = true;
        return send(res, 204);
      }
      if (tk.status === "closed") return send(res, 409, error("TICKET_STATUS"));
      if (action === "messages") {
        addEvent(tk, phone, "message", { body: body.body, internal: Boolean(body.internal) });
        return send(res, 201, detail());
      }
      if (action === "close") {
        addEvent(tk, phone, "closed", { from: tk.status, to: "closed" });
        tk.status = "closed";
        tk.closedAt = new Date().toISOString();
        return send(res, 200, detail());
      }
      if (req.method === "PATCH") {
        const moves = { open: ["in_progress", "resolved"], in_progress: ["open", "resolved"], reopened: ["in_progress", "resolved"], resolved: ["in_progress"] };
        if (body.status && body.status !== tk.status) {
          if (!moves[tk.status]?.includes(body.status)) return send(res, 409, error("TICKET_STATUS"));
          addEvent(tk, phone, "status_changed", { from: tk.status, to: body.status });
          tk.status = body.status;
        }
        if (body.severity && body.severity !== tk.severity) {
          addEvent(tk, phone, "severity_changed", { from: tk.severity, to: body.severity, internal: true });
          tk.severity = body.severity;
        }
        if (body.assigneeId !== undefined) {
          tk.assignee = body.assigneeId ? [...adminTwoFactor.keys()].find((p) => user(p).id === body.assigneeId) ?? null : null;
          addEvent(tk, phone, "assigned", { internal: true });
        }
        return send(res, 200, detail());
      }
    }
    // Operations (F12): shops, riders and deliveries, one seeded world per admin phone (tests run in parallel).
    if (url.pathname.startsWith("/v1/admin/shops") || url.pathname.startsWith("/v1/admin/riders") || url.pathname.startsWith("/v1/admin/delivery-jobs")) {
      const w = adminWorld(phone);
      const q = (k) => url.searchParams.get(k) ?? undefined;
      const parts = url.pathname.split("/").slice(3); // after /v1/admin
      if (route === "GET /v1/admin/shops") return send(res, 200, { items: w.shops.filter((s) => !q("status") || s.verificationStatus === q("status")).map(shopSummary), nextCursor: null });
      if (parts[0] === "shops" && parts[1]) {
        const shop = w.shops.find((s) => s.id === parts[1]);
        if (!shop) return send(res, 404, error("NOT_FOUND"));
        if (req.method === "GET" && !parts[2]) {
          const { branches, members, ...rest } = shop;
          return send(res, 200, { ...rest, branches, members });
        }
        if (req.method === "POST" && parts[2] === "verification") {
          const allowed = { verified: ["pending", "rejected", "suspended"], rejected: ["pending"], suspended: ["verified"] }[body.status];
          if (!allowed || (body.status !== "verified" && String(body.reason ?? "").trim().length < 3)) return send(res, 400, error("VALIDATION_FAILED"));
          if (!allowed.includes(shop.verificationStatus)) return send(res, 409, error("CONFLICT"));
          const previousStatus = shop.verificationStatus;
          shop.verificationStatus = body.status;
          w.audit.unshift({ action: "admin.shop_verification_changed", reason: body.reason ?? null });
          return send(res, 200, { id: shop.id, verificationStatus: shop.verificationStatus, previousStatus });
        }
      }
      if (route === "GET /v1/admin/riders") {
        const busy = new Set(w.jobs.filter((j) => ["assigned", "picked_up"].includes(j.status)).map((j) => j.riderId));
        return send(res, 200, { items: w.riders.filter((r) => !q("status") || r.status === q("status")).map((r) => ({ ...r, busy: busy.has(r.id) })), nextCursor: null });
      }
      if (route === "POST /v1/admin/riders") {
        if (!/^\+20(10|11|12|15)\d{8}$/.test(body.phone ?? "") || !["motorcycle", "car"].includes(body.vehicleType)) return send(res, 400, error("VALIDATION_FAILED"));
        if (w.riders.some((r) => r.phone === body.phone)) return send(res, 409, error("CONFLICT"));
        const rider = { id: uuid(61000 + ++adminSeq), phone: body.phone, displayName: null, vehicleType: body.vehicleType, status: "active", createdAt: new Date().toISOString() };
        w.riders.push(rider);
        return send(res, 201, { id: rider.id, phone: rider.phone, vehicleType: rider.vehicleType, status: "active" });
      }
      if (parts[0] === "riders" && parts[2] === "status" && req.method === "POST") {
        const rider = w.riders.find((r) => r.id === parts[1]);
        if (!rider) return send(res, 404, error("NOT_FOUND"));
        if (body.status === "suspended" && String(body.reason ?? "").trim().length < 3) return send(res, 400, error("VALIDATION_FAILED"));
        const previousStatus = rider.status;
        rider.status = body.status;
        return send(res, 200, { id: rider.id, status: rider.status, previousStatus });
      }
      if (route === "GET /v1/admin/delivery-jobs") return send(res, 200, { items: w.jobs.filter((j) => !q("status") || j.status === q("status")), nextCursor: null });
      if (parts[0] === "delivery-jobs" && parts[1] && req.method === "POST") {
        const job = w.jobs.find((j) => j.id === parts[1]);
        if (!job) return send(res, 404, error("NOT_FOUND"));
        if (parts[2] === "assign") {
          if (!["searching", "needs_assignment"].includes(job.status)) return send(res, 409, error("JOB_STATUS_CONFLICT"));
          if (job.itemsPiastres > 300000) return send(res, 409, error("RIDER_CASH_LIMIT"));
          const rider = w.riders.find((r) => r.id === body.riderId && r.status === "active");
          if (!rider) return send(res, 404, error("NOT_FOUND"));
          if (w.jobs.some((j) => j.riderId === rider.id && ["assigned", "picked_up"].includes(j.status))) return send(res, 409, error("RIDER_BUSY"));
          Object.assign(job, { status: "assigned", riderId: rider.id, assignedAt: new Date().toISOString() });
          return send(res, 200, job);
        }
        if (parts[2] === "codes" && parts[4] === "unlock") {
          if (!job.lockedCodes.includes(parts[3])) return send(res, 409, error("CONFLICT"));
          job.lockedCodes = job.lockedCodes.filter((k) => k !== parts[3]);
          return send(res, 200, job);
        }
      }
      return send(res, 404, error("NOT_FOUND"));
    }
    if (url.pathname.startsWith("/v1/admin/ledger")) {
      const m = moneyWorld(phone);
      const me = user(phone);
      const q = (k) => url.searchParams.get(k) ?? undefined;
      const parts = url.pathname.split("/").slice(4); // after /v1/admin/ledger
      if (route === "GET /v1/admin/ledger/balances") {
        return send(res, 200, { items: m.accounts.filter((a) => (!q("kind") || a.kind === q("kind")) && (!q("ownerId") || a.ownerId === q("ownerId"))) });
      }
      const list = parts[0] === "settlements" ? m.settlements : parts[0] === "adjustments" ? m.adjustments : null;
      if (list && req.method === "GET" && !parts[1]) {
        return send(res, 200, { items: list.filter((x) => !q("status") || x.status === q("status")), nextCursor: null });
      }
      const requested = { status: "pending", requestedBy: me.id, requestedByPhone: phone, decidedBy: null, decidedByPhone: null, createdAt: new Date().toISOString(), decidedAt: null };
      if (route === "POST /v1/admin/ledger/settlements") {
        const owner = Object.values(m.owners).find((o) => o.id === body.ownerId);
        const note = String(body.note ?? "").trim();
        if (!owner || note.length < 3 || !(body.cashHandedOverPiastres > 0 || body.paidPiastres > 0)) return send(res, 400, error("VALIDATION_FAILED"));
        const s = { id: uuid(64000 + ++adminSeq), kind: body.kind, ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone, cashHandedOverPiastres: body.cashHandedOverPiastres ?? 0, paidPiastres: body.paidPiastres ?? 0, note, ...requested, transactionId: null };
        m.settlements.unshift(s);
        return send(res, 201, s);
      }
      if (route === "POST /v1/admin/ledger/adjustments") {
        const owner = Object.values(m.owners).find((o) => o.id === body.ownerId) ?? null;
        if (!Number.isSafeInteger(body.amountPiastres) || body.amountPiastres === 0 || String(body.reason ?? "").trim().length < 3) return send(res, 400, error("VALIDATION_FAILED"));
        const a = { id: uuid(64000 + ++adminSeq), account: body.account, ownerId: owner?.id ?? null, ownerName: owner?.name ?? null, ownerPhone: owner?.phone ?? null, amountPiastres: body.amountPiastres, reason: body.reason.trim(), ...requested };
        m.adjustments.unshift(a);
        return send(res, 201, a);
      }
      if (list && parts[1] && req.method === "POST" && ["approve", "reject"].includes(parts[2])) {
        const item = list.find((x) => x.id === parts[1]);
        if (!item) return send(res, 404, error("NOT_FOUND"));
        if (item.status !== "pending") return send(res, 409, error(parts[0] === "settlements" ? "SETTLEMENT_DECIDED" : "ADJUSTMENT_DECIDED"));
        if (parts[2] === "approve" && item.requestedBy === me.id) return send(res, 403, error("SECOND_APPROVER_REQUIRED"));
        Object.assign(item, { status: parts[2] === "approve" ? "approved" : "rejected", decidedBy: me.id, decidedByPhone: phone, decidedAt: new Date().toISOString() });
        if (item.status === "approved") {
          const acct = (kind) => m.accounts.find((a) => a.kind === kind && a.ownerId === item.ownerId);
          if (parts[0] === "adjustments") {
            const a = m.accounts.find((x) => x.kind === item.account && x.ownerId === item.ownerId);
            if (a) a.balancePiastres += item.amountPiastres;
          } else if (item.kind === "rider") {
            acct("rider_cash").balancePiastres -= item.cashHandedOverPiastres;
            acct("rider_wallet").balancePiastres += item.paidPiastres;
          } else acct("shop_balance").balancePiastres -= item.paidPiastres;
        }
        return send(res, 200, item);
      }
      if (route === "GET /v1/admin/ledger/reconciliations") return send(res, 200, { items: m.reconciliations.slice(0, Number(q("limit") ?? 10)) });
      if (route === "POST /v1/admin/ledger/reconciliations") {
        const run = { id: uuid(64000 + ++adminSeq), ok: true, accountsChecked: m.accounts.length, mismatches: [], unbalancedTransactions: [], createdAt: new Date().toISOString() };
        m.reconciliations.unshift(run);
        return send(res, 201, run);
      }
      return send(res, 404, error("NOT_FOUND"));
    }
    if (route === "GET /v1/admin/leads") {
      const type = url.searchParams.get("type");
      return send(res, 200, { items: LEADS.filter((l) => !type || l.type === type), nextCursor: null });
    }
    if (route === "GET /v1/admin/leads/export") {
      const type = url.searchParams.get("type");
      res.writeHead(200, { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Credentials": "true", "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="dawarly-leads.csv"', "Cache-Control": "private, no-store" });
      return res.end("\uFEFFtype,name,phone\n" + LEADS.filter((l) => !type || l.type === type).map((l) => `${l.type},${l.name},${l.phone}`).join("\n") + "\n");
    }
    if (route === "GET /v1/admin/audit-events") {
      const at = (h) => new Date(Date.now() - h * 3600000).toISOString();
      const events = [
        { id: uuid(65003), occurredAt: at(1), action: "admin.shop_verification_changed", actorUserId: `u-${phone}`, actorPhone: phone, organizationId: uuid(60001), targetType: "organization", targetId: uuid(60001), before: { verificationStatus: "pending" }, after: { verificationStatus: "verified" }, metadata: null, ip: null, requestId: "mock" },
        { id: uuid(65002), occurredAt: at(5), action: "ledger.settlement_requested", actorUserId: "u-+201000000001", actorPhone: "+201000000001", organizationId: null, targetType: "ledger_settlement", targetId: uuid(65100), before: null, after: { cashHandedOverPiastres: 87000, paidPiastres: 86500 }, metadata: null, ip: null, requestId: "mock" },
        { id: uuid(65001), occurredAt: at(30), action: "order.placed", actorUserId: null, actorPhone: null, organizationId: null, targetType: "order", targetId: uuid(65200), before: null, after: null, metadata: { subOrders: 2 }, ip: null, requestId: "mock" },
      ];
      const q = (k) => url.searchParams.get(k);
      return send(res, 200, { items: events.filter((e) => (!q("action") || e.action === q("action")) && (!q("targetId") || e.targetId === q("targetId")) && (!q("actorUserId") || e.actorUserId === q("actorUserId"))), nextCursor: null });
    }
    return send(res, 404, error("NOT_FOUND"));
  }

  // Notifications (B16): rendered in the requested language, like the API.
  if (url.pathname.startsWith("/v1/me/notifications")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const feed = feeds.get(phone) ?? [];
    feeds.set(phone, feed);
    if (route === "GET /v1/me/notifications") {
      const en = url.searchParams.get("locale") === "en";
      const items = [...feed].reverse().map((n) => ({
        ...n,
        title: en ? "Order placed" : "تم استلام طلبك",
        body: en ? "We sent it to the shops." : "أرسلناه للمحلات.",
      }));
      return send(res, 200, { items, nextCursor: null, unreadCount: feed.filter((n) => !n.readAt).length });
    }
    if (route === "POST /v1/me/notifications/read") {
      for (const n of feed) n.readAt ??= new Date().toISOString();
      return send(res, 204);
    }
  }

  // Own account: profile, password, sessions.
  if (route === "PATCH /v1/me/profile") {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    if ("displayName" in body && body.displayName !== null && (typeof body.displayName !== "string" || body.displayName.length > 60)) return send(res, 400, error("VALIDATION_FAILED"));
    if ("locale" in body && !["ar", "en"].includes(body.locale)) return send(res, 400, error("VALIDATION_FAILED"));
    const next = { ...(profiles.get(phone) ?? {}), ...body };
    if (next.displayName === "") next.displayName = null;
    profiles.set(phone, next);
    return send(res, 200, { user: user(phone) });
  }
  if (route === "POST /v1/me/password") {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    if (body.currentPassword !== (passwords.get(phone) ?? "secret-pass")) return send(res, 400, error("INVALID_CREDENTIALS"));
    if (typeof body.newPassword !== "string" || body.newPassword.length < 8) return send(res, 400, error("VALIDATION_FAILED"));
    passwords.set(phone, body.newPassword);
    for (const [key, value] of sessions) if (value === phone && key !== token) sessions.delete(key);
    return send(res, 204);
  }
  if (url.pathname.startsWith("/v1/me/sessions")) {
    if (!phone) return send(res, 401, error("UNAUTHENTICATED"));
    const mine = [...sessions].filter(([, value]) => value === phone).map(([key]) => ({ key, ...sessionInfo.get(key) }));
    if (route === "GET /v1/me/sessions") {
      return send(res, 200, {
        items: mine.map((s) => ({ id: s.id, current: s.key === token, createdAt: s.createdAt, lastActiveAt: s.createdAt, expiresAt: "2027-12-14T00:00:00.000Z", userAgent: s.userAgent, ip: "127.0.0.1" })),
      });
    }
    if (route === "POST /v1/me/sessions/revoke-others") {
      const others = mine.filter((s) => s.key !== token);
      for (const s of others) sessions.delete(s.key);
      return send(res, 200, { revoked: others.length });
    }
    if ((match = route.match(/^DELETE \/v1\/me\/sessions\/([^/]+)$/))) {
      const found = mine.find((s) => s.id === match[1]);
      if (!found) return send(res, 404, error("NOT_FOUND"));
      sessions.delete(found.key);
      return send(res, 204, undefined, found.key === token ? { "Set-Cookie": clear } : {});
    }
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

  function startSession(res, phone, isNewUser, extraCookies = []) {
    // Admins (phones ending 9999 or 8888, or granted): no session yet, the second step first (as the API).
    const isAdmin = adminTwoFactor.has(phone) || phone.endsWith("9999") || phone.endsWith("8888");
    if (isAdmin && !extraCookies.length) {
      if (!adminTwoFactor.has(phone)) {
        adminTwoFactor.set(phone, { role: phone.endsWith("8888") ? "super_admin" : "admin", enabled: false, verified: new Map(), grantedAt: "2026-12-14T00:00:00.000Z" });
      }
      const challenge = `ch-${Math.random().toString(36).slice(2)}`;
      challenges.set(challenge, { phone, isNewUser });
      return send(res, 200, { twoFactor: { setup: !adminTwoFactor.get(phone).enabled } }, {
        "Set-Cookie": [`dawarly_2fa=${challenge}; Path=/v1/auth/2fa; HttpOnly; SameSite=Lax; Max-Age=300`],
      });
    }
    const issued = `tok-${Math.random().toString(36).slice(2)}`;
    sessions.set(issued, phone);
    sessionInfo.set(issued, { id: uuid(60000 + sessionInfo.size), createdAt: new Date().toISOString(), userAgent: req.headers["user-agent"] ?? null });
    if (isAdmin) adminTwoFactor.get(phone).verified.set(issued, Date.now());
    return send(res, 200, { user: user(phone), isNewUser }, {
      "Set-Cookie": [`dawarly_at=${issued}; Path=/; HttpOnly; SameSite=Lax`, ...extraCookies],
    });
  }

  // The admin second step (no session yet; the challenge cookie only).
  if (route === "POST /v1/auth/2fa/setup" || route === "POST /v1/auth/2fa/complete") {
    const challengeToken = cookies(req).dawarly_2fa;
    const challenge = challengeToken && challenges.get(challengeToken);
    if (!challenge) return send(res, 401, error("SECOND_STEP_EXPIRED"));
    const state = adminTwoFactor.get(challenge.phone);
    if (route === "POST /v1/auth/2fa/setup") {
      if (state.enabled) return send(res, 409, error("TWO_FACTOR_ALREADY_ENABLED"));
      return send(res, 200, { secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", otpauthUri: "otpauth://totp/Dawarly:admin?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Dawarly" });
    }
    if (body.code !== "123456") return send(res, 400, error("TWO_FACTOR_INVALID"));
    state.enabled = true;
    challenges.delete(challengeToken);
    return startSession(res, challenge.phone, challenge.isNewUser, ["dawarly_2fa=; Path=/v1/auth/2fa; Max-Age=0; HttpOnly; SameSite=Lax"]);
  }

  switch (route) {
    case "GET /health":
      return send(res, 200, { status: "ok" });
    case "POST /v1/auth/otp/request":
      return send(res, 202, { expiresInSeconds: 300, resendAfterSeconds: 60 });
    case "POST /v1/auth/login": {
      // "secret-pass" signs any number in; "locked-pass" is a locked number.
      if (body.password === "locked-pass") return send(res, 429, error("LOGIN_LOCKED"));
      if (body.password !== (passwords.get(body.phone) ?? "secret-pass")) return send(res, 401, error("INVALID_CREDENTIALS"));
      return startSession(res, body.phone, false);
    }
    case "POST /v1/auth/password/setup": {
      if (body.code === "999999") return send(res, 429, error("OTP_LOCKED"));
      if (body.code !== "123456") return send(res, 400, error("OTP_INVALID"));
      if (typeof body.password !== "string" || body.password.length < 8) return send(res, 400, error("VALIDATION_FAILED"));
      return startSession(res, body.phone, true);
    }
    case "GET /v1/auth/demo":
      if (!demoAccountsOn) return send(res, 404, error("NOT_FOUND"));
      return send(res, 200, { accounts: Object.keys(DEMO_PHONES).map((account) => ({ account, displayName: account })) });
    case "POST /v1/auth/demo": {
      if (!demoAccountsOn) return send(res, 404, error("NOT_FOUND"));
      const demoPhone = DEMO_PHONES[body.account];
      if (!demoPhone) return send(res, 400, error("VALIDATION_FAILED"));
      if (body.account === "shop_staff") shopRoles.set(demoPhone, "staff");
      return startSession(res, demoPhone, false);
    }
    case "POST /v1/auth/access-link/check":
    case "POST /v1/auth/access-link": {
      if (!accessLinksOn) return send(res, 404, error("NOT_FOUND"));
      const link = accessLinks.get(body.token);
      if (!link) return send(res, 400, error("ACCESS_LINK_INVALID"));
      if (route === "POST /v1/auth/access-link/check") {
        return send(res, 200, { phoneMasked: `${link.phone.slice(0, 5)}*****${link.phone.slice(-3)}`, isNewUser: link.isNewUser });
      }
      if (typeof body.password !== "string" || body.password.length < 8) return send(res, 400, error("VALIDATION_FAILED"));
      accessLinks.delete(body.token);
      passwords.set(link.phone, body.password);
      for (const [key, value] of sessions) if (value === link.phone) sessions.delete(key);
      return startSession(res, link.phone, link.isNewUser);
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
        ? [{ id: "o1", type: "parts_shop", name: "El Nour Parts", phone: "+2035551234", verificationStatus: "pending", createdAt: "2026-12-14T00:00:00.000Z", role: shopRoles.get(phone) ?? "owner", permissions: permissionsOf(phone) }]
        : [];
      return send(res, 200, { items });
    }
    case "POST /v1/leads":
      return send(res, 202, { status: "received" });
    default:
      return send(res, 404, error("NOT_FOUND"));
  }
}).listen(PORT, () => console.log(`mock API on ${PORT}`));
