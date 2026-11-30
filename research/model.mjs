#!/usr/bin/env node
/**
 * Reproduces the impact numbers in BUSINESS_CASE.md and slide 09 of the deck.
 * Every input is a named constant so a reader can argue with one number at a
 * time instead of the whole result.
 *
 * Usage: node research/model.mjs
 */

const INPUT = {
  instamartMtu: 14_800_000,        // Q2 FY27 disclosure
  annualisedGovCr: 36_920,         // Q2 FY27 GOV ₹9,230 cr × 4
  ordersPerUserMonth: 2.8,         // FY26: 412M orders ÷ 12 ÷ 12.3M MTU
  aovRupees: 691,                  // FY26 annual report
  contributionNow: -0.010,         // Q2 FY27, % of GOV
  contributionPlanned: 0.010,      // planned-basket assumption, % of GOV
  frequencyLift: 3.4 / 2.8,        // +21%
  aovLift: 774 / 691,              // +12%
  buildCostCr: 5,
};

const SCENARIOS = [
  { name: 'Conservative', adoption: 0.005, horizon: 'Year 1' },
  { name: 'Base', adoption: 0.015, horizon: 'Year 1' },
  { name: 'Scale', adoption: 0.05, horizon: 'Year 3' },
];

const cr = (n) => `₹${(n / 1e7).toFixed(2)} cr`;
const pctf = (n) => `${(n * 100).toFixed(1)}%`;

function cohort(adoption) {
  const users = Math.round(INPUT.instamartMtu * adoption);
  const ordersBefore = users * INPUT.ordersPerUserMonth;
  const ordersAfter = ordersBefore * INPUT.frequencyLift;
  const govBefore = ordersBefore * INPUT.aovRupees;
  const govAfter = ordersAfter * INPUT.aovRupees * INPUT.aovLift;
  return {
    users,
    govBeforeMonth: govBefore,
    govAfterMonth: govAfter,
    contributionBeforeMonth: govBefore * INPUT.contributionNow,
    contributionAfterMonth: govAfter * INPUT.contributionPlanned,
    incrementalGovYear: (govAfter - govBefore) * 12,
    // Incremental contribution = the gain from flipping the cohort from negative
    // to positive, not just the margin earned on the extra GOV.
    contributionYear:
      ((govAfter * INPUT.contributionPlanned) - (govBefore * INPUT.contributionNow)) * 12,
  };
}

const line = '─'.repeat(74);
console.log(`\nCook In — impact model`);
console.log(line);
console.log(`Instamart MTU ${INPUT.instamartMtu.toLocaleString('en-IN')}  ·  annualised GOV ₹${INPUT.annualisedGovCr.toLocaleString('en-IN')} cr`);
console.log(`AOV ₹${INPUT.aovRupees}  ·  ${INPUT.ordersPerUserMonth} orders/user/month  ·  contribution ${pctf(INPUT.contributionNow)}`);
console.log(line);
console.log('scenario      adoption   cohort     ΔGOV/yr     contribution/yr   payback');
console.log(line);

for (const s of SCENARIOS) {
  const c = cohort(s.adoption);
  const payback =
    c.contributionYear > 0 ? `${((INPUT.buildCostCr * 1e7) / c.contributionYear * 12).toFixed(1)} mo` : '—';
  console.log(
    `${s.name.padEnd(13)} ${pctf(s.adoption).padEnd(10)} ${String(c.users).padEnd(10)} ` +
      `${cr(c.incrementalGovYear).padEnd(11)} ${cr(c.contributionYear).padEnd(17)} ${payback}`,
  );
}

const base = cohort(0.015);
console.log(line);
console.log('\nBase-case cohort, month by month:');
console.log(`  before   ${cr(base.govBeforeMonth)} GOV/mo   contribution ${cr(base.contributionBeforeMonth)}`);
console.log(`  after    ${cr(base.govAfterMonth)} GOV/mo   contribution ${cr(base.contributionAfterMonth)}`);
console.log(`  delta    ${cr(base.govAfterMonth - base.govBeforeMonth)} GOV/mo\n`);

const perBps = INPUT.annualisedGovCr * 1e7 * 0.0001;
console.log('Strategic option — every 100 bps of contribution across the whole book:');
console.log(`  ${cr(perBps * 100)} per 100 bps`);
console.log(`  ${pctf(INPUT.contributionNow)} → 0% is ${cr(Math.abs(INPUT.contributionNow) * INPUT.annualisedGovCr * 1e7)}\n`);
