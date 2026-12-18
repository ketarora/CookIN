#!/usr/bin/env node
/**
 * Reproduces the numbers in BUSINESS_CASE.md and README.md.
 *
 * Two things changed after review and are kept deliberately:
 *   1. The cohort is built from students (campuses x students x kitchen access
 *      x adoption) and only counts the share of their orders that Cook In
 *      actually touches.
 *   2. A cooked night is priced as a platform decision: Instamart margin gained
 *      minus any Food margin forgone. The base case counts value only on nights
 *      that would otherwise have been skipped, and the sensitivity table shows
 *      what happens when a cooked night displaces a Food order.
 *
 * Every input is a named constant. Assumptions are marked ASSUMPTION and must be
 * replaced by pilot measurements before any number is quoted outside this repo.
 *
 * Usage: node research/model.mjs
 */

const MARKET = {
  instamartMtu: 14_800_000,         // Q2 FY27 disclosure
  annualisedGovCr: 36_920,          // Q2 FY27 Instamart GOV ₹9,230 cr x 4
  contributionNow: -0.010,          // Q2 FY27 Instamart contribution, % of GOV
  foodContributionRate: 0.034,      // Q2 FY27 Food adj. EBITDA, % of GOV (proxy for margin forgone)
  foodAovRupees: 400,               // ASSUMPTION - verify against filings
  buildCostCr: 5,                   // 4-6 person pod for two quarters
};

const STUDENT = {
  campuses: 50,                     // Year-1 target metro campuses
  studentsPerCampus: 3_000,         // ASSUMPTION
  cookingAccessShare: 0.60,         // full stove / basic setup / shared kitchen
  weeklyOrderShare: 0.50,           // order delivery at least once a week
  year1Adoption: 0.10,              // share of eligible students who use Cook In
  ordersPerMonth: 6,                // ASSUMPTION - measured in campus pilot
  verdictTouchShare: 0.40,          // share of orders that pass through a verdict
  cookShare: 0.35,                  // share of verdicts that say "cook"
  gapBasketAov: 300,                // ASSUMPTION - missing-ingredient basket
  plannedUpliftBps: 200,            // contribution uplift on planned baskets vs today
  displacedShare: 0.0,              // base: count only nights otherwise skipped
};

const SCENARIOS = [
  { name: 'Conservative', campuses: 20, adoption: 0.08, horizon: 'Year 1' },
  { name: 'Base', campuses: 50, adoption: 0.10, horizon: 'Year 1' },
  { name: 'Scale', campuses: 300, adoption: 0.20, horizon: 'Year 3' },
];

