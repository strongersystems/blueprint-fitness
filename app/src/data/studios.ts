/**
 * Single source of truth for the three studios.
 *
 * Drives: the locations page, the studio landing pages (/hackney/kickstart …),
 * the studio next-steps pages, the cancellation lightbox form ids, and the
 * per-studio HighLevel tracking scripts.
 *
 * Adding a fourth studio = one entry here; every route generates itself.
 */
import { sessionsLine } from './timetables';

export interface Studio {
  slug: string;
  name: string;
  /** value submitted as "location" on the general enquiry form */
  formValue: string;
  addressLines: string[];
  /**
   * The same address again, split the way schema.org wants it. Derived is not
   * good enough here: addressLines is written for a human to read, and its
   * second line is a locality at two studios but a road at Leytonstone, so
   * splitting it by position dropped "Leytonstone High Road" from that
   * studio's structured address entirely.
   *
   * `locality` is the district, not "London". All three ARE in London, but
   * saying so three times tells Google nothing about which one is near you —
   * the district is the whole local signal.
   */
  streetAddress: string;
  locality: string;
  postcode: string;
  /**
   * Exact door coordinates, so the map drops a single pin instead of running a
   * text search. A ?q=<address> embed asks Google to *search*, which is why the
   * old maps showed a scatter of neighbouring businesses and, once clicked,
   * opened a results list rather than the studio. ?q=<lat>,<lng> pins.
   * Sources: Hackney and Leytonstone are the studios' own OpenStreetMap nodes;
   * South Woodford is Google's own listing for the Raven Road unit.
   */
  lat: number;
  lng: number;
  email: string;
  /** WhatsApp number in wa.me form: country code, digits only, no + or spaces.
      Taken from each studio's GoHighLevel sub-account phone. */
  whatsapp: string;
  hours: string;
  /**
   * Opening hours in schema.org form, for the LocalBusiness JSON-LD. Only
   * stated where the studio's own `hours` line gives real times — Leytonstone's
   * reads "early 'til late", which is not a time, and guessing it from the
   * class timetable would be inventing a fact about a business. null omits the
   * property rather than publishing a number nobody has confirmed.
   */
  openingHours: { days: string[]; opens: string; closes: string }[] | null;
  /**
   * Per-studio facts that used to be written into the templates as if they
   * were true everywhere. They are not: Hackney is closed on Sundays and has
   * no 100+ weekly session count to stand behind.
   */
  /** how the open days read in prose, e.g. "7 days a week" */
  openDaysLine: string;
  /** weekly session-count claim for the hero stat; null = omit the stat */
  weeklySessions: string | null;
  /** the "unlimited classes" line on the sign-up page; null where there are no classes */
  classesLine: string | null;
  /**
   * Whether the studio runs TEAM (group conditioning) classes alongside SGPT.
   * Hackney does not — it is SGPT only — and every "unlimited classes" or
   * "unlimited TEAM sessions" promise on its pages and emails was copied from
   * the other two studios. Copy that mentions classes checks this.
   */
  teamSessions: boolean;
  /** shown with the membership prices where they are a time-limited rate; null otherwise */
  pricingNote: string | null;
  /** the reassurance headline on the next-steps page */
  reassure: { emphasis: string; tail: string };
  /**
   * Monthly membership prices. They are NOT the same at every studio — Hackney
   * is dearer across the board — which is why each studio has its own
   * memberships page rather than one shared price list.
   */
  memberships: { sgpt12: string; sgpt8: string; sgpt4: string };
  /**
   * The 30-Day Kickstart price at this studio. It is NOT the same everywhere,
   * and it used to be one site-wide £169, which overstated it at South
   * Woodford and Leytonstone. This must match what the studio's sign-up form
   * actually charges (`signupFormId` — the price is on its GHL product), or
   * the page advertises one figure and the card is charged another.
   */
  kickstartPrice: string;
  /** most people one coach trains at once: six at South Woodford, five at Leytonstone and Hackney (Matt, 27 Nov 2026) */
  perCoach: number;
  perCoachWord: string;
  /** short line used as the eyebrow on studio pages */
  eyebrow: string;
  blurb: string;
  /** the one sentence under the Kickstart page headline (28 Nov 2026: the two hero paragraphs merged into one) */
  heroLine: string;
  /** hero + supporting imagery (files already in public/img) */
  heroImage: string;
  heroImageAlt: string;
  /** GoHighLevel */
  locationId: string;
  cancellationFormId: string;
  cancellationFormHeight: number;
  /** the studio's live Kickstart payment form (embedded on its sign-up page) */
  signupFormId: string;
  signupFormName: string;
  signupFormHeight: number;
  /** route of that studio's own sign-up page, e.g. signup-hackney */
  signupPath: string;
  /**
   * Per-studio HighLevel tracking snippet.
   * PASTE THE REAL SNIPPET BODY HERE (Settings → Business Profile → Tracking
   * Code in each sub-account). Leave as null until supplied — the Tracking
   * component simply renders nothing while it is null.
   */
  trackingScript: string | null;
}

