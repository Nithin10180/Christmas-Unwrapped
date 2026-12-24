# Christmas Unwrapped 🎄

> *"A little Christmas magic, just for you."*

Phase 1 of **Christmas Unwrapped** — a mobile-first, interactive Christmas snow-globe web experience designed for **zero-cost hosting on the Vercel Hobby plan (₹0)** using a single GitHub repository, single Vercel project, and single public URL.

## Architecture (Vercel Only)

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, **Three.js (WebGL PBR 3D carousel & unwrapping)**, GSAP timelines, Canvas 2D interactive snowfall/accumulation/snowball physics, bespoke photorealistic WebP winter backdrops (`bg_desktop.webp`, `bg_mobile.webp`), editorial cake illustration (`cake_slice.webp`), and Cormorant Garamond / Manrope / Alex Brush typography.
- **Backend:** Python FastAPI running as a Vercel Serverless Function (`/api/index.py` → `backend/app/main.py`).
- **Private Persistent Storage:** Private **Vercel Blob** store accessed exclusively server-side via authenticated REST calls with `?cache=0` consistent reads and `If-Match` / `x-if-match` ETag optimistic concurrency control (no external DB, no Render, no MongoDB, no Supabase, no public PII URLs).
- **Local Development Storage:** Thread-safe and coroutine-safe local atomic JSON store with real SHA-256 ETags under `.local_data/blob/` (gitignored; automatically disabled on Vercel).
- **Static Assets:** Ready-to-populate public asset folders under `frontend/public/assets/gifts/gift_01..gift_10/` and `frontend/public/assets/audio/background/` (Phase 1 intentionally ships zero audio and zero invented gift content).

## Project Structure

```text
christmas-unwrapped/
├── api/
│   └── index.py                  # Vercel Python Serverless Function entrypoint
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app & security headers
│   │   ├── config.py             # Environment variable config
│   │   ├── models/schemas.py     # Pydantic validation schemas
│   │   ├── routers/
│   │   │   ├── public.py         # /api/health, /api/session, /api/visitor/enter, /api/gift/spin, /api/gift/complete
│   │   │   └── admin.py          # Protected /api/admin/* routes (Argon2id + CSRF + HttpOnly session)
│   │   ├── security/
│   │   │   ├── auth.py           # Argon2id, HMAC cookies, TOTP, rate limiting
│   │   │   ├── cookies.py        # HttpOnly/Secure/SameSite cookie helpers
│   │   │   └── hash_password.py  # CLI Argon2id password hash generator
│   │   ├── services/
│   │   │   ├── gift_selector.py  # Unbiased secrets-based no-repeat gift selection
│   │   │   ├── visitor_service.py# Per-visitor records, IST stats, retention purge
│   │   │   └── export_service.py # Formula-injection-safe CSV & XLSX exports
│   │   └── storage/
│   │       ├── base.py           # Abstract BlobStore with ETag retry loop
│   │       ├── vercel_blob.py    # Private Vercel Blob REST client
│   │       ├── local_store.py    # Atomic local dev JSON store with real ETags
│   │       └── factory.py        # Storage selector (fail-closed on Vercel)
│   ├── tests/
│   │   ├── test_randomness.py    # 1,200 complete cycles + boundary + independence + concurrency
│   │   ├── test_blob_store.py    # ETag preconditions + Vercel Blob REST contract tests
│   │   └── test_api.py           # Validation, privacy, authz, CSRF, exports, retention
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/assets/
│   │   ├── gifts/gift_01..gift_10/.gitkeep
│   │   ├── audio/background/.gitkeep
│   │   ├── illustrations/        # bg_desktop.webp, bg_mobile.webp, cake_slice.webp
│   │   └── fonts/.gitkeep
│   ├── src/
│   │   ├── config/gifts.ts       # 10 empty future gift slots + PBR material/shape configs
│   │   ├── components/
│   │   │   ├── ChristmasBackground/
│   │   │   ├── SnowEngine/
│   │   │   ├── SnowAccumulation/
│   │   │   ├── SnowballPhysics/
│   │   │   ├── WelcomeForm/
│   │   │   ├── GiftCarousel3D/   # Real Three.js PBR 3D carousel & unwrapping
│   │   │   ├── GreetingCard/
│   │   │   └── AdminDashboard/
│   │   ├── services/api.ts
│   │   ├── styles/index.css
│   │   ├── utils/
│   │   │   ├── festivalDate.ts
│   │   │   ├── greetingCardPng.ts
│   │   │   └── device.ts
│   │   └── App.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── vercel.json                   # Single-project Vercel build & routing config
├── requirements.txt              # Root Python dependencies for Vercel Functions
├── package.json
├── pytest.ini
├── .env.example
└── .gitignore
```

## Local Development on Windows (PowerShell)

