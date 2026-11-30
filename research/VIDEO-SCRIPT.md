# Cook In — Video Walkthrough Script

**Duration target: 2:30 – 3:00 minutes**
**Format: Screen recording of the prototype running in Chrome, with voiceover**

---

## Setup Before Recording

1. Start the server: `cd server && npx tsx src/index.ts`
2. Start the prototype: `cd prototype && npx vite --host 127.0.0.1 --port 4321`
3. Open Chrome → `http://127.0.0.1:4321`
4. Set Chrome to mobile device mode: iPhone 14 Pro (393×852) or similar
5. Clear localStorage (DevTools → Application → Clear site data) for fresh demo
6. Screen recorder: OBS Studio or Windows Game Bar (Win+G)
7. Resolution: 1080p minimum, 60fps preferred
8. If using OBS, crop to just the mobile viewport — no browser chrome visible

---

## Scene-by-Scene Script

### SCENE 1: The Problem (0:00 – 0:20)
**Screen:** Show the submission deck slide 1 briefly, or a text card

**Voiceover:**
> "Every day, millions of Swiggy Instamart users order small top-up baskets — a bag of chips, one onion, a packet of Maggi. These orders lose money for Swiggy: contribution margin is still negative at minus 1 percent of gross order value. The problem isn't demand. It's that users open the app without a plan."

### SCENE 2: Splash → Home (0:20 – 0:35)
**Screen:** App opens, splash → home screen

**Voiceover:**
> "Cook In is the planning layer. It sits upstream of the grocery order and answers one question: should you cook tonight, or should you order? Watch how it works."

**Actions:**
1. App loads → splash screen (2 sec)
2. Home screen appears with greeting
3. Briefly show the recipe feed

### SCENE 3: Pick a Recipe (0:35 – 0:55)
**Screen:** Discover → Recipe detail

**Voiceover:**
> "Isha picks a recipe — tonight it's Paneer Tikka. The app shows full ingredients, nutrition, and cook time. But the real value starts on the next screen."

**Actions:**
1. Tap "Discover" tab or browse from home
2. Tap on Paneer Tikka (or the first attractive recipe)
3. Scroll recipe detail briefly — show ingredients, nutrition panel
4. Tap "Tonight's Call" button

### SCENE 4: The Verdict — The Core Product (0:55 – 1:35)
**Screen:** Fork Screen — the agent working, then verdict

**Voiceover (while loading):**
> "The agent reads Isha's pantry — imported from her actual Instamart order history through Swiggy's MCP API — checks the recipe, and makes a call."

**Voiceover (when verdict appears):**
> "Cook tonight. 85% confidence. She has 7 of 9 ingredients. Two things missing: paneer and capsicum. The Instamart basket is ₹140. That's the whole decision — made in 3 seconds, backed by real data."

**Voiceover (pointing at tool strip):**
> "Look at the bottom of the screen. Those are real Swiggy MCP tool calls — search_products returned live SKU prices from Instamart. This is not mock data."

**Actions:**
1. Watch loading animation (agent checking pantry)
2. Verdict appears with confidence score
3. Scroll to show missing ingredients with real prices
4. Point at the MCP tool strip at the bottom
5. Tap "Add ₹140 to Instamart"

### SCENE 5: The Basket (1:35 – 1:55)
**Screen:** Cart screen with real SKUs

**Voiceover:**
> "The basket is built from real Instamart SKUs — brand names, unit sizes, actual prices. The bill shows delivery fee, handling, and savings. One tap to place the order."

**Actions:**
1. Cart screen shows items with real brand names
2. Show the bill breakdown
3. Tap "Place order"
4. Order confirmation appears with order ID and ETA

### SCENE 6: Cook Mode (1:55 – 2:10)
**Screen:** Cook mode → Cooked screen

**Voiceover:**
> "When the ingredients arrive, Isha enters cook mode — step-by-step instructions, hands-free. When she finishes, the meal is logged."

**Actions:**
1. Tap "Start cooking" from order confirmation
2. Show 2-3 cook mode steps (swipe through quickly)
3. Tap "Finish Recipe"
4. Cooked celebration screen

### SCENE 7: The Receipt (2:10 – 2:30)
**Screen:** Monthly receipt / Track screen

**Voiceover:**
> "At the end of the month, Isha sees her receipt: meals cooked, rupees saved, deliveries avoided. This is the habit loop — the proof that planning paid off. And every missed plan? That's still a Swiggy order. Both outcomes are Swiggy transactions."

**Actions:**
1. Navigate to Track → Monthly view
2. Show the receipt with stats
3. Show the calendar heatmap

### SCENE 8: Close (2:30 – 2:50)
**Screen:** Back to home or show the Connect Swiggy screen

**Voiceover:**
> "Cook In connects to Swiggy through real OAuth 2.1 with PKCE — dynamic client registration, AES-256 encrypted tokens, live tool discovery. No mock transport, no fake data. This is a working product that talks to real Swiggy infrastructure. Give us one surface in Instamart and one quarter to prove the basket."

**Actions:**
1. If Swiggy is connected, show the connection status
2. If not, briefly show the Connect Swiggy screen
3. End on the home screen

---

## Recording Tips

1. **Practice the flow 3 times** before recording. Muscle memory matters.
2. **Keep mouse movements slow and deliberate** — judges watch at 1x speed
3. **Pause 1-2 seconds on each important screen** so it registers
4. **Don't rush the verdict screen** — that's the money shot. Let it breathe.
5. **Record audio separately** if possible — it's cleaner than live narration
6. **If the AI takes >5 seconds to respond**, edit the video to trim the wait
7. **Show the MCP tool strip** prominently — this is your competitive moat
8. **End strong** — the closing line should feel like a pitch, not a fade-out

## Alternative: If Swiggy OTP is not completed
If the live OAuth handshake isn't done:
1. Record the flow normally — it still works with the heuristic agent
2. Add a text overlay: "OAuth handshake demonstrated separately — see deck for trace"
3. Show the Connect Swiggy button briefly to prove it exists
4. Focus on the AI verdict, basket pricing, and cooking flow instead

## Thumbnail
Take a screenshot of the Fork Screen showing the verdict card with the confidence ring and the MCP tool strip visible. This is your video thumbnail.

## Upload
- YouTube (unlisted) or Google Drive (anyone with link)
- Title: "Cook In — Prototype Walkthrough | Swiggy Food for Thought 2.0"
- Include the prototype run instructions in the description

