# Christmas Unwrapped 🎄

[Open the live website](https://christmas-unwrapped-gamma.vercel.app/) · [Listen to Winter Lights](https://christmas-unwrapped-gamma.vercel.app/assets/audio/background/christmas-theme.mp3) · [Run locally](#run-locally)

*Live link :- https://christmas-unwrapped-gamma.vercel.app/ *
*Some gifts are meant to be discovered.*

Christmas Unwrapped is an interactive Christmas card for phones and desktops. Spin the wheel to discover one of ten animated gifts, open a personalised letter and watch the surprise video that goes with your gift.

## Try it

1. Watch the mouse intro or choose **Skip Intro**. Santa flies past the Christmas tree as its star lights up. The intro plays once per browser tab session.
2. Enter your name and choose **Unwrap the Magic**. Age (1–100), email and city are optional. You can also drag through the snow to roll, throw and stack snowballs.
3. Spin the wheel and watch Santa deliver your gift. Open the envelope to release the butterflies and reveal your letter.
4. Select **Watch Your Gift Meme** or **Unlock Your Golden Surprise**. Replay the gift, download the greeting or use **Send to a Friend** to personalise an invitation. The default sender is Nithin.

Refreshing keeps the gift assigned to your current session. **Enter Again** starts a new session, even with the same name. A new draw can repeat a previous gift.

## The ten gifts

| Number | Gift | Reveal |
| --- | --- | --- |
| 01 | A Warm Christmas Hug | Teddy bear |
| 02 | A Bouquet of Happiness | Flowers |
| 03 | Luxury Chocolate Hamper | Chocolate box |
| 04 | Magical Christmas Snow Globe | Snow globe |
| 05 | Christmas Celebration Cake | Celebration cake |
| 06 | A Light of Hope | Candle |
| 07 | The Golden Wishing Star | Wishing star |
| 08 | A Christmas Blessing | Christmas blessing |
| 09 | A Cup of Comfort | Hot chocolate |
| 10 | The Golden Christmas Treasure | Treasure chest and downloadable golden ticket |

The [gift configuration](frontend/src/config/gifts.ts) maps each gift to its own video. The opening clip is `frontend/public/videos/intro/101.mp4`. The ten meme clips run from `gift-01.mp4` to `gift-10.mp4` in [the gifts folder](frontend/public/videos/gifts).

## Background music

**Winter Lights** is a 40-second original instrumental bundled at `frontend/public/assets/audio/background/christmas-theme.mp3`. The [music controller](frontend/src/hooks/useBackgroundMusic.ts) uses one audio player across screens. It needs no external music URL or API key.

- The intro plays with its own audio. Music starts after the intro ends or is skipped, then loops during the visit.
- If the browser blocks autoplay, tap, click or press a key. The player retries on interaction.
- The music fades out before a meme starts or replays. It resumes from the same position when the video ends or closes. It also pauses in the private dashboard.

If the site stays silent, open the [deployed MP3](https://christmas-unwrapped-gamma.vercel.app/assets/audio/background/christmas-theme.mp3). Expect HTTP 200 or 206 with `audio/mpeg`. A 404 means the file is missing from that deployment. Check the exact filename, the allowlist in both ignore files and the build output under `frontend/dist/assets/audio/background/`.

## Architecture

| Layer | Implementation |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Three.js, GSAP and Canvas |
| API | FastAPI through [api/index.py](api/index.py), routed by [vercel.json](vercel.json) |
| Storage | Private Vercel Blob in production. Local JSON files in `.local_data/blob/` for development only |
| Hosting | One Vercel project for the frontend, media and API |

## Run locally

Install Git, Python and Node.js with npm. The following commands use Windows PowerShell.

```powershell
git clone https://github.com/Nithin10180/Christmas-Unwrapped.git
cd Christmas-Unwrapped
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
npm --prefix frontend ci
Copy-Item .env.example .env
```

For a new checkout, generate a session secret and save it as `SESSION_SECRET` in `.env`. Set a private `ADMIN_ENTRY_TRIGGER` before running the password helper.

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
python -m backend.app.security.hash_password --write-env
```

Keep `BLOB_READ_WRITE_TOKEN` empty locally. Set `ALLOW_LOCAL_FILE_STORE=true` and `COOKIE_SECURE=false` for localhost. Never commit your `.env`, passwords, tokens or visitor records.

Start the API in the activated environment.

```powershell
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal at the repository root, start the frontend.

```powershell
npm --prefix frontend run dev
```

Open [localhost:5173](http://localhost:5173). During development, use [the first gift preview](http://localhost:5173/?previewGift=01) and change the number through `10` to inspect each gift without registering a visitor.

## Verification

```powershell
python -m pytest -c pytest.ini backend/tests -v
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

Before a release, check both intro paths in fresh tabs, name-only entry, all ten gift previews, a full music loop and meme playback through end, replay and early close. Check phone and desktop layouts. A successful health check alone does not verify that registration can write to storage.

## Deploy on Vercel

Import the repository from `main` with the project root set to the repository root. The [Vercel configuration](vercel.json) builds the frontend into `frontend/dist` and routes API requests to Python. Connect a private Blob store. The project targets the Hobby plan and is subject to its usage limits.

Configure these values under **Settings → Environment Variables → Production**, then redeploy. Keep private values server-side.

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

The private dashboard requires a valid password hash. Use a separate password of at least 12 characters. Missing configuration can cause a 503 response. Check function logs without recording credentials or visitor details.

- **Legacy records:** Historical Phase 1–3 records containing `selectedGiftHistory` remain non-destructively migrated by preserving the first awarded gift.

## License

See [LICENSE](LICENSE) for the MIT license.