### 1. Prerequisites
- Node.js 20+ and npm
- Python 3.10+ and pip

### 2. Install Dependencies
```powershell
cd christmas-unwrapped
pip install -r requirements.txt
npm --prefix frontend install
```

### 3. Configure Environment Variables (Private Local `.env`)
Copy `.env.example` to `.env` (never commit `.env`):
```powershell
Copy-Item .env.example .env
```

Generate a random `SESSION_SECRET`:
```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Generate an **Argon2id** hash for `ADMIN_PASSWORD_HASH`:
```powershell
python -m backend.app.security.hash_password
```

Fill in `.env` privately with:
- `SESSION_SECRET`
- `ADMIN_ENTRY_TRIGGER` (your private numeric value — never share or commit it)
- `ADMIN_PASSWORD_HASH` (output from `hash_password`)
- Leave `BLOB_READ_WRITE_TOKEN` blank locally to use `.local_data/blob/` automatically (`ALLOW_LOCAL_FILE_STORE=true`), or set your private Vercel Blob token to test against Vercel Blob.
- Keep `COOKIE_SECURE=false` for `http://localhost:5173`.

### 4. Run Backend + Frontend
Terminal 1 (FastAPI backend on port 8000):
```powershell
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal 2 (Vite dev server on port 5173 with `/api` proxy):
```powershell
npm --prefix frontend run dev
```

Open `http://localhost:5173`.

### 5. Testing Festival Date Greetings (Development Only)
In `npm run dev` only (never exposed in production builds), append `?__devDate=2026-12-25` (or `2026-12-24`, `2026-12-28`, `2026-12-31`, `2027-01-01`, `2026-12-20`) to preview each dynamic greeting.

## Running Automated Tests & Production Build

```powershell
pytest -c pytest.ini backend/tests -v
npm --prefix frontend run build
```

## Deploying to Vercel Hobby Plan (₹0)

1. Push this single repository (`christmas-unwrapped/`) to GitHub — **verify `.env` and `.local_data/` are not committed**.
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your repository (keep on the **Hobby** plan; do not enable paid upgrades).
3. Leave the root directory at the folder containing `vercel.json`, `api/`, `backend/`, `frontend/`, and `requirements.txt`.
4. **Create a Private Vercel Blob Store:**
   - Open your Vercel project → **Storage** → **Create Database / Store** → **Blob**.
   - Select **Private** access (mandatory so visitor JSON objects are never publicly accessible).
   - Connect the store to your project — Vercel automatically injects `BLOB_READ_WRITE_TOKEN` (and `BLOB_STORE_ID` when applicable).
5. **Configure Project Environment Variables** (Settings → Environment Variables → Production):
   - `APP_ENV=production`
   - `COOKIE_SECURE=true`
   - `ALLOW_LOCAL_FILE_STORE=false`
   - `SESSION_SECRET=<random 48+ char secret>`
   - `ADMIN_ENTRY_TRIGGER=<your private numeric trigger>`
   - `ADMIN_PASSWORD_HASH=<Argon2id hash>`
   - `ADMIN_TOTP_SECRET=<optional Base32 secret for 6-digit OTP>`
   - `VISITOR_RETENTION_DAYS=30`
   - `BLOB_STORE_ID=<copy from your private Blob store settings if not auto-injected>`
6. Deploy. Vercel builds `frontend/dist` with Vite, compiles `api/index.py` with Python, routes `/api/*` to FastAPI, and serves SPA routes cleanly on refresh.

> **Important:** Private Blob writes and reads run strictly inside the FastAPI serverless function. Never expose `BLOB_READ_WRITE_TOKEN` with a `VITE_` prefix or to the browser.

## Free-Tier Quota Optimisation

- Anonymous visitor session identity is signed inside an `HttpOnly` HMAC-SHA256 cookie — zero extra Blob reads per session check.
- Each visitor's personal record & gift history lives at `visitors/{visitor_id}.json`.
- A private summary index (`index/visitors_summary.json`) serves dashboard refreshes in a **single** Blob read (with a one-click **Rebuild Index** button in the dashboard if ever needed).
- The admin dashboard defaults to **manual Refresh** (auto-refresh every 30s is an opt-in toggle defaulting to OFF) so background tabs never burn Hobby-tier read quotas.
- Future Phase 2 songs, GIFs, and images will be loaded lazily only when their specific gift opens — never preloaded upfront.

## Phase 2 Readiness

Drop future assets into:
- `frontend/public/assets/gifts/gift_01/` … `gift_10/`
- `frontend/public/assets/audio/background/`

Then update the corresponding empty entry in `frontend/src/config/gifts.ts` (`isConfigured: true`). Missing assets never produce 404 errors or break the Phase 1 experience.

## License

MIT License — see [LICENSE](./LICENSE).
