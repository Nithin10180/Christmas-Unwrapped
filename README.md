# Christmas Unwrapped

> *"Some gifts are meant to be discovered."*

**Christmas Unwrapped** — a mobile-first, cinematic interactive Christmas experience built for **zero-cost hosting on the Vercel Hobby plan (₹0)** using a single GitHub repository, single Vercel project, and single public URL.

## What's New in Final Cinematic Release

- **Full-Screen Opening Mouse Introduction (`101.mp4`):** Plays once per browser tab session (`sessionStorage`) with original audio, blurred darkened duplicate landscape fill, subtle edge lighting, `Skip Intro`, and an elegant one-tap entrance if unmuted autoplay is blocked. Background music stays completely silent during `101.mp4` and resumes on Santa's arrival. Skipped automatically on refresh during an active gift experience or `/s/:inviteId`.
- **5-Second Opening Santa Sky Ride + Interactive 3D Christmas Tree & Star (`MagicalChristmasTree.tsx`):** Immediately after `101.mp4`, Santa swoops in from the upper-left sky on a ~5.2s curved 3D path, sprinkles golden dust straight toward the tree's brightest five-pointed beveled golden star, ignites 72 fairy lights **top-to-bottom**, and reveals the homepage. Clicking/tapping the star shifts falling snowflakes temporarily to champagne gold, fires a shooting star, and reveals a repeatable two-stage wish message signed `— Nithin`. Winning a gift shoots a golden star trail to the gift box (with a full-screen starburst for Gift 10).
- **All 10 Physical Gifts + Personalised Envelopes + Butterflies + Assigned Meme Videos:** Every gift preserves its physical artwork/interaction (plus **Gift 08** optional 100% local private photo upload & downloadable blessing card PNG), flows through its bespoke envelope & full-viewport butterfly swarm into the personalised letter, and reveals a prominent glowing **`Watch Your Gift Meme`** CTA (or exclusive **`Unlock Your Golden Surprise`** for Gift 10) using `IntersectionObserver` attention pulsing. Clicking opens a lazy-loaded, aspect-preserving (`object-contain` + blurred duplicate backdrop) full-screen player with smooth BGM fade-out/resume preserving playback position, `"Hope that made you smile! 😂🎄"`, replay/back/share actions, and an optional **`Make a Christmas Wish ✨`** star interaction.
- **Included Production Videos (`frontend/public/videos/`):** All 11 H.264 MP4s (`intro/101.mp4` + `gifts/gift-01.mp4`..`gift-10.mp4`, exact mapping `1/Meme 1.mp4`..`9/Meme 9.mp4`, `10/100.mp4`) are explicitly un-ignored in `.gitignore` and `.vercelignore` while commercial audio and `references/` remain excluded.

## What's New in Phase 5

- **Hardened Private Admin Authentication (`503` / `401` / `429`):** Missing or invalid `ADMIN_PASSWORD_HASH` returns `503` (`X-Auth-Error: auth_unconfigured`) without consuming rate-limit tokens. Expired challenges return a dedicated expired-session `401` (`challenge_expired`). Rate-limited attempts return `429` with `Retry-After` driving a live `MM:SS` countdown and disabled submit button (zero polling during cooldown). Added `python -m backend.app.security.hash_password --write-env` for private local Argon2id password setup (minimum 12 characters, refuses reusing `ADMIN_ENTRY_TRIGGER`).
- **Enhanced Snow Rolling, Throwing & Snowman Physics:** Direct sliding across the snowbank starts rolling a snowball immediately after ~6px (no long press required), with volume-based radius growth (`r = cbrt(r³ + dm)`), true rolling rotation (`dx / max(8, r)`), rotating snow-clump speckles, mobile lift offset, quick-tap snowman waving without detaching snowballs, full upward ballistic throwing (snowballs never vanish above the top edge), and tumbling carrot/scarf/twig props on collapse.
- **Upgraded 8-Reindeer Santa Rig & Optional `Ride With Santa` View:** Ascending V/pair team of golden-rimmed articulated reindeer leading to Rudolph's warm red beacon halo, live golden hoof-sparkle trails, sparkling red velvet coat, symmetric fur-cuffed arms gripping taut golden reins, and an optional **`Ride With Santa`** / **`Santa Ride`** pill offering a ~7.5s rear-camera flight over a glowing alpine village before returning seamlessly to normal open-sky flybys.

## What's New in Phase 4