const inr = (n) =>
  n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(2)} L` : `₹${Math.round(n).toLocaleString('en-IN')}`;
const pctf = (n) => `${(n * 100).toFixed(1)}%`;

/** Engaged students from the funnel: campuses x students x kitchen access x orderers x adoption. */
function funnel(campuses, adoption) {
  const students = campuses * STUDENT.studentsPerCampus;
  const withKitchen = students * STUDENT.cookingAccessShare;
  const orderers = withKitchen * STUDENT.weeklyOrderShare;
  const eligible = orderers;
  const engaged = Math.round(orderers * adoption);
  return { students, withKitchen: Math.round(withKitchen), orderers: Math.round(orderers), eligible: Math.round(eligible), engaged };
}

/** Per-student and cohort contribution, with cannibalisation priced in. */
function cohort({ campuses, adoption }, overrides = {}) {
  const p = {
    uplift: STUDENT.plannedUpliftBps / 10_000,
    displaced: STUDENT.displacedShare,
    ...overrides,
  };
  const f = funnel(campuses, adoption);
  const cookedNightsPerStudent = STUDENT.ordersPerMonth * STUDENT.verdictTouchShare * STUDENT.cookShare;
  const cookedNightsMonth = f.engaged * cookedNightsPerStudent;

  const plannedRate = MARKET.contributionNow + p.uplift;
  const gainPerNight = STUDENT.gapBasketAov * plannedRate;
  const lossPerDisplacedNight = MARKET.foodAovRupees * MARKET.foodContributionRate;
  const netPerNight = gainPerNight - p.displaced * lossPerDisplacedNight;

  const govMonth = cookedNightsMonth * STUDENT.gapBasketAov;
  const contributionMonth = cookedNightsMonth * netPerNight;
  const foodForgoneMonth = cookedNightsMonth * p.displaced * lossPerDisplacedNight;

  return {
    ...f,
    cookedNightsPerStudent,
    cookedNightsMonth,
    plannedRate,
    gainPerNight,
    lossPerDisplacedNight,
    netPerNight,
    govMonth,
    contributionMonth,
    contributionYear: contributionMonth * 12,
    foodForgoneMonth,
  };
}

const line = '═'.repeat(84);
const rule = '─'.repeat(84);

console.log(`\nCook In — impact model (student cohort, cannibalisation priced)`);
console.log(line);
console.log('Market inputs');
console.log(rule);
console.log(`Instamart MTU ${MARKET.instamartMtu.toLocaleString('en-IN')} · annualised GOV ₹${MARKET.annualisedGovCr.toLocaleString('en-IN')} cr`);
console.log(`Instamart contribution ${pctf(MARKET.contributionNow)} of GOV · Food adj. EBITDA +${pctf(MARKET.foodContributionRate)} of GOV`);
console.log(`Food AOV ₹${MARKET.foodAovRupees} (assumption) → margin forgone per lost Food order ₹${(MARKET.foodAovRupees * MARKET.foodContributionRate).toFixed(2)}`);

console.log(`\nStudent funnel (${STUDENT.campuses} campuses, ${STUDENT.year1Adoption * 100}% adoption)`);
console.log(rule);
const baseFunnel = funnel(STUDENT.campuses, STUDENT.year1Adoption);
console.log(`Students ${baseFunnel.students.toLocaleString('en-IN')} → cooking access ${baseFunnel.withKitchen.toLocaleString('en-IN')} → order weekly ${baseFunnel.orderers.toLocaleString('en-IN')} → engaged ${baseFunnel.engaged.toLocaleString('en-IN')}`);
console.log(`Orders per student/month ${STUDENT.ordersPerMonth} · touched by a verdict ${pctf(STUDENT.verdictTouchShare)} · cook verdicts ${pctf(STUDENT.cookShare)}`);
console.log(`= ${baseFunnel.engaged.toLocaleString('en-IN')} × ${(STUDENT.ordersPerMonth * STUDENT.verdictTouchShare * STUDENT.cookShare).toFixed(2)} = ${Math.round(baseFunnel.engaged * STUDENT.ordersPerMonth * STUDENT.verdictTouchShare * STUDENT.cookShare).toLocaleString('en-IN')} cooked nights / month\n`);

console.log('Per cooked night (₹)');
console.log(rule);
const perNight = cohort({ campuses: STUDENT.campuses, adoption: STUDENT.year1Adoption }, { displaced: 0 });
console.log(`Gap basket ₹${STUDENT.gapBasketAov} at ${pctf(perNight.plannedRate)} contribution   = +₹${perNight.gainPerNight.toFixed(2)}`);
console.log(`Food order displaced (if any) ₹${MARKET.foodAovRupees} at ${pctf(MARKET.foodContributionRate)} = −₹${perNight.lossPerDisplacedNight.toFixed(2)}`);
console.log(`Base case (nights otherwise skipped, 0% displaced)  = +₹${perNight.gainPerNight.toFixed(2)}`);
console.log(`Break-even displaced share at +${STUDENT.plannedUpliftBps} bps            = ${pctf(perNight.gainPerNight / perNight.lossPerDisplacedNight)} of cooked nights`);
console.log(`Break-even uplift at 0% displaced                  = ${Math.round(-MARKET.contributionNow * 10_000) + 1} bps\n`);

console.log('Sensitivity: net ₹ per cooked night');
console.log('  uplift (planned-basket contribution)   displaced Food order share');
const grid = [];
for (const bps of [0, 100, 200]) {
  const row = [];
  for (const d of [0, 0.1, 0.22, 0.3, 0.5]) {
    const c = cohort({ campuses: STUDENT.campuses, adoption: STUDENT.year1Adoption }, { uplift: bps / 10_000, displaced: d });
    row.push(`${c.netPerNight >= 0 ? '+' : '−'}₹${Math.abs(c.netPerNight).toFixed(2)}`);
  }
  grid.push({ bps, row });
}
console.log('                                          ' + [0, 0.1, 0.22, 0.3, 0.5].map((d) => `${(d * 100).toFixed(0)}%`.padStart(7)).join(''));
for (const g of grid) {
  const label = `+${g.bps} bps (${pctf(MARKET.contributionNow + g.bps / 10_000)})`.padEnd(42);
  console.log(label + g.row.map((v) => v.padStart(8)).join(''));
}
console.log();

console.log('Scenarios (base case: only nights otherwise skipped)');
console.log(rule);
console.log('scenario      campuses  adoption  engaged    cooked nights/mo   GOV/yr      contribution/yr');
for (const s of SCENARIOS) {
  const c = cohort({ campuses: s.campuses, adoption: s.adoption });
  console.log(
    `${s.name.padEnd(13)} ${String(s.campuses).padEnd(9)} ${pctf(s.adoption).padEnd(9)} ${String(c.engaged).padEnd(10)} ` +
      `${String(Math.round(c.cookedNightsMonth)).padEnd(18)} ${inr(c.govMonth * 12).padEnd(11)} ${inr(c.contributionYear)}`,
  );
}
const base = cohort({ campuses: STUDENT.campuses, adoption: STUDENT.year1Adoption });
console.log(rule);
console.log(`Base cohort: ${inr(base.contributionMonth)} contribution / month · ${inr(base.contributionYear)} / year`);
console.log(`At ${STUDENT.year1Adoption * 100}% adoption the student wedge does not repay the ₹${MARKET.buildCostCr} cr build on its own.`);
console.log('That is the point: the wedge is a cheap testbed (pilot cost in research/execution-plan.md), not the prize.\n');

const perBps = MARKET.annualisedGovCr * 1e7 * 0.0001;
console.log('The prize — every 100 bps of contribution across the whole Instamart book');
console.log(rule);
console.log(`  ${inr(perBps * 100)} per 100 bps`);
console.log(`  ${pctf(MARKET.contributionNow)} → 0% is ${inr(Math.abs(MARKET.contributionNow) * MARKET.annualisedGovCr * 1e7)}`);
console.log('  The student pilot is the evidence that the planning layer can move baskets at all.\n');