export const studios: Studio[] = [
  {
    slug: 'south-woodford',
    perCoach: 6,
    perCoachWord: 'six',
    name: 'South Woodford',
    formValue: 'South Woodford',
    addressLines: ['4 Raven Road', 'South Woodford, London'],
    streetAddress: '4 Raven Road',
    locality: 'South Woodford',
    postcode: 'E18 1HB',
    lat: 51.594893,
    lng: 0.036263,
    email: 'southwoodford@blueprintfitnessldn.com',
    whatsapp: '447538298457',
    /* Was "Open 6am–9pm every day, with 100+ sessions a week"; the timetable shows neither (18 Dec 2026). */
    hours: sessionsLine('south-woodford'),
    openingHours: null,
    openDaysLine: '7 days a week',
    weeklySessions: null,
    classesLine: 'Unlimited classes on top of your sessions',
    teamSessions: true,
    pricingNote: null,
    reassure: { emphasis: 'completely normal', tail: 'and it soon passes.' },
    memberships: { sgpt12: '£239', sgpt8: '£219', sgpt4: '£189' },
    kickstartPrice: '£149',
    eyebrow: 'Where it all started',
    heroLine: 'The original Blueprint, where you train in a small group of no more than six with a coach who plans every session around you.',
    blurb:
      'The original Blueprint, with a thriving community and coached group training built around strength, conditioning and consistency.',
    heroImage: 'img/bf-sw-session.jpg',
    heroImageAlt: 'Mid-session on the South Woodford training floor',
    locationId: 'cquQsieyBZx9vRgEqBge',
    cancellationFormId: 'sGRVF4TDOJuG1B55SN95',
    cancellationFormHeight: 661,
    signupFormId: 'whRaBe5nmwPZPhADC580',
    signupFormName: '30 Day Kickstart Payment',
    signupFormHeight: 716,
    signupPath: 'signup-southwoodford',
    trackingScript:
      '<script src="https://link.stronger.systems/js/external-tracking.js" ' +
      'data-tracking-id="tk_aec9d659c5e84a3383569603f1a02f88"></script>',
  },
  {
    slug: 'leytonstone',
    perCoach: 5,
    perCoachWord: 'five',
    name: 'Leytonstone',
    formValue: 'Leytonstone',
    addressLines: ['Unit 3, Hitchcock Business Centre', 'Leytonstone High Road, London'],
    streetAddress: 'Unit 3, Hitchcock Business Centre, Leytonstone High Road',
    locality: 'Leytonstone',
    postcode: 'E11 4RE',
    lat: 51.563245,
    lng: 0.009025,
    email: 'leytonstone@blueprintfitnessldn.com',
    whatsapp: '447947790035',
    hours: sessionsLine('leytonstone'),   /* was "Open early 'til late, 7 days a week"; no Sunday sessions on the timetable */
    /* "early 'til late" is not a time; the team need to confirm the real ones. */
    openingHours: null,
    openDaysLine: 'Monday to Saturday',
    weeklySessions: null,
    classesLine: 'Unlimited classes on top of your sessions',
    teamSessions: true,
    pricingNote: null,
    reassure: { emphasis: 'completely normal', tail: 'and it soon passes.' },
    memberships: { sgpt12: '£239', sgpt8: '£219', sgpt4: '£189' },
    kickstartPrice: '£149',
    eyebrow: 'Progress you can measure',
    heroLine: 'Train in a small group of no more than five, with a programme written around you and progress you can measure.',
    blurb:
      'Small group coaching built around progress you can measure, with programmes written by coaches who genuinely care how you’re getting on.',
    heroImage: 'img/bf-bench-room.jpg',
    heroImageAlt: 'The training floor mid-session at Blueprint Fitness Leytonstone',
    locationId: 'mztjJyXHNWiEotc8ItXP',
    cancellationFormId: 'CRXo5oPCz8vG0Wf1qKrD',
    cancellationFormHeight: 600,
    signupFormId: 'opDyyE9aOFpEeFIFKiWI',
    signupFormName: 'Kickstart Purchase',
    signupFormHeight: 716,
    signupPath: 'signup-leytonstone',
    trackingScript:
      '<script src="https://link.stronger.systems/js/external-tracking.js" ' +
      'data-tracking-id="tk_feff3ad595f64c029eab0771634d520c"></script>',
  },
  {
    slug: 'hackney',
    perCoach: 5,
    perCoachWord: 'five',
    name: 'Hackney',
    formValue: 'Hackney',
    addressLines: ['Arch 195, Morning Lane', 'Hackney, London'],
    streetAddress: 'Arch 195, Morning Lane',
    locality: 'Hackney',
    postcode: 'E9 6LJ',
    lat: 51.547289,
    lng: -0.050239,
    email: 'hackney@blueprintfitnessldn.com',
    whatsapp: '447944690356',
    /* Was "Mon–Fri 6am–9pm · Sat 8–11am · Closed Sunday"; the team's Nov 2026 timetable has a 7am Saturday session. */
    hours: sessionsLine('hackney'),
    openingHours: [
      { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '06:00', closes: '21:00' },
      { days: ['Saturday'], opens: '07:00', closes: '11:00' },
    ],
    openDaysLine: 'Monday to Saturday',
    weeklySessions: null,
    /* SGPT only — no TEAM classes at Hackney, so no classes line */
    classesLine: null,
    teamSessions: false,
    /* Paul's founder-rate card (Drive, 22 Dec 2026): 15% off £279 / £239 / £199. Nick to a member, 19 Dec: the
       couples/NHS/services 10% is on the standard prices, not on top of founder rates. */
    pricingNote: 'Founder rates: 15% off our standard prices of £279, £239 and £199, while the founders offer runs. The 10% couples, NHS and services discount comes off the standard prices, not on top of founder rates.',
    reassure: { emphasis: 'okay', tail: 'and we can help you from here!' },
    /* Founders' rates, per Nick (Oct 2026). The standard rates after the offer
       were £279 / £239 / £199. Change here AND in research/ghl/emails/render.mjs,
       then redeploy the Hackney templates. */
    memberships: { sgpt12: '£237', sgpt8: '£203', sgpt4: '£169' },
    /* Founders offer, matching the £129 price on the Hackney sign-up form's
       product. When the offer ends this goes to '£169' — change it here AND in
       research/ghl/emails/render.mjs, then redeploy the Hackney templates and
       update the form's product price in GHL so all three agree. */
    kickstartPrice: '£129',
    eyebrow: 'The newest one, now open',
    heroLine: 'Our newest studio, in a railway arch off Morning Lane, where you train in a small group of no more than five on brand-new kit.',
    blurb:
      'Our newest studio, tucked into a railway arch just off Morning Lane, with the same warm welcome and brand-new kit.',
    heroImage: 'img/bf-arch-floor.jpg',
    heroImageAlt: 'Inside the Hackney arch studio',
    locationId: '147m777NnBtnn7yLrsdb',
    cancellationFormId: 'zqqA4jVAOEMR7yq3UhEt',
    cancellationFormHeight: 640,
    signupFormId: 'jYU61MRL886o2IM2neIC',
    signupFormName: 'Hackney Kickstart Purchase',
    signupFormHeight: 716,
    signupPath: 'signup-hackney',
    trackingScript:
      '<script src="https://link.stronger.systems/js/external-tracking.js" ' +
      'data-tracking-id="tk_959536f8daf54d288a44ce0bc72d180e"></script>',
  },
];

