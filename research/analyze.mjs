#!/usr/bin/env node
/**
 * Cook In validation analysis.
 *
 * Reads the survey and diary CSVs and prints every pre-registered result.
 * Exists so the numbers on slide 11 can be reproduced by anyone from the raw
 * data — no spreadsheet, no manual arithmetic, no silent exclusions.
 *
 * Usage:
 *   node research/analyze.mjs [survey.csv] [diary.csv]
 *   defaults: research/responses.csv, research/diary.csv
 * Falls back to the .sample.csv files when the real ones are absent.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** Minimal CSV reader: handles quoted fields and doubled quotes. */
function readCsv(path) {
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') field += ch;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (!header) throw new Error(`${path} has no header row`);
  const keys = header.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const num = (v) => {
  const s = String(v ?? '').trim().replace(/,/g, '');
  if (!s || !/\d/.test(s)) return null;
  const cleaned = s.replace(/[^\d.-]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};
const median = (xs) => {
  const s = xs.filter((x) => x !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const pct = (part, total) => (total ? Math.round((part / total) * 1000) / 10 : 0);

function resolve(arg, name, sample) {
  if (arg) {
    const custom = join(here, arg);
    if (!existsSync(custom)) throw new Error(`File not found: ${custom}`);
    const lower = basename(custom).toLowerCase();
    return { path: custom, synthetic: lower.includes('sample') || lower.includes('projected') };
  }
  const real = join(here, name);
  const fallback = join(here, sample);
  if (existsSync(real)) return { path: real, synthetic: false };
  if (existsSync(fallback)) return { path: fallback, synthetic: true };
  return null;
}

/* ---------------------------- survey ---------------------------- */

function analyseSurvey(path, synthetic) {
  const raw = readCsv(path);
  const rows = raw.filter((r) => !/family home/i.test(r.s3_lives_where ?? ''));
  const excluded = raw.length - rows.length;

  const failures = rows.map((r) => num(r.b1_planning_failures_7d)).filter((v) => v !== null);
  const spend = rows.map((r) => num(r.a2_weekly_delivery_spend)).filter((v) => v !== null);
  const delegate = rows.map((r) => num(r.c1_usefulness)).filter((v) => v !== null);
  const appeal = rows.map((r) => num(r.appeal)).filter((v) => v !== null);

  const oneTapAnswered = rows.filter((r) => (r.c2_one_tap_basket ?? '').trim() !== '');
  const oneTapUncond = oneTapAnswered.filter((r) => {
    const v = (r.c2_one_tap_basket ?? '').toLowerCase();
    return v.startsWith('yes') || v.startsWith('add them in one tap');
  }).length;
  const oneTapUnder100 = oneTapAnswered.filter((r) => {
    const v = (r.c2_one_tap_basket ?? '').toLowerCase();
    return v.startsWith('yes') || v.startsWith('add them in one tap') || v.includes('under ₹100') || v.includes('under 100');
  }).length;

  const atLeastOne = failures.filter((v) => v >= 1).length;
  const atLeastTwo = failures.filter((v) => v >= 2).length;
  const primaryRate = pct(atLeastTwo, failures.length);

  // Additional fieldwork breakdowns (only populated when columns exist)
  const accessCounts = { messOnly: 0, basicKettle: 0, fullOrSharedKitchen: 0 };
  for (const r of rows) {
    const a = (r.cooking_access ?? '').toLowerCase();
    if (!a) continue;
    if (a.includes('no cooking')) accessCounts.messOnly += 1;
    else if (a.includes('basic')) accessCounts.basicKettle += 1;
    else accessCounts.fullOrSharedKitchen += 1;
  }

  const blockerCounts = {};
  let blockerResponders = 0;
  for (const r of rows) {
    const b = (r.blockers ?? '').trim();
    if (!b) continue;
    blockerResponders += 1;
    for (const part of b.split(';')) {
      const k = part.trim();
      if (k) blockerCounts[k] = (blockerCounts[k] ?? 0) + 1;
    }
  }

  const savers = rows.filter((r) => (r.min_monthly_saving ?? '').trim() !== '');
  const saveUnder2k = savers.filter((r) => /under ₹500|₹500|₹1,000/i.test(r.min_monthly_saving ?? '')).length;
  const saveUnder1k = savers.filter((r) => /under ₹500|₹500–1,000/i.test(r.min_monthly_saving ?? '')).length;

  const regretRows = rows.filter((r) => (r.regret_30d ?? '').trim() !== '');
  const regretYes = regretRows.filter((r) => !/^no$/i.test((r.regret_30d ?? '').trim())).length;
  const whenHungryRows = rows.filter((r) => (r.when_decided ?? '').trim() !== '');
  const whenHungryYes = whenHungryRows.filter((r) => /hungry/i.test(r.when_decided ?? '')).length;
  const pilotOptIns = rows.filter((r) => (r.pilot_opt_in ?? '').toLowerCase() === 'yes').length;

  const meanSpend = spend.length ? Math.round(spend.reduce((s, x) => s + x, 0) / spend.length) : null;
  const useFourPlus = delegate.filter((v) => v >= 4).length;

  const segSummary = (subset) => {
    const f = subset.map((r) => num(r.b1_planning_failures_7d)).filter((v) => v !== null);
    const sp = subset.map((r) => num(r.a2_weekly_delivery_spend)).filter((v) => v !== null);
    const dl = subset.map((r) => num(r.c1_usefulness)).filter((v) => v !== null);
    const capRows = subset.filter((r) => (r.c2_one_tap_basket ?? '').trim() !== '');
    const capYes = capRows.filter((r) => /^(yes|add them in one tap)/i.test((r.c2_one_tap_basket ?? '').trim())).length;
    const cap100 = capRows.filter((r) => /yes|add them in one tap|under ₹100|under 100/i.test(r.c2_one_tap_basket ?? '')).length;
    return {
      n: subset.length,
      failAtLeast1Pct: pct(f.filter((v) => v >= 1).length, f.length),
      failAtLeast2Pct: pct(f.filter((v) => v >= 2).length, f.length),
      spendMedian: median(sp),
      spendMean: sp.length ? Math.round(sp.reduce((s, x) => s + x, 0) / sp.length) : null,
      intentMedian: median(dl),
      intentFourPlusPct: pct(dl.filter((v) => v >= 4).length, dl.length),
      oneTapBlindPct: pct(capYes, capRows.length),
      oneTapUnder100Pct: pct(cap100, capRows.length),
      oneTapAnswered: capRows.length,
    };
  };
  const kitchenTarget = rows.filter((r) => !/no cooking/i.test(r.cooking_access ?? ''));
  const messOnlyRows = rows.filter((r) => /no cooking/i.test(r.cooking_access ?? ''));

  return {
    source: basename(path),
    synthetic,
    totalCollected: raw.length,
    n: rows.length,
    excluded: { count: excluded, reason: 'lives in family home — outside target segment' },
    hypotheses: [
      {
        id: 'H1',
        label: '≥55% report ≥2 planning failures in 7 days',
        value: `${primaryRate}% (${atLeastTwo}/${failures.length}; ${pct(atLeastOne, failures.length)}% ≥1)`,
        pass: primaryRate >= 55,
      },
      {
        id: 'H2',
        label: 'Median weekly delivery spend ≥ ₹600',
        value: `₹${median(spend) ?? '—'} median (₹${meanSpend ?? '—'} mean, n=${spend.length})`,
        pass: (median(spend) ?? 0) >= 600,
      },
      {
        id: 'H3',
        label: 'Median usefulness / weekly intent ≥ 4/5',
        value: `${median(delegate) ?? '—'} / 5 (${pct(useFourPlus, delegate.length)}% ≥4, n=${delegate.length})`,
        pass: (median(delegate) ?? 0) >= 4,
      },
      {
        id: 'H4',
        label: '≥40% accept a 1-tap gap basket (unconditional)',
        value: `${pct(oneTapUncond, oneTapAnswered.length)}% (${oneTapUncond}/${oneTapAnswered.length}) → ${pct(oneTapUnder100, oneTapAnswered.length)}% (${oneTapUnder100}/${oneTapAnswered.length}) with <₹100 cap`,
        pass: pct(oneTapUncond, oneTapAnswered.length) >= 40,
      },
    ],
    insights: {
      cookingAccess: accessCounts,
      appealMedian: median(appeal),
      appealThreePlusPct: appeal.length ? pct(appeal.filter((v) => v >= 3).length, appeal.length) : null,
      cappedUnder100OneTapPct: pct(oneTapUnder100, oneTapAnswered.length),
      savingUnder2000Pct: savers.length ? pct(saveUnder2k, savers.length) : null,
      savingUnder1000Pct: savers.length ? pct(saveUnder1k, savers.length) : null,
      wave1RegretPct: regretRows.length ? pct(regretYes, regretRows.length) : null,
      wave1DecidedWhenHungryPct: whenHungryRows.length ? pct(whenHungryYes, whenHungryRows.length) : null,
      blockerResponders,
      blockers: blockerCounts,
      pilotOptIns,
      segments: {
        kitchenAccessTarget: segSummary(kitchenTarget),
        messOnly: segSummary(messOnlyRows),
      },
    },
    distribution: {
      failures_7d: countBy(failures),
      spend_bands: countBy(spend),
      usefulness: countBy(delegate),
    },
  };
}

function countBy(values) {
  const out = {};
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  return out;
}

/* ---------------------------- diary ----------------------------- */

function analyseDiary(path, synthetic) {
  const rows = readCsv(path);
  const byUser = new Map();
  for (const r of rows) {
    const id = r.participant_id;
    if (!byUser.has(id)) byUser.set(id, []);
    byUser.get(id).push(r);
  }

  const participants = [...byUser.keys()];
  const shown = rows.filter((r) => (r.verdict_shown ?? '').toLowerCase() === 'yes').length;
  const accepted = rows.filter((r) => (r.verdict_accepted ?? '').toLowerCase() === 'yes').length;
  const cooked = rows.filter((r) => (r.meal_cooked ?? '').toLowerCase() === 'yes').length;

  const cookedThreeDays = participants.filter((id) => {
    const days = byUser.get(id).filter((r) => (r.meal_cooked ?? '').toLowerCase() === 'yes').length;
    return days >= 3;
  }).length;

  return {
    source: basename(path),
    synthetic,
    participants: participants.length,
    days: rows.length,
    funnel: { verdicts_shown: shown, verdicts_accepted: accepted, meals_cooked: cooked },
    acceptanceRate: pct(accepted, shown),
    hypotheses: [
      {
        id: 'D1',
        label: '≥4 of 12 participants cook from a verdict on 3+ days',
        value: `${cookedThreeDays}/${participants.length}`,
        pass: participants.length > 0 && cookedThreeDays / participants.length >= 4 / 12,
      },
      {
        id: 'D2',
        label: 'Basket acceptance rate ≥50% of verdicts shown',
        value: `${pct(accepted, shown)}%`,
        pass: pct(accepted, shown) >= 50,
      },
    ],
  };
}

/* ----------------------------- run ------------------------------ */

const [, , argSurvey, argDiary] = process.argv;
const surveyPath = resolve(argSurvey, 'responses.csv', 'responses.sample.csv');
const diaryPath = argDiary
  ? resolve(argDiary, 'diary.csv', 'diary.sample.csv')
  : existsSync(join(here, 'diary.csv'))
    ? { path: join(here, 'diary.csv'), synthetic: false }
    : null;

if (!surveyPath) {
  console.error('No survey CSV found. Add research/responses.csv or keep the sample.');
  process.exit(1);
}

const findings = {
  generatedAt: new Date().toISOString(),
  warning:
    surveyPath.synthetic || diaryPath?.synthetic
      ? 'SYNTHETIC SAMPLE DATA — these rows are illustrative, not collected from participants. Replace with real CSVs before citing any result.'
      : null,
  survey: analyseSurvey(surveyPath.path, surveyPath.synthetic),
  diary: diaryPath
    ? analyseDiary(diaryPath.path, diaryPath.synthetic)
    : { status: 'pending_fieldwork', synthetic: false, plannedParticipants: 12 },
};

const out = join(here, 'findings.json');
writeFileSync(out, `${JSON.stringify(findings, null, 2)}\n`);

/* ---------------------------- report ---------------------------- */

const line = '─'.repeat(66);
console.log(`\nCook In — validation analysis`);
console.log(line);
if (findings.warning) console.log(`⚠  ${findings.warning}\n`);

const s = findings.survey;
const excl = s.excluded.count ? `   excluded=${s.excluded.count} (${s.excluded.reason})` : '';
console.log(`SURVEY  ${s.source}   total=${s.totalCollected}   eligible n=${s.n}${excl}`);
for (const h of s.hypotheses) {
  console.log(`  ${h.pass ? 'PASS' : 'FAIL'}  ${h.id}  ${h.label}\n        → ${h.value}`);
}

if (findings.diary && 'funnel' in findings.diary) {
  const d = findings.diary;
  console.log(`\nDIARY   ${d.source}   participants=${d.participants}   days=${d.days}`);
  console.log(`  funnel  shown ${d.funnel.verdicts_shown} → accepted ${d.funnel.verdicts_accepted} → cooked ${d.funnel.meals_cooked}`);
  for (const h of d.hypotheses) {
    console.log(`  ${h.pass ? 'PASS' : 'FAIL'}  ${h.id}  ${h.label}\n        → ${h.value}`);
  }
} else {
  console.log(`\nDIARY   not yet fielded (target n=12 · opted-in leads=${s.insights.pilotOptIns})`);
}

console.log(line);
console.log(`written: research/findings.json\n`);
