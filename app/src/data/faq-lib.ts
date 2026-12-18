/**
 * Helpers for the FAQ (data/faq.ts): the types, how an answer is written out
 * for a page (HTML) and for structured data / llms.txt (plain text), and which
 * questions a page shows.
 */
import type { Studio } from './studios';

/** Where a question is also shown, beyond /faq/ (which shows them all). */
export type FaqPlace = 'home' | 'kickstart' | 'studio' | 'locations' | 'memberships' | 'landing';

export interface FaqItem {
  /** anchor on /faq/, and stable: links in texts and emails can point at it */
  id: string;
  q: string;
  /** the answer as HTML (links allowed). A function when it depends on the studio;
      it gets the studio on a studio's own pages and undefined on the all-studio pages. */
  a: string | ((s?: Studio) => string);
  /** the other pages that show this question, in this order */
  on?: FaqPlace[];
  /** only for these studios (on their pages); unset = every studio */
  studios?: string[];
  /** the answer on the ad landing pages (join.blueprintfitnessldn.com), where it must differ:
      those pages never show a price, as the ads don't */
  aLanding?: string | ((s?: Studio) => string);
}

export interface FaqGroup {
  id: string;
  /** the group's heading, itself a question people ask */
  h: string;
  items: FaqItem[];
}

export const answerHtml = (i: FaqItem, s?: Studio) => (typeof i.a === 'function' ? i.a(s) : i.a);
export const landingHtml = (i: FaqItem, s?: Studio) =>
  i.aLanding === undefined ? answerHtml(i, s) : typeof i.aLanding === 'function' ? i.aLanding(s) : i.aLanding;

const ENT: Record<string, string> = { '&amp;': '&', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”', '&middot;': '·', '&ndash;': '–', '&mdash;': '—', '&pound;': '£', '&nbsp;': ' ', '&hellip;': '…' };
/** The answer as plain text: what FAQPage structured data and llms.txt carry. */
export const answerText = (i: FaqItem, s?: Studio) =>
  answerHtml(i, s)
    .replace(/<\/p>\s*<p[^>]*>/g, ' ')
    .replace(/<li[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, (m) => ENT[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
