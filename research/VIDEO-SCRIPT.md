# Cook In — Peak Submission Video Script & Exact Screen Choreography

- **Final target runtime:** **2 min 30 sec – 2 min 40 sec** (strict limit: 3:00)
- **Live app URL:** `https://cookin-qkvs.onrender.com`
- **Slide PDF:** `_deck/Cook-In-Submission-5-Slides.pdf`
- **Delivery rule:** Speak at a calm, sharp founder pace. Pause **1.5 seconds** on every button press/verdict flip so I can trim waits cleanly and add zoom/captions during FFmpeg post-production.

---

## Pre-Flight Checklist (Do Before Pressing Record)

1. **Tab 1 (Warm Render):** Open `https://cookin-qkvs.onrender.com/health` (~40s on cold wake) and confirm `"ai": "gemini"`, `"openrouterConfigured": true`. Leave this tab open.
2. **Tab 2 (Submission PDF):** Open `_deck/Cook-In-Submission-5-Slides.pdf` zoomed to fit full slide (`Fit to page`), sitting on **Slide 1**.
3. **Tab 3 (Live Prototype):** Open `https://cookin-qkvs.onrender.com` → press **`Ctrl + Shift + R`** (fresh cache) → open `#home` so the demo account & seeded receipt are already bootstrapped (no typing signup during recording).
   - Also keep `https://cookin-qkvs.onrender.com/#carousel` open in **Tab 4** (ready for a crisp 8-second onboarding flash).
4. **Clean Chrome Window:** Hide bookmarks bar (`Ctrl + Shift + B`), close extra tabs/notifications, and press **`F11`** (fullscreen). Keep desktop zoom at `100%` (the app centers the `390 × 844` phone frame automatically — easy to crop or composite into `1920 × 1080` studio framing).
5. **Best Optional Boost (if doing live Swiggy OTP):** Complete OTP once before recording via **Menu (`#profile`) → `Connect Swiggy (OAuth PKCE)`** on an account with a serviceable Instamart PIN so real SKU carts + tool traces appear on camera. If not serviceable/throttled, stay honest and keep Cue 5 cleanly showing the `Instamart / Swiggy Food / Dineout` tabs + `Connect Swiggy (OTP)`.
6. **Recording Rule for Editing:** If you stumble a word or wait 3 seconds for an API call, **don't stop recording** — stay quiet for 1 second, re-read that line clearly, and move on. I will cut silences, trim dead waits, add slide bumpers, studio frame, voiceover `loudnorm`, and burned-in captions in post.

---

## Kab · Kahan · Kya · Kaise Kholna Hai (Cue-by-Cue Shotlist)

| Cue | Time | Tab / Screen | Exact Click & Scroll Choreography | Core Message (Hitting the Rubric) |
|---|---|---|---|---|
| **01 · Hook** | `0:00 – 0:16` | **Tab 2:** PDF Slide 1 | Start on Slide 1. Hold steady 3s → sweep cursor slowly across **`−1.0%`** (Instamart) → **`+3.4%`** (Food) → **`n = 28`** survey card. | Problem size + primary campus data (`82.6%`, `88%` mess/kettle). |
| **02 · Onboarding** | `0:16 – 0:28` | **Tab 4:** `#carousel` | Flash Screen 1 (`Pantry first`) → click **`Next`** → flash Screen 2 (`A verdict. Not another feed`) → click **`Next`** → pause 2.5s on Screen 3 (**`Four servers. Sixty-two tools. One loop.`**). | 3 distinct onboarding screens + Swiggy 4-MCP stack. |
| **03 · Vision Fridge Scan** | `0:28 – 0:52` | **Tab 3:** `#home` → `#stocklist` | Switch to `#home`. Scroll smoothly to **`What's in your fridge? Let's cook`** → click it (`ScanSheet` opens) → click **`Scan sample shelf with AI`** (or upload real fridge pic) → pause on result → click **`Review 8 items in stocklist`** → hold 2s showing grouped pantry + bottom note (`below 55% unchecked`). Click top-left **`<`**. | Live Gemini Vision scan + zero-typing `get_orders` onboarding + confidence guardrail. |
| **04 · Tonight's Call + Live Flip** | `0:52 – 1:38` | **`#home` → `#fork`** | At top of `#home`, click **`Tonight's call · Cook Beetroot tikki or order?`**. Leave **`35m std` · `₹200`** active (hold 2s). Click **`Why this verdict?`** to expand reasoning trace. Scroll down to **`Missing 2 things`** + highlight the lime **`Under ₹100 gap cap`** badge. Scroll back up → click **`15m rushed`** → **HOLD 3s** as Gemini flips live to **Order tonight** (`Order on Swiggy Food`). Click **`35m std`** → click bottom CTA **`Shop ₹... on Instamart`**. | **MONEY SHOT:** Live AI decision, research-backed `<₹100 Gap Cap` (`6.3% -> 37.5%`, 6× lift), and pro-Swiggy `Cook` vs `Order` fork. |
| **05 · 4-Server Swiggy MCP Hub** | `1:38 – 2:04` | **`#cart` → `#profile`** | On `#cart`, pause 2s on **`Instamart`** tab (show live SKUs/bill or Gap Basket + `Connect Swiggy (OTP)` — never silent checkout). Click **`Swiggy Food`** tab → pause 1.5s → click **`Dineout`** tab → pause 1.5s. Go back & open **Menu (`#profile`)** → hold 2.5s on the black **`SWIGGY BUILDERS CLUB · 4 MCP SERVERS · 62 tools`** card. | Real OAuth 2.1 PKCE `S256` across `/im` (16), `/food` (20), `/dineout` (11), `/scenes` (15); zero mocks. |
| **06 · Habit Loop & Receipt** | `2:04 – 2:24` | **`#profile` → `#monthly` → `#receipt`** | Inside Menu (`#profile`), click **`Monthly log`** → hold 2s showing real SQLite calendar days → click **`<`** → click **`Monthly savings receipt`** → watch numbers animate up (`₹8,820`, `49 meals`, `17.2 kg`) → click **`Share your month`** to pop open the 9:16 ShareCard for 2s. | Closed SQLite retention loop inside Student Rewards + organic viral card. |
| **07 · Business Case & Ask** | `2:24 – 2:40` | **Tab 2:** PDF Slide 4 → Slide 5 | Switch to PDF Slide 4 (hold 4s pointing at **`₹369.2 Cr`** book-wide prize & **`22%` break-even**) → Page Down to **Slide 5** → sweep onto bottom-right ask (**`One surface inside Student Rewards & Instamart`**). | Fundable P&L discipline (`₹0.57 L` gated pilot before `₹5 Cr` pod). |