export const studioBySlug = (slug: string) =>
  studios.find((s) => s.slug === slug);

/**
 * Google Maps URLs for a studio.
 *
 * Both forms take coordinates, never an address string. Google treats ?q=<text>
 * as a search: the embed then renders whatever businesses it matched nearby and
 * the click-through opens a results page. Coordinates are unambiguous — one pin,
 * in the right place, and the same place when the visitor taps through.
 */
export function mapEmbed(s: Studio, zoom = 17): string {
  const label = encodeURIComponent(`Blueprint Fitness ${s.name}`).replace(/%20/g, '+');
  return `https://maps.google.com/maps?q=${s.lat},${s.lng}(${label})&z=${zoom}&hl=en&output=embed`;
}

/** Google's documented Maps URL API: drops a pin at the exact coordinates. */
export function mapLink(s: Studio): string {
  return `https://www.google.com/maps/search/?api=1&query=${s.lat}%2C${s.lng}`;
}

/** Kickstart price as a number, for arithmetic. */
export const kickstartPounds = (s: Studio) => Number(s.kickstartPrice.replace(/[^0-9.]/g, ''));

/** "under £5 a day" — worked out from the price, so it cannot outlive a price change. */
export const kickstartPerDay = (s: Studio) => `under £${Math.ceil(kickstartPounds(s) / 30)} a day`;

/**
 * The Kickstart price across every studio, in words, for pages that are not
 * about one studio: "£149 at South Woodford and Leytonstone, and £169 at
 * Hackney". Grouped by price so two studios on the same figure read as one.
 */
export function kickstartPriceLine(): string {
  const byPrice = new Map<string, string[]>();
  for (const s of studios) byPrice.set(s.kickstartPrice, [...(byPrice.get(s.kickstartPrice) ?? []), s.name]);
  const and = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
  const parts = [...byPrice].map(([price, names]) => `${price} at ${and(names)}`);
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

/** The lowest Kickstart price, for "from £x". */
export const kickstartFrom = () => `£${Math.min(...studios.map(kickstartPounds))}`;