- **Cinematic Opening-Screen 3D Santa Flyby (`SantaSkyFlyby.tsx`):** Upgraded procedural 3D Santa Claus, carved mahogany & champagne-gold sleigh with wrapped mini gifts and warm garland bulbs, wind-responsive beard & velvet hat, articulated waving arm, and **4–6 galloping anatomically proportioned reindeer** connected by leather harnesses & reins. Appears **immediately on the welcome screen before registration** (`pointer-events: none`), emerging small and distant in the upper-left sky, curving through a banked three-quarter approach, passing close while waving, and exiting into the upper-right distance (size driven by true perspective distance). Cycles across three distinct flight paths every 30–50s (Path A close curved pass, Path B distant moon silhouette, Path C wide circular tree/village sweep). Automatically pauses during carousel gift delivery so **two Santas never appear simultaneously**.
- **Automatic Looping Background Audio (Zero Visible UI):** Single root `HTMLAudioElement` (`useBackgroundMusic`) enabled by default (`volume = 1.0`, `muted = false`, `loop = true`), ignoring legacy mute/volume storage keys. Zero visible music controls, icons, sliders, or modals anywhere on the site. Attempts immediate autoplay on load and listens globally for the very first browser-permitted gesture (click, tap, snow interaction, input focus, keydown) to begin synchronously. Continues seamlessly across every screen and `Enter Again`, pausing only inside the private admin dashboard. Handles missing audio gracefully.
  - Local playback: place your authorised MP3 at `frontend/public/assets/audio/background/last-christmas-loop.mp3` (excluded from Git & Vercel via `.gitignore` and `.vercelignore`).
  - Authorised production audio: configure `VITE_BACKGROUND_MUSIC_URL` in Vercel (HTTPS URL you are authorised to stream).
- **Advanced 4-Layer Interactive Snowfall & Snowman Builder:** Real-time Canvas 2D simulation (`65%` tiny `0.7–1.5px`, `25%` medium `1.5–3px`, `8%` crystals `3–5px`, `2%` foreground soft-focus bokeh `5–8px`) with warm street-lamp amber highlights, cool moonlit tones, directional pointer inertia, CW/CCW vortices, Santa wake disturbance, and a **substantial interactive snowbank** (`45–80px` desktop / `35–65px` mobile). Roll snowballs to carve grooves, see the **golden magnetic snap-ring preview** when stacking, build a **2-tier minimal snowman** or **3-tier classic snowman** (burgundy knitted scarf, coal buttons, felt winter hat), watch unstable 4th+ balls wobble and crumble into a real snow mound, and throw snowballs into the tree or carousel safely. Includes contextual desktop/mobile hints, an idle ghost gathering cue, and a discreet snowflake `Reset` button.
- **Universal Bespoke Christmas Envelopes & LARGE Full-Viewport Butterflies (All 10 Gifts):** After opening any of the ten physical gifts, visitors receive a **bespoke animated Christmas envelope** matching that gift (with snow resting on the top edge that slides away on open). Tapping anywhere on the envelope breaks the wax seal, lifts the flap, and launches **large articulated butterflies** (`122–180px` desktop hero / `84–118px` mobile hero, `10` normal / `18` royal gold desktop; `7` normal / `11` royal gold mobile) physically from inside the envelope mouth across a `position: fixed; inset: 0; pointer-events: none` viewport layer, exiting completely beyond the top edge before a delicate shooting star unfolds the personalised ivory letter (~1s animated handwritten signature, `Skip Animation`, `Replay Butterflies`).
- **Brand-New Gift No. 10 — The Golden Christmas Treasure (`GoldenTreasureChest.tsx`):** Replaces *The Golden Letter* with a mahogany & royal-gold luxury treasure chest featuring an interactive rotating golden lock, lid lift, warm golden bloom, decorative virtual ornaments/coins (purely virtual keepsake, no monetary claim), rising rotating crystal Christmas star, downloadable **`THE GOLDEN CHRISTMAS TICKET`** high-res PNG (`1400×720`), exclusive royal golden envelope, diamond-patterned royal golden butterfly swarm, and personalised keepsake letter.
- **All 10 Gifts & Exact Phase 4 Titles:**
  - `01` — **A Warm Christmas Hug** — *Because everyone deserves a little extra warmth.*
  - `02` — **A Bouquet of Happiness** — *May beautiful things bloom in your life.*
  - `03` — **Luxury Chocolate Hamper** — *A little sweetness, especially for you.*
  - `04` — **Magical Christmas Snow Globe** — *A beautiful memory captured in a little world.*
  - `05` — **Christmas Celebration Cake** — *Every little victory deserves a celebration.*
  - `06` — **A Light of Hope** — *Even the smallest light can brighten the darkest night.*
  - `07` — **The Golden Wishing Star** — *A little magic for your biggest dreams.*
  - `08` — **A Christmas Blessing** — *May peace, faith and happiness surround you.*
  - `09` — **A Cup of Comfort** — *A little warmth for your heart and soul.*
  - `10` — **The Golden Christmas Treasure** — *Something extraordinary for someone special.*
