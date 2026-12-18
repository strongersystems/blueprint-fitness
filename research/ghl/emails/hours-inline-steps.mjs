/**
 * Companion to hours-from-timetable.mjs (18 Dec 2026): the "Website Enquiry" workflows at South Woodford and
 * Leytonstone send their confirmation email from HTML held in the workflow step itself, not a template, so the
 * same swap is made there. Backs each workflow up first; only that step's HTML changes.
 *
 *   node hours-inline-steps.mjs [--dry]
 */
import { makeClient } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/client.mjs';
import { load, save, backup } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/workflow.mjs';

const DRY = process.argv.includes('--dry');
const { client } = makeClient();
const SIX = 'Sessions Mon–Fri 6am–8pm · Sat 7–10am · No Sunday sessions';
const JOBS = [
  { loc: 'cquQsieyBZx9vRgEqBge', wf: 'Website Enquiry — South Woodford', old: ['Open 6am–9pm, every day'], to: 'Sessions Mon–Fri 6am–8pm · Sat &amp; Sun 8–10am' },
  { loc: 'mztjJyXHNWiEotc8ItXP', wf: 'Website Enquiry — Leytonstone', old: ['Open early ’til late, 7 days a week', 'Open early &rsquo;til late, 7 days a week', "Open early 'til late, 7 days a week", 'Open early &#39;til late, 7 days a week'], to: SIX },
];
const find = async (loc, name, parentId = 'root') => {
  const r = await client.listWorkflows({ locationId: loc, parentId, limit: 200 });
  for (const w of r.rows || []) {
    if (w.type === 'directory' || w.type === 'folder') { const f = await find(loc, name, w._id || w.id); if (f) return f; continue; }
    if (w.name === name) return w._id || w.id;
  }
};
for (const J of JOBS) {
  const id = await find(J.loc, J.wf);
  const { workflow, templates } = await load(client, J.loc, id);
  let n = 0;
  for (const s of templates) {
    const a = s.attributes || {};
    if (s.type !== 'email' || !a.html) continue;
    let h = a.html;
    for (const o of J.old) h = h.split(o).join(J.to);
    if (h !== a.html) { a.html = h; n++; console.log(`${J.wf} / ${s.name}: hours line replaced`); }
  }
  if (!n || DRY) continue;
  await backup(client, J.loc, id, 'before-hours-from-timetable');
  const r = await save(client, J.loc, id, workflow, templates, { status: workflow.status });
  console.log('  saved ->', r.workflowStatus || JSON.stringify(r).slice(0, 120));
  const again = await load(client, J.loc, id);
  console.log('  old line left:', again.templates.some((s) => J.old.some((o) => (s.attributes?.html || '').includes(o))));
}
