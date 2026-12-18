/**
 * Every question and answer on the site (Matt, 18 Dec 2026: "an FAQ section and
 * FAQ page to the same standard and depth as ETC", theetc.fit/faq).
 *
 * One place for all of it: /faq/ shows every question; the home, Kickstart,
 * locations, studio Kickstart and studio membership pages show the ones whose
 * `on` names them; /llms.txt and /faq.json (which the ad landing pages copy) are
 * built from it too. So a fact is written once and said the same way everywhere.
 *
 * Rules for the words (the same as the rest of the site): only what Blueprint's
 * own pages, timetables, terms and team say; plain, warm British English; no
 * urgency or scarcity; facts that differ by studio (people per coach, hours,
 * classes, prices) come from studios.ts, never typed in twice. A question with
 * no answer we can stand behind is left out rather than guessed.
 */
import type { Studio } from './studios';
import { studios, kickstartPerDay } from './studios';
import { tiers, terms, priceOf } from './memberships';
import type { FaqGroup } from './faq-lib';
import gettingHere from './gettingHere.json';
import { timetables } from './timetables';

const by = Object.fromEntries(studios.map((s) => [s.slug, s]));
const SW = by['south-woodford'], LS = by['leytonstone'], HK = by['hackney'];
type Row = { place: string; min: number; how: string };
const GH = gettingHere as unknown as Record<string, Row[]>;

const SITE = '';                                    // links are site-relative; faq.json makes them absolute
const link = (href: string, text: string) => `<a href="${SITE}${href}">${text}</a>`;
const maps = (s: Studio) => `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`;
const addr = (s: Studio) => `${s.addressLines.join(', ')} ${s.postcode}`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const others = (s: Studio) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][s.perCoach - 1];
const ghLine = (s: Studio) => list((GH[s.slug] || []).map((r) => `${r.place} (${r.min} min ${r.how === 'walk' ? 'walk' : 'drive'})`));
const studioPage = (s: Studio) => link(`/${s.slug}/kickstart/`, `Blueprint ${s.name}`);
const ratioAll = `never more than ${SW.perCoachWord} people per coach at South Woodford, and never more than ${LS.perCoachWord} at Leytonstone and Hackney`;
const ratio = (s?: Studio) => (s ? `never more than ${s.perCoachWord} people per coach` : ratioAll);
const teamStudios = studios.filter((s) => s.teamSessions);
/** When sessions run, read from the studio's own timetable (first to last start time), so it can't drift from the grid. */
const DAY: Record<string, string> = { Sat: 'Saturday', Sun: 'Sunday' };
const span = (rows: { time: string; days: Record<string, string[]> }[], day?: string) => {
  const ts = rows.filter((r) => (day ? r.days[day]?.length : Object.values(r.days).some((l) => l.length))).map((r) => r.time.replace(':00', ''));
  return ts.length ? `between ${ts[0]} and ${ts[ts.length - 1]}` : '';
};
export const when = (s: Studio) => {
  const t = timetables[s.slug];
  if (!t) return '';
  const wk = span(t.weekdays);
  const days = t.weekendCols.filter((d) => t.weekend.some((r) => r.days[d]?.length));
  const spans = days.map((d) => span(t.weekend, d));
  const we = !days.length ? '' : spans.every((x) => x === spans[0])
    ? `${spans[0]} on ${list(days.map((d) => DAY[d]))}`
    : days.map((d, i) => `${spans[i]} on ${DAY[d]}`).join(', and ');
  const closed = days.includes('Sun') ? '' : ', with no sessions on Sunday';
  return `sessions start ${wk} on weekdays${we ? `, and ${we}` : ''}${closed}`;
};
const prices = (s: Studio) => tiers.map((t) => `${t.name} (${t.sessions.replace(' per month', ' a month')}) is ${priceOf(s, t)} a month`).join(', ');
const kick = (s?: Studio) => (s
  ? `${s.kickstartPrice} at ${s.name}, which is ${kickstartPerDay(s)}`
  : `${SW.kickstartPrice} at South Woodford and Leytonstone, and ${HK.kickstartPrice} at Hackney`);

