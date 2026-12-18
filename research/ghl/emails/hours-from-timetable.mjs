/**
 * The studios' hours, as the timetables show them (Matt, 18 Dec 2026: "Fix hours claims").
 *
 * The emails said South Woodford is "Open 6am–9pm, every day" and Leytonstone "Open early 'til late, 7 days a
 * week"; the timetables have weekend sessions only in the mornings at South Woodford and none on Sunday at
 * Leytonstone. Hackney's line had Saturday from 8am, but its timetable starts at 7am. Each studio's line is
 * now its session times, the same words as the website (app/src/data/timetables.ts sessionsLine).
 *
 * Walks every workflow in each studio's sub-account, finds the email templates its steps use, and swaps the
 * old hours line for the new one. Nothing else changes. Each template is backed up before it is written and
 * read back after. Lists any other "every day", "7 days a week" or "100+" wording it sees without changing it.
 *
 *   node hours-from-timetable.mjs <backup-dir> [--dry]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { makeClient } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/client.mjs';
import { load } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/workflow.mjs';

const { client } = makeClient();
const DRY = process.argv.includes('--dry');
const BACKUP = process.argv[2];
const USER = process.env.GHL_USER_ID;
mkdirSync(BACKUP, { recursive: true });

const NEW = {
  sw: 'Sessions Mon–Fri 6am–8pm · Sat &amp; Sun 8–10am',
  six: 'Sessions Mon–Fri 6am–8pm · Sat 7–10am · No Sunday sessions',
};
const STUDIOS = [
  { name: 'South Woodford', loc: 'cquQsieyBZx9vRgEqBge', old: ['Open 6am–9pm, every day'], to: NEW.sw },
  { name: 'Leytonstone', loc: 'mztjJyXHNWiEotc8ItXP', old: ['Open early ’til late, 7 days a week', 'Open early &rsquo;til late, 7 days a week', "Open early 'til late, 7 days a week", 'Open early &#39;til late, 7 days a week'], to: NEW.six },
  { name: 'Hackney', loc: '147m777NnBtnn7yLrsdb', old: ['Mon–Fri 6am–9pm · Sat 8–11am · Closed Sunday', 'Mon&ndash;Fri 6am&ndash;9pm &middot; Sat 8&ndash;11am &middot; Closed Sunday'], to: NEW.six },
];
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const others = (h) => [...text(h).matchAll(/.{0,40}(every day|7 days a week|seven days|100\+|til late).{0,30}/gi)].map((m) => m[0].trim());

for (const S of STUDIOS) {
  const get = async (id) => {
    const r = await client.rawRequest({ method: 'GET', path: `/emails/builder/${S.loc}/${id}` });
    if (!r.ok || !r.data) return null;
    return { name: r.data.name, html: r.data.downloadUrl ? await (await fetch(r.data.downloadUrl)).text() : '' };
  };
  const ids = new Map();
  const walk = async (parentId) => {
    const r = await client.listWorkflows({ locationId: S.loc, parentId, limit: 200 });
    for (const w of r.rows || []) {
      const id = w._id || w.id;
      if (w.type === 'directory' || w.type === 'folder') { await walk(id); continue; }
      let got; try { got = await load(client, S.loc, id); } catch { continue; }
      for (const s of got.templates || []) {
        const a = s.attributes || {};
        if (s.type === 'email' && a.template_id) ids.set(a.template_id, [...(ids.get(a.template_id) || []), `${w.name} [${got.workflow.status}]`]);
        if (s.type === 'email' && a.html && S.old.some((o) => a.html.includes(o))) console.log(`  !! inline HTML with old hours: ${w.name} / ${s.name}`);
      }
    }
  };
  await walk('root');
  let n = 0;
  console.log(`\n${S.name}: ${ids.size} email templates in use`);
  for (const [id, uses] of ids) {
    const t = await get(id);
    if (!t?.html) continue;
    let next = t.html;
    for (const o of S.old) next = next.split(o).join(S.to);
    const rest = others(next);
    if (rest.length) console.log(`  (left as is) ${t.name}: ${rest.join(' | ')}`);
    if (next === t.html) continue;
    n++;
    console.log(`  ${t.name} (${id}) — used by ${[...new Set(uses)].join('; ')}`);
    if (DRY) continue;
    writeFileSync(`${BACKUP}/${S.loc}-${id}.html`, t.html);
    const up = await client.rawRequest({ method: 'POST', path: '/emails/builder/data',
      body: { locationId: S.loc, templateId: id, html: next, editorType: 'html', updatedBy: USER } });
    if (!up.ok) throw new Error(`update ${t.name}: ${up.status} ${JSON.stringify(up.data).slice(0, 200)}`);
    const back = await get(id);
    if (!back.html.includes(S.to.replace('&amp;', '&')) && !back.html.includes(S.to)) throw new Error(`read-back ${t.name}: new line missing`);
  }
  console.log(`  ${n} template(s) ${DRY ? 'would change' : 'changed'}`);
}