- **Unlimited Visitor Re-entry (No Recovery Codes or Duplicate Blocking):** Visitors can enter as many times as they like using the same or different names. Each intentional entry creates a fresh session and receives a fresh balanced CSPRNG gift (while browser refresh preserves the active session's gift and double-clicks stay idempotent). Recovery code popups, duplicate-name errors, and mandatory login modals have been completely removed. Post-gift actions offer `Enter Again`, `Replay Santa's Delivery`, `Replay Butterflies`, `Replay Gift`, `Download Greeting` (plus `Download Golden Ticket` for Gift 10), `Share`, and `Send to a Friend`.
- **Private Admin Dashboard (`Santa's Private Dashboard`):** Hidden owner shortcut (`Name: Nithin` / `nithin` / `NITHIN`, `Age: 100`, private numeric `ADMIN_ENTRY_TRIGGER` checked **before** ordinary `1..100` age/email validation) leads to Argon2id password (+ optional TOTP) verification, HttpOnly session cookies, CSRF protection, and rate limiting. Displays `Total Website Entries`, `Est. Unique Visitors`, `Total Repeat Visits`, `Total Gifts Received`, `Total Gifts Opened`, `Today's Visitors`, `Most Awarded Gift`, clickable Gift `01–10` distribution, `Session ID` + `Gift No. & Title` columns (**repeated names stay separate rows**), CSV/XLSX formula-safe exports (with `Session ID` and `Gift Title`), and record deletion.
- **Public Signature:** Default public sender is always **`Nithin`** (`With love, Nithin ❤️`) via `frontend/src/config/site.ts`. Personalised invitation links (`/s/{inviteId}`) honour custom senders.

## Architecture (Vercel Only)

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, Three.js, GSAP, Canvas 2D, locally optimised WebP backdrops (`bg_desktop.webp`, `bg_mobile.webp`, `cake_slice.webp`), Cormorant Garamond / Manrope / Alex Brush typography.
- **Backend:** Python FastAPI running as a Vercel Serverless Function (`/api/index.py` → `backend/app/main.py`).
- **Storage:** Private **Vercel Blob** store with `?cache=0` consistent reads and `If-Match` / `x-if-match` ETag conditional writes. Local development uses a thread-safe atomic JSON store under `.local_data/blob/` (gitignored and disabled on Vercel).

## Local Development on Windows (PowerShell)

```powershell
cd christmas-unwrapped
pip install -r requirements.txt
npm --prefix frontend install
Copy-Item .env.example .env
```

Generate secrets privately in `.env`:
```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -m backend.app.security.hash_password --write-env
```

Fill in `SESSION_SECRET`, `ADMIN_ENTRY_TRIGGER`, and `ADMIN_PASSWORD_HASH`. Keep `BLOB_READ_WRITE_TOKEN` empty locally (`ALLOW_LOCAL_FILE_STORE=true`) and `COOKIE_SECURE=false` for localhost.

Start backend and frontend:
```powershell
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
npm --prefix frontend run dev
```

Open `http://localhost:5173`. In `npm run dev` only, append `?previewGift=01` through `?previewGift=10` to inspect any gift directly without writing visitor data.

## Verification & Automated Tests

```powershell
pytest -c pytest.ini backend/tests -v
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

## Vercel Hobby Plan Environment Variables (₹0)

Configure under **Settings → Environment Variables → Production**:

- `APP_ENV=production`
- `CHRISTMAS_EVENT_ID=christmas_2026`
- `COOKIE_SECURE=true`
- `ALLOW_LOCAL_FILE_STORE=false`
- `SESSION_SECRET=<random 48+ char secret>`
- `ADMIN_ENTRY_TRIGGER=<private numeric value>`
- `ADMIN_PASSWORD_HASH=<Argon2id hash>`
- `ADMIN_TOTP_SECRET=<optional Base32 secret>`
- `VISITOR_RETENTION_DAYS=30`
- `INVITE_RETENTION_DAYS=60`
- `VITE_BACKGROUND_MUSIC_URL=<optional authorised HTTPS audio URL for production>`
- `BLOB_READ_WRITE_TOKEN=<auto-injected when connecting Private Vercel Blob>`
- `BLOB_STORE_ID=<set if not auto-derivable from token>`

## Important Operational Notes

- **Unauthorised audio excluded:** Commercial recordings (e.g., `frontend/public/assets/audio/background/last-christmas-loop.mp3`) and reference videos (`references/`, `*.mp4`) are strictly excluded by both `.gitignore` and `.vercelignore`. In production, configure `VITE_BACKGROUND_MUSIC_URL` only with audio you are authorised to stream.
- **Browser autoplay policy:** Immediate audible autoplay may be blocked by browsers until the first user interaction; global pointer/touch/click/keyboard listeners start playback synchronously on the first permitted gesture without requiring form submission or showing any music UI.
- **Legacy records:** Historical Phase 1–3 records containing `selectedGiftHistory` remain non-destructively migrated by preserving the first awarded gift.

## License

MIT License — see [LICENSE](./LICENSE).