export const groups: FaqGroup[] = [
  /* ------------------------------------------------------------------ where */
  {
    id: 'where', h: 'Where are Blueprint’s studios?',
    items: [
      { id: 'where-is-blueprint', q: 'Where are Blueprint Fitness’s studios?', on: ['home', 'locations'],
        a: `<p>We have three studios in East London: ${studios.map((s) => `${studioPage(s)} at ${addr(s)}`).join('; ')}.</p><p>${link('/locations/', 'See all three on a map')}.</p>` },
      { id: 'where-is-blueprint-south-woodford', q: 'Where is Blueprint in South Woodford?', on: ['studio'], studios: ['south-woodford'],
        a: `<p>Blueprint South Woodford is at ${addr(SW)}. It’s the original Blueprint, a ${GH['south-woodford']?.[0]?.min ?? 15}-minute walk from South Woodford station on the Central line.</p><p>${studioPage(SW)} · <a href="${maps(SW)}">Directions</a></p>` },
      { id: 'where-is-blueprint-leytonstone', q: 'Where is Blueprint in Leytonstone?', on: ['studio'], studios: ['leytonstone'],
        a: `<p>Blueprint Leytonstone is at ${addr(LS)}, a one-minute walk from Leytonstone High Road station and about ten minutes on foot from Leytonstone station on the Central line.</p><p>${studioPage(LS)} · <a href="${maps(LS)}">Directions</a></p>` },
      { id: 'where-is-blueprint-hackney', q: 'Where is Blueprint in Hackney?', on: ['studio'], studios: ['hackney'],
        a: `<p>Blueprint Hackney is in a railway arch at ${addr(HK)}, just off Morning Lane and a seven-minute walk from Hackney Central station.</p><p>${studioPage(HK)} · <a href="${maps(HK)}">Directions</a></p>` },
      { id: 'getting-to-south-woodford', q: 'How do I get to Blueprint South Woodford?', on: ['locations'], studios: ['south-woodford'],
        a: `<p>${ghLine(SW)}. Drive times are rough and depend on traffic.</p>` },
      { id: 'getting-to-leytonstone', q: 'How do I get to Blueprint Leytonstone?', on: ['locations'], studios: ['leytonstone'],
        a: `<p>On foot: ${ghLine(LS)}. It’s right next to Leytonstone High Road station on the Overground.</p>` },
      { id: 'getting-to-hackney', q: 'How do I get to Blueprint Hackney?', on: ['locations'], studios: ['hackney'],
        a: `<p>On foot: ${ghLine(HK)}.</p>` },
      { id: 'gym-near-woodford-wanstead', q: 'Is there small group personal training near Woodford, Wanstead or Chigwell?', studios: ['south-woodford'],
        a: `<p>Yes, Blueprint South Woodford. It’s about eight minutes’ drive from Wanstead, nine from Woodford Green and eleven from Buckhurst Hill or Chigwell, and a fifteen-minute walk from South Woodford station.</p>` },
      { id: 'gym-near-leyton-stratford', q: 'Is there a coached gym near Leyton or Wanstead?', studios: ['leytonstone'],
        a: `<p>Yes, Blueprint Leytonstone, on Leytonstone High Road. It’s a 21-minute walk from Leyton station, and a one-minute walk from Leytonstone High Road station on the Overground.</p>` },
      { id: 'gym-near-hackney-central', q: 'Is there small group personal training near Hackney Central or Homerton?', studios: ['hackney'],
        a: `<p>Yes, Blueprint Hackney, in a railway arch on Morning Lane. It’s a seven-minute walk from Hackney Central, and twelve from Homerton or Hackney Downs.</p>` },
      { id: 'which-studio', q: 'Which Blueprint studio should I choose?', on: ['locations'],
        a: `<p>Whichever is easiest to get to from home or work, because the easier it is to get there, the more you’ll come. The coaching is the same at all three. Unlimited conditioning classes (TEAM sessions) are included at South Woodford and Leytonstone. Each studio’s timetable shows what runs when.</p>` },
      { id: 'opening-times', q: 'What are Blueprint’s opening times?', on: ['locations', 'studio'],
        a: (s) => (s
          ? `<p>At ${s.name}, ${when(s)}. The ${link(`/${s.slug}/timetable/`, `${s.name} timetable`)} shows every session.</p>`
          : `<p>${studios.map((x) => `At ${x.name}, ${when(x)}`).join('. ')}. Each studio’s timetable shows every session: ${studios.map((x) => link(`/${x.slug}/timetable/`, x.name)).join(', ')}.</p>`) },
    ],
  },

  /* --------------------------------------------------------------- right */
  {
    id: 'right', h: 'Is Blueprint right for me?',
    items: [
      { id: 'what-is-blueprint', q: 'What is Blueprint Fitness?', on: ['home'],
        a: `<p>Blueprint Fitness is small group personal training in East London, with studios in South Woodford, Leytonstone and Hackney. Every session is coached and planned, with ${ratioAll}, so you get a coach who knows you and a plan built around you, with the energy of a small group.</p>` },
      { id: 'what-is-small-group-personal-training', q: 'What is small group personal training?', on: ['home'],
        a: (s) => `<p>Personal training with a few other people. You follow a programme written around your goals, and your coach watches how you move and changes things for you all through the session, with ${ratio(s)}. You get the attention of personal training, and it costs much less than one-to-one.</p>` },
      { id: 'is-it-really-personal-training', q: 'Is it really personal training if there are other people in the session?', on: ['kickstart'],
        a: `<p>Yes. You follow a programme written around your goals, and your coach gives you feedback and adjusts things for you all through the session, so you get the attention of personal training with the energy of a small group.</p>` },
      { id: 'is-blueprint-a-normal-gym', q: 'Is Blueprint a normal gym?',
        a: `<p>No. There’s no gym floor to wander around on your own. You book a session, your coach has already planned it, and they run you through it. That’s every session, at all three studios.</p>` },
      { id: 'do-i-need-to-be-fit', q: 'Do I need to be fit to start?', on: ['landing'],
        a: `<p>Not at all. Lots of our members had never trained before. Your coach starts you where you are and only makes things harder when you’re ready.</p>` },
      { id: 'will-i-keep-up', q: 'Will I keep up as a beginner?', on: ['kickstart'],
        a: `<p>Yes. Every exercise is adapted to your level, and your coach guides your technique in every session, so you’ll keep up from day one.</p>` },
      { id: 'never-been-to-a-gym', q: 'I’ve never been to a gym. Will I feel out of place?', on: ['home', 'landing'],
        a: `<p>Feeling nervous at the start is completely normal, and it soon passes. You won’t be left on your own: your first session is an intro with your coach, and from then on a coach is with you in every session. You’ll train alongside people much like you.</p>` },
      { id: 'gym-anxiety', q: 'How do I get over gym anxiety?',
        a: `<p>Most gym nerves come from not knowing what to do and feeling watched. At Blueprint you’re never left to work it out: your coach plans the session and shows you every movement, and the groups are small, so everyone is busy with their own work. Starting with a call and an intro session means you know who you’ll see and what you’ll do before your first session.</p>` },
      { id: 'hate-the-gym', q: 'What if I don’t like gyms?',
        a: `<p>Lots of our members felt the same. What puts people off is usually a busy gym floor, not knowing what to do, and nobody noticing whether you come or not. Here you book a session, a coach expects you, and the session is already written, so there’s nothing to work out on your own.</p>` },
      { id: 'joined-gyms-before', q: 'I’ve joined gyms before and stopped going. Why would this be different?', on: ['home', 'landing'],
        a: `<p>Because you don’t have to rely on motivation. There’s a time in your diary, a coach expecting you, and a small group who notice when you’re not there. Your plan is written for you, so you never have to decide what to do, and your coach checks in with you as you go.</p>` },
      { id: 'too-old', q: 'Am I too old to start?',
        a: `<p>No. Our members are all ages, and your coach starts you where you are, adapting every movement to what you can do now. Kate, 59, started with us after a stroke and now loves deadlifting.</p>` },
      { id: 'busy', q: 'I’m busy. Will I fit it in?', on: ['kickstart', 'landing'],
        a: (s) => (s
          ? `<p>Lots of our members have full-time jobs and families. At ${s.name}, ${when(s)}, so you pick the sessions that fit your week and book them in the app.</p>`
          : `<p>Lots of our members have full-time jobs and families. ${studios.map((x) => `At ${x.name}, ${when(x)}`).join('. ')}. You pick the sessions that fit your week and book them in the app.</p>`) },
      { id: 'injury', q: 'I have an injury or a health condition. Can I still train?', on: ['home', 'kickstart', 'studio', 'landing'],
        a: `<p>Tell your coach on the call. We train members around injuries and health niggles all the time, and your coach will swap any movement that doesn’t suit you. Kate, 59, started with us after a stroke and now loves deadlifting.</p><p>If you’re under a doctor or physio for something, check with them that exercise is right for you. We coach fitness, not medical treatment.</p>` },
      { id: 'cheaper-gym', q: 'Why not just join a cheaper gym?',
        a: (s) => `<p>A budget gym is fine if all you need is equipment. Here, a coach who knows you plans your sessions and trains you, with ${ratio(s)}, so you know what you’re doing and why, and someone notices how you’re getting on.</p>` },
      { id: 'different-from-chain', q: 'How is Blueprint different from a big chain gym or a leisure centre?',
        a: (s) => `<p>At a chain gym or a leisure centre you get access to equipment and classes, and you work out the rest yourself. At Blueprint every session is coached and planned around you, with ${ratio(s)}, your progress is tracked with InBody scans, and your coach checks in with you. It’s closer to personal training than to a gym membership.</p>` },
    ],
  },

  /* -------------------------------------------------------------- 40s & 50s */
  {
    id: 'stronger', h: 'Can I get stronger in my 40s, 50s and beyond?',
    items: [
      { id: 'too-late-to-lift', q: 'Is it too late to start lifting weights at 40 or 50?',
        a: `<p>No. You can get stronger at any age, and strength training is one of the best things you can do as you get older. Your coach starts you with the right weight for you and builds it up week by week, so it feels manageable from the first session.</p>` },
      { id: 'women-over-40', q: 'Is strength training good for women over 40?',
        a: `<p>Yes. Strength training helps you keep muscle and strength, which matters more as you get older. At Blueprint your coach adapts every session to you, in a small group.</p>` },
      { id: 'menopause', q: 'Should I lift weights during the menopause?',
        a: `<p>Strength training is widely recommended through the menopause, and your coach will adapt your sessions to how you feel on the day. If you have symptoms you’re unsure about, it’s worth checking with your GP too.</p>` },
      { id: 'how-long-results', q: 'How long does it take to see results?',
        a: `<p>Most people feel a difference within a few weeks: more energy, moving better and feeling more confident. Your InBody scan at the start gives you a baseline, so on the Kickstart you can see what’s changed rather than guess.</p>` },
      { id: 'bulky', q: 'Will lifting weights make me bulky?',
        a: `<p>No. Building a lot of muscle takes years of very specific training and eating. Lifting with a coach makes you stronger and fitter, and helps you feel more confident in your body.</p>` },
      { id: 'lose-weight', q: 'Will I lose weight?',
        a: `<p>Lots of our members do. Ryan lost 12kg, John lost two stone, and Felicity lost a stone and six inches from her waist. Training is part of it, and your coach also gives you practical nutrition guidance, without fad diets or meal plans to buy. Your InBody scans show what’s changing, not just your weight.</p>` },
    ],
  },

  /* ------------------------------------------------------------ training */
  {
    id: 'training', h: 'What’s training at Blueprint like?',
    items: [
      { id: 'how-many-people', q: 'How many people are in a session?', on: ['home', 'kickstart', 'studio', 'locations'],
        a: (s) => (s
          ? `<p>Never more than ${s.perCoachWord} of you to a coach in a personal training session at ${s.name}, so your coach can watch how you move and change things for you.</p>`
          : `<p>In a personal training session there are never more than ${SW.perCoachWord} people to a coach at South Woodford, and never more than ${LS.perCoachWord} at Leytonstone and Hackney.</p>`) },
      { id: 'what-will-i-do', q: 'What will I actually do in a session?',
        a: `<p>Strength training is at the heart of what we do, with conditioning and mobility alongside it. Your coach runs the session, demonstrates each exercise, and adjusts it to your level, and every session is part of a plan that builds week by week, so you actually get somewhere.</p>` },
      { id: 'classes', q: 'Are there classes as well as personal training sessions?', on: ['studio'],
        a: (s) => (s
          ? (s.teamSessions
            ? `<p>Yes. At ${s.name}, members also get unlimited conditioning classes (we call them TEAM sessions) on top of their personal training sessions. ${link(`/${s.slug}/timetable/`, 'See the timetable')}.</p>`
            : `<p>At ${s.name}, your membership is built around small group personal training sessions. Unlimited TEAM classes are included at South Woodford and Leytonstone. ${link(`/${s.slug}/timetable/`, 'See the timetable')}.</p>`)
          : `<p>At ${list(teamStudios.map((x) => x.name))}, members also get unlimited conditioning classes (TEAM sessions) on top of their personal training sessions.</p>`) },
      { id: 'own-plan', q: 'Will I get my own plan?',
        a: `<p>Yes. Before your first session you sit down with your coach, look at where you are now, your training history and any injuries, and your plan is built around that. It changes as you get stronger.</p>` },
      { id: 'how-do-i-book', q: 'How do I book my sessions?',
        a: `<p>In the booking app every member has access to. You can book up to 10 days ahead, right up until a session starts, and join a waitlist when a session is full. ${link('/members/bookings-cancellations/', 'How booking works')}.</p>` },
      { id: 'cancel-session', q: 'What if I can’t make a session I’ve booked?',
        a: `<p>Cancel in the app at least 9 hours before it starts, so someone on the waitlist can have the space. Cancelling later than that loses the booking, and the countdown pauses overnight, from 11pm to 5am. If something genuinely comes up, talk to your coach. ${link('/members/bookings-cancellations/', 'The full booking and cancellation rules')}.</p>` },
      { id: 'how-often', q: 'How often should I train?',
        a: `<p>Most people start with two or three sessions a week. On the Kickstart you have 12 coached sessions over 30 days, and afterwards you choose a membership with 12, 8 or 4 sessions a month, whichever suits your life.</p>` },
      { id: 'inbody', q: 'What is an InBody scan?', on: ['kickstart'],
        a: `<p>A body composition scan that shows more than the scales can, including muscle and body fat. You have one at your intro session, so you and your coach know where you’re starting, and members can track their results over time.</p>` },
      { id: 'nutrition', q: 'Do you help with food and nutrition?',
        a: `<p>Yes. On the Kickstart you get practical nutrition guidance, without fad diets or meal plans to buy. Members also have the nutrition resource centre and can ask for a nutrition consultation with a coach.</p>` },
      { id: 'check-ins', q: 'Will someone check how I’m getting on?',
        a: `<p>Yes. On the Kickstart you have a one-to-one check-in with your head coach every week. As a member you have progress reviews and goal-setting, and a monthly check-in whenever you’d like one.</p>` },
      { id: 'community', q: 'What are the people like?',
        a: `<p>Friendly, and much like you. “Everyone’s really friendly! I feel a lot more confident in myself and my fitness has improved so much,” says Georgia. Members get invited to workshops, events and socials too, and you’ll know everyone’s name inside a week.</p>` },
    ],
  },

  /* -------------------------------------------------------------- start */
  {
    id: 'start', h: 'How do I start at Blueprint?',
    items: [
      { id: 'what-is-the-kickstart', q: 'What is the 30-Day Kickstart?', on: ['home', 'studio', 'landing'],
        a: (s) => `<p>It’s the 30 days of small group personal training, planned around you, that everyone at Blueprint starts with, and it includes:</p><ul><li>a beginners’ intro session, with an InBody scan and a proper chat about your goals</li><li>12 coached personal training sessions, with ${ratio(s)}</li>${!s || s.teamSessions ? `<li>unlimited conditioning classes${s ? '' : ' at South Woodford and Leytonstone'}</li>` : ''}<li>a one-to-one check-in with your head coach every week</li><li>practical nutrition guidance, without fad diets or meal plans to buy</li></ul><p>There’s no joining fee and no contract. ${link('/kickstart/', 'More about the Kickstart')}.</p>`,
        aLanding: (s) => `<p>It’s how everyone starts at Blueprint: 30 days of small group personal training, planned around you. You start with an intro session and an InBody scan, then 12 coached sessions with ${ratio(s)}${s?.teamSessions ? ', plus unlimited conditioning classes' : ''}, a weekly check-in with your head coach and practical nutrition guidance. There’s no joining fee and no contract.</p>` },
      { id: 'kickstart-price', q: 'How much is the 30-Day Kickstart?', on: ['kickstart', 'studio', 'landing'],
        a: (s) => `<p>It’s ${kick(s)}, for the whole month, with everything included, no joining fee and no contract at the end of it.</p>`,
        aLanding: `<p>The call’s free, and your coach will go through the 30-Day Kickstart and its price with you on it, once you both know it’s a good fit.</p>` },
      { id: 'the-call', q: 'What happens on the call?', on: ['landing'],
        a: `<p>It’s a relaxed phone call with a coach about where you are now and where you’d like to be, any injuries or worries, and what would suit you, and they’ll answer any questions you have. Then you sit down with your coach and get your plan before your first session.</p>` },
      { id: 'why-call-first', q: 'Why do you speak to everyone first?',
        a: `<p>So your plan is built around you before your first session. It’s a quick chat about where you are and where you want to be, and we’ll find the best start for you.</p>` },
      { id: 'first-session', q: 'What happens at my first session?', on: ['studio'],
        a: `<p>Your first session is your beginners’ intro: a proper welcome, an InBody scan and a chat with your coach about your goals, so your plan starts from where you are. Then you’re into your coached sessions.</p>` },
      { id: 'registering-commits', q: 'Does registering commit me to anything?', on: ['kickstart'],
        a: `<p>No. Registering saves your place, and one of the team will give you a ring to chat about your goals and get your first session booked in.</p>` },
      { id: 'after-30-days', q: 'What happens after the 30 days?', on: ['kickstart', 'memberships'],
        a: `<p>You go through your results with your coach and choose the membership that suits you, with your next block of training planned the same way.</p>` },
      { id: 'membership-prices', q: 'How much is a membership?', on: ['memberships', 'locations'],
        a: (s) => (s
          ? `<p>At ${s.name}: ${prices(s)}.${s.pricingNote ? ` ${s.pricingNote}` : ''} ${link(`/memberships/${s.slug}/`, 'Everything a membership includes')}.</p>`
          : `<p>Prices depend on the studio. ${studios.map((x) => `${x.name}: ${prices(x)}`).join('. ')}. ${link('/memberships/', 'Memberships at each studio')}.</p>`) },
      { id: 'membership-includes', q: 'What does a membership include?', on: ['memberships'],
        a: (s) => `<p>Your personal training sessions each month (12, 8 or 4)${!s || s.teamSessions ? `, unlimited TEAM classes${s ? '' : ' at South Woodford and Leytonstone'}` : ''}, a monthly check-in when you want one, progress reviews and goal-setting, the nutrition resource centre, the Blueprint workout tracking app, InBody scans to track your results, and invitations to our workshops, events and socials.</p>` },
      { id: 'contract', q: 'Is there a contract?', on: ['memberships'],
        a: `<p>Not on the Kickstart. Memberships after it have a minimum three-month commitment, then roll monthly, with 30 days’ notice to cancel. ${link('/members/terms/', 'Membership terms')}.</p>` },
      { id: 'discounts', q: 'Do you have any discounts?', on: ['memberships'],
        a: `<p>Yes: ${terms[0].replace(/^10% off/, '10% off').replace('(same household)', 'in the same household')}.</p>` },
      { id: 'cancel-membership', q: 'How do I cancel or pause my membership?',
        a: `<p>Memberships need 30 days’ notice to cancel, after the first three months. ${link('/members/cancel/', 'How to cancel or change your membership')}, or speak to your coach.</p>` },
    ],
  },
];

/** The questions a page shows (about eight, as etc's pages do), in /faq/ order; on a studio's page only those for that studio. */
export function faqFor(place: import('./faq-lib').FaqPlace, s?: Studio) {
  return groups
    .flatMap((g) => g.items)
    .filter((i) => i.on?.includes(place) && (!s || !i.studios || i.studios.includes(s.slug)) && (s || !i.studios || place === 'locations'));
}
