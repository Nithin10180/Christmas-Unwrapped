# Christmas Unwrapped

> *"Some gifts are meant to be discovered."*

**Christmas Unwrapped** — a mobile-first, luxury interactive Christmas experience built for **zero-cost hosting on the Vercel Hobby plan (₹0)** using a single GitHub repository, single Vercel project, and single public URL.

## What's Included (Phase 2)

- **Claude-inspired interactive snowfall & snowman physics:** Real-time Canvas 2D simulation (`70%` tiny / `25%` medium / `5%` crystals), directional pointer velocity, acceleration, CW/CCW vortex swirling, inertia & damping, height-map snow accumulation with carved depressions, rolling/lifting multiple organic snowballs, 2-tier and 3-tier snowman stacking (eyes, carrot nose, twig arms, burgundy scarf, buttons), unstable 4+/off-center collapse back into a natural snow mound, gentle snowball shake reactions on the 3D tree & gifts, and a discreet `Reset snow` button.
- **Numbered 3D luxury gift carousel & procedural Santa delivery:** Real Three.js PBR scene with 10 distinct gift boxes wearing brushed champagne-gold hanging number tags (`01`–`10`), original procedural 3D Santa Claus, dark walnut & brass sleigh, glowing lantern, and 4 articulated galloping reindeer connected by reins. Subtle ambient Santa flights cross the distant sky every 35–70s. Pressing `Discover Your Gift` runs a coordinated GSAP state machine (`SPINNING` → `SANTA_APPROACHING` mid-spin → `GIFT_SELECTED` closed → `SANTA_DELIVERING` same single gift with handwritten `To/From` tag → `SANTA_DEPARTING` waving arm → `GIFT_UNWRAPPING` only after Santa exits → `GIFT_REVEALED`), with a discreet `Skip Animation` control and reduced-motion support.
- **One lucky gift per visitor with balanced CSPRNG randomisation:** Uses Python's `secrets` module with atomic ETag conditional writes on private Vercel Blob storage. Enforces **at least 4 distinct gift numbers in every rolling 5-claim window**, **no back-to-back repeat**, recency/frequency weighting toward less-awarded gifts, and strict one-gift immutability per visitor per event (`CHRISTMAS_EVENT_ID`).
- **Returning visitors, duplicate-name prevention & editable display name:** Normalised event-scoped name reservation (NFKC + whitespace collapse + casefold) with atomic `if_absent` writes, private Argon2id-hashed recovery codes (`CU-XXXX-XXXX-XXXX`), `Already visited? Sign in again` modal, neutral duplicate-name error (zero PII leakage), and a discreet top-right Profile Menu (`My Christmas Gift`, `Edit Display Name`, `Replay Santa's Delivery`, `Send to a Friend`, `Download Greeting`, `Logout`, `Sign In Again`).
- **Personalised greeting cards & Send to a Friend (`/s/{inviteId}`):** Default public sender is always **`Nithin`** (`With love, Nithin ❤️`) via `frontend/src/config/site.ts`. Visitors can create independent shareable invitation links with a custom sender name (including inline clickable signature editing), optional recipient name, optional 300-char note, live preview, WhatsApp/Copy/Native Share, and a luxury wax-seal envelope opening animation exclusively for `/s/{inviteId}` links. High-resolution `1080×1350` PNG export includes the lucky gift number and approved sender signature with zero PII in filenames or public share URLs.
- **Private admin dashboard (`Santa's Private Dashboard`):** Hidden owner entry (`Name: Nithin`, `Age: 100`, private numeric `ADMIN_ENTRY_TRIGGER` checked before ordinary `1..100` age and email validation) followed by Argon2id password (+ optional TOTP) verification, HttpOnly session cookies, CSRF protection, and rate limiting. Displays real IST analytics including returning visitors, claimed/unclaimed, delivered/opened, most & least awarded gift, greeting downloads, delivery replays, invitations created/opened, gifts claimed via invites, clickable Gift 01–10 recipient drill-down, 13-column management table (plus mobile expandable cards), formula-safe CSV/XLSX exports, and record deletion.
- **Future Phase 3 asset slots preserved:** `frontend/public/assets/gifts/gift_01..gift_10/` and `frontend/public/assets/audio/background/` remain intentionally empty (no invented gift content, no audio, no Jesus photo experience yet).

## Architecture (Vercel Only)

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, Three.js, GSAP, Canvas 2D, locally optimised WebP backdrops (`bg_desktop.webp`, `bg_mobile.webp`, `cake_slice.webp`), Cormorant Garamond / Manrope / Alex Brush typography.
- **Backend:** Python FastAPI running as a Vercel Serverless Function (`/api/index.py` → `backend/app/main.py`).
- **Storage:** Private **Vercel Blob** store with `?cache=0` consistent reads and `If-Match` / `x-if-match` ETag conditional writes. Local development uses a thread-safe atomic JSON store under `.local_data/blob/` (gitignored and automatically disabled on Vercel).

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
python -m backend.app.security.hash_password
```

Fill in `SESSION_SECRET`, `ADMIN_ENTRY_TRIGGER`, and `ADMIN_PASSWORD_HASH`. Keep `BLOB_READ_WRITE_TOKEN` empty locally (`ALLOW_LOCAL_FILE_STORE=true`) and `COOKIE_SECURE=false` for localhost.

Start backend and frontend:
```powershell
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
npm --prefix frontend run dev
```

Open `http://localhost:5173`. In `npm run dev` only, append `?__devDate=2026-12-25` (or `2026-12-24`, `2026-12-28`, `2026-12-31`, `2027-01-01`, `2026-12-20`) to test festival date greetings.

## Verification & Automated Tests

```powershell
pytest -c pytest.ini backend/tests -v
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

Backend tests cover ordinary age validation (`1..100` inclusive vs `0`/negative/decimal/`101+`), case-insensitive hidden admin trigger (`age: 100`), duplicate normalised name prevention, recovery code login, display name updates, strict one-gift-per-visitor claims, concurrent claim race protection, **10,000-claim rolling-window RNG verification**, invitation create/open/claim tracking, legacy multi-spin record migration, retention cleanup, CSRF, formula-injection CSV sanitization, and XLSX exports.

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
- `BLOB_READ_WRITE_TOKEN=<auto-injected when connecting Private Vercel Blob>`
- `BLOB_STORE_ID=<set if not auto-derivable from token>`

## Important Operational Notes

- **Legacy multi-spin migration:** Existing Phase 1 records containing `selectedGiftHistory` are migrated non-destructively on read/write by preserving the **first awarded gift** for the event while keeping historical arrays intact (never silently deleted).
- **Identity & deduplication caveat:** Because visitors are not forced to create accounts or verify real-world IDs, optional email and anonymous browser sessions + normalised names cannot strictly guarantee one gift per physical human across entirely separate devices or distinct names.
- **Free-tier Blob usage:** Snow particle/physics interactions run 100% client-side with zero backend calls. Dashboard analytics read a single summary index blob (`index/visitors_summary.json`), and auto-refresh defaults to **OFF** to conserve Vercel Hobby-tier read quotas. Distribution updates happen atomically only on new gift claims.
- **Private files excluded:** `.env`, `.local_data/`, `references/`, and video recordings (`*.mp4`, `*.mov`, `*.webm`) are ignored by both `.gitignore` and `.vercelignore`.

## License

MIT License — see [LICENSE](./LICENSE).
