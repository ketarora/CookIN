# Validation & Execution Pack

Everything needed to field campus research, run reproducible analysis, model unit economics, and execute the 3-phase rollout — matching the 5-slide submission deck (`_deck/Cook-In-Submission-5-Slides.pdf`).

```
research/
  survey.md                the instrument, read aloud as written (v1.0)
  DEPLOY-SURVEY.md         5-min Google Form build guide + 48-hr campus blitz playbook
  code.gs                  Google Apps Script builder for the campus survey form
  protocol.md              pre-registered hypotheses, gates, falsifiers & change log
  interview-guide.md       30-minute discovery interview
  execution-plan.md        3-phase rollout, timeline/Gantt, costs & risk register
  VIDEO-SCRIPT.md          2:30–3:00 prototype walkthrough recording script
  honesty.md               explicit provenance ledger (verified vs pending OTP/fieldwork)
  analyze.mjs              survey + diary analysis → findings.json
  model.mjs                student-cohort impact model with Food cannibalisation and sensitivity
  campus-survey.html       offline mobile intercept collector → downloads exact responses.csv
  export-trace.mjs         captures authenticated GET /swiggy/trace → research/live-trace.json
  responses.sample.csv     SYNTHETIC 12-row fixture
  diary.sample.csv         SYNTHETIC 12-participant diary fixture
  projected-responses.csv  SYNTHETIC 65-row campus distribution fixture (for testing)
  projected-diary.csv      SYNTHETIC 84-day diary fixture (for testing)
  findings.json            latest analysis output (generated; flagged SYNTHETIC until real CSVs land)
```

## Running the analysis

```bash
node research/analyze.mjs                                              # real CSVs (or .sample.csv fallback)
node research/analyze.mjs projected-responses.csv projected-diary.csv  # test 65-row campus distribution
node research/model.mjs                                                # reproduce Slide 04 unit economics
```

`analyze.mjs` refuses to be silent about provenance: whenever a file is missing or its name includes `sample` or `projected`, it prints a prominent `SYNTHETIC` warning and sets `synthetic: true` in `findings.json`.

## The honesty rule

**`responses.sample.csv`, `diary.sample.csv`, `projected-responses.csv`, and `projected-diary.csv` are synthetic fixtures.** They exist so the pipeline and deck layout can be tested before campus fieldwork closes. Never cite synthetic rows as collected participant results.

Before final competition upload (22 Dec 2026):

1. Field the survey via Google Forms (`research/DEPLOY-SURVEY.md`) or offline mobile intercept (`research/campus-survey.html`, open directly in any mobile browser) for `n ≥ 60` and export `research/responses.csv`.
2. Run the 7-day diary (`n = 12`) and export `research/diary.csv`.
3. Run `node research/analyze.mjs` and place real numbers onto Slide 01 regardless of pass/fail.
4. Complete the live Swiggy OTP handshake once in Profile → Swiggy MCP Hub and save `research/live-trace.json`:
   `node research/export-trace.mjs --email <your-login> --password <your-password>`