---

## Exact Voiceover Script (Read Word-for-Word per Cue)

### CUE 1 (`0:00 – 0:16`) · Slide 1
> "Quick commerce loses money on small impulse top-ups — Instamart's contribution margin is still minus 1%. Meanwhile, in our 28-student campus survey, 82.6% ran into a cook-or-order deadlock every week, and 88% stay in mess or kettle rooms where normal recipe apps fail. Students don't want more recipes. They want one honest 6 PM decision."

### CUE 2 (`0:16 – 0:28`) · `#carousel`
> "We built **Cook In**: an AI planning layer inside Swiggy Student Rewards that reads your kitchen, makes one clear call, and connects across four Swiggy MCP servers — sixty-two live tools — in a single closed loop."

### CUE 3 (`0:28 – 0:52`) · `#home` → `ScanSheet` → `#stocklist`
> "Zero manual typing. Students either import past Instamart orders via `get_orders`, or tap Scan and send a real shelf photo straight to Gemini Vision. Eight ingredients detected in under three seconds — and anything below 55% confidence stays unchecked until you verify it."

### CUE 4 (`0:52 – 1:38`) · `#fork` *(Hero Moment — Speak Slow)*
> "Now watch **Tonight's Call** on Beetroot tikki. With 35 minutes and ₹200, live Gemini weighs my kitchen stock against delivery, picks Cook, shows its reasoning, and prices just the missing ingredients with a lime **Under ₹100 gap cap** badge. Why `<₹100`? Because in our survey, blind 1-tap baskets got just 6.3% uptake due to fee anxiety — adding this transparent ₹100 cap lifted acceptance six-fold to 37.5%.
>
> And if I'm actually rushed after a late lab? Watch — tap **`15m rushed`**, and the verdict flips live to **Order on Swiggy Food**. Whether you cook or order, Swiggy captures the transaction."

### CUE 5 (`1:38 – 2:04`) · `#cart` → `#profile`
> "Every basket routes cleanly into Swiggy's real Builders Club ecosystem — Instamart for missing grams, Swiggy Food on busy nights, plus Dineout and Scenes — all running live OAuth 2.1 with PKCE S256 and AES-256 sealed tokens. Zero mock data, and zero silent one-tap checkouts."

### CUE 6 (`2:04 – 2:24`) · `#monthly` → `#receipt`
> "Every home-cooked meal writes back to SQLite — powering a real monthly calendar, a savings receipt tracking rupees kept and deliveries replaced, and a 9:16 card built for campus Stories."

### CUE 7 (`2:24 – 2:40`) · PDF Slides 4 & 5
> "We even priced cannibalisation honestly: at 22% break-even displacement, Cook In protects Food EBITDA while turning skipped nights into higher-margin planned baskets. Every 100 bps lift across Instamart's book is worth ₹369 crore a year. Give us one surface in Student Rewards and ₹57,000 for a 6-week two-campus pilot to prove it."

---

## Hindi / Hinglish Quick Pointers (While Recording)

- **Speed fast nahi rakhni:** Normal confident pace rakho; har major tap (`15m rushed`, `Scan sample shelf`, `Share your month`) pe **1.5–2 seconds rukna** taaki viewer ko effect dikhe.
- **Agar live AI 2–3s le:** Chup rehna (panic mat karna!), result aane ke 0.5s baad line continue karo — editing mein wait smooth trim ho jayega.
- **Jab video record ho jaye:** Raw `.mp4` (ya mic + screen clip) file path yahan drop kar dena — local `FFmpeg 9.0.2` pipeline already set hai studio framing, clean slide intro/outro, burned-in captions, aur audio polish add karne ke liye!
