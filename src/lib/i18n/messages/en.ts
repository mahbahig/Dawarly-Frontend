import type { Messages } from "./ar";

export const en: Messages = {
  meta: {
    title: "Dawarly | Car and motorcycle spare parts",
    description:
      "Find car and motorcycle spare parts in Alexandria and order them from trusted shops. Cash on delivery.",
  },
  common: {
    brand: "Dawarly",
    loading: "Loading",
    comingSoon: "Coming soon",
    backHome: "Back to home",
    skipToContent: "Skip to content",
  },
  language: {
    switchTo: "العربية",
    switchLabel: "التبديل إلى العربية",
  },
  home: {
    title: "Dawarly",
    tagline: "Car and motorcycle spare parts from trusted shops in Alexandria.",
  },
  landing: {
    nav: { buyers: "For buyers", shops: "For shops", riders: "For riders", faq: "FAQ" },
    hero: {
      badge: "Coming soon to Alexandria",
      title: "Car and motorcycle spare parts from trusted Alexandria shops",
      subtitle:
        "Search by your vehicle, compare prices across shops, and order from several shops at once. Pay cash on delivery; a Dawarly rider brings it to you.",
      ctaShop: "Register your shop",
      ctaRider: "Join as a rider",
      previewLabel: "Preview",
      previewVehicle: "Toyota Corolla 2015",
      previewPart: "Oil filter",
      previewShops: "3 shops have this part",
    },
    buyers: {
      title: "How Dawarly works",
      steps: [
        { title: "Choose your vehicle", body: "Pick the make, model and year, and see only the parts that fit it." },
        { title: "Compare offers", body: "See price, condition and warranty at every verified shop, and choose what suits you." },
        { title: "Receive and pay cash", body: "A Dawarly rider brings your order from the shops to your door. You pay on delivery." },
      ],
    },
    shops: {
      title: "For shop owners",
      intro: "Show your parts to everyone looking for them in Alexandria.",
      points: [
        "Buyers looking for parts for their exact vehicle.",
        "Only verified shops can sell.",
        "A Dawarly rider collects the order at your shop and pays you the full price in cash at pickup.",
        "Your stock and orders in one place, and you can download your data at any time.",
      ],
      formTitle: "Register your shop",
    },
    riders: {
      title: "For riders",
      intro: "Work when it suits you and get paid for every delivery.",
      points: [
        "A fixed, known fee for every delivery.",
        "You decide when you work.",
        "Clear cash rules: you pay the shop at pickup and collect from the buyer at delivery.",
        "You need a motorcycle or car and a smartphone.",
      ],
      formTitle: "Join as a rider",
    },
    pilot: {
      title: "Starting in Alexandria",
      body: "We are preparing a first pilot in Alexandria with a limited number of shops and riders. Sign up now to be among the first.",
    },
    faq: {
      title: "Frequently asked questions",
      items: [
        { q: "Is Dawarly available now?", a: "Not yet. We are preparing the pilot in Alexandria. Sign up and we will contact you before launch." },
        { q: "How do I pay?", a: "Cash on delivery. You pay the rider for the parts plus the delivery fee when your order arrives." },
        { q: "Who can sell on Dawarly?", a: "Only shops whose details we have reviewed and verified." },
        { q: "Does signing up cost a shop anything?", a: "Signing up is free. We will explain the terms to each shop before launch." },
        { q: "Which vehicles?", a: "Cars and motorcycles." },
      ],
    },
    footer: { city: "Alexandria, Egypt", rights: "All rights reserved" },
  },
  leads: {
    fields: {
      name: "Name",
      phone: "Mobile number",
      phoneHint: "Example: 01012345678",
      area: "Area",
      areaPlaceholder: "Choose your area",
      shopName: "Shop name",
      shopType: "Shop type",
      vehicleType: "Vehicle",
      consent: "I agree that Dawarly may contact me about this sign-up and keep my details for that purpose.",
      website: "Leave this empty",
    },
    shopTypes: { parts_shop: "Parts shop", repair_shop: "Repair shop", both: "Both" },
    vehicleTypes: { motorcycle: "Motorcycle", car: "Car" },
    errors: {
      name: "Enter your name (at least 2 letters).",
      phone: "Enter a valid Egyptian mobile number.",
      area: "Choose your area.",
      shopName: "Enter the shop name.",
      shopType: "Choose the shop type.",
      vehicleType: "Choose your vehicle.",
      consent: "Please agree so we can contact you.",
      summary: "Check the highlighted fields.",
    },
    submit: "Sign up",
    submitting: "Sending",
    successTitle: "Thank you! We received your sign-up.",
    successBody: "We will contact you before launch.",
  },
  notFound: {
    title: "Page not found",
    description: "This page may have moved, or the link is wrong.",
  },
  condition: {
    new: "New",
    used: "Used",
    refurbished: "Refurbished",
  },
  errors: {
    VALIDATION_FAILED: "Some details are not valid. Check the highlighted fields.",
    BAD_REQUEST: "The request could not be completed.",
    UNAUTHENTICATED: "Sign in to continue.",
    FORBIDDEN: "You do not have permission to do this.",
    NOT_FOUND: "Not found.",
    CONFLICT: "This conflicts with the current data.",
    PAYLOAD_TOO_LARGE: "The request is too large.",
    RATE_LIMITED: "Too many attempts. Try again in a moment.",
    SERVICE_UNAVAILABLE: "The service is temporarily unavailable.",
    INTERNAL_ERROR: "Something went wrong. Try again.",
    NETWORK_ERROR: "Could not connect. Check your internet and try again.",
    INVALID_RESPONSE: "Something unexpected happened. Try again.",
    unknown: "Something went wrong. Try again.",
    reference: "Reference",
  },
};
