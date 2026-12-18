import type { APIRoute } from 'astro';
import { studios } from '../data/studios';
import { groups } from '../data/faq';
import { answerHtml, landingHtml } from '../data/faq-lib';

/* The FAQ as data, for the ad landing pages (stronger-web-1 client-sites/blueprint-funnel
   copies this file to faq.json and shows the questions marked "landing"), so both sites
   answer a question the same way. Each answer per studio, absolute links. */
const SITE = 'https://blueprintfitnessldn.com';
const abs = (h: string) => h.replace(/href="\//g, `href="${SITE}/`);

export const GET: APIRoute = () => {
  const out = groups.map((g) => ({
    id: g.id, h: g.h,
    items: g.items.map((i) => ({
      id: i.id, q: i.q, on: i.on ?? [], studios: i.studios ?? null,
      a: Object.fromEntries([['all', abs(answerHtml(i))], ...studios.map((s) => [s.slug, abs(answerHtml(i, s))])]),
      landing: Object.fromEntries(studios.map((s) => [s.slug, abs(landingHtml(i, s))])),
    })),
  }));
  return new Response(JSON.stringify({ source: `${SITE}/faq.json`, groups: out }, null, 1), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
