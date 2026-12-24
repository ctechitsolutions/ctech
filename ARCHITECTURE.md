# Architecture reference: Vision Electronics (TV Repair)

A small-business booking platform with four parts:

1. **Public website** where customers book repairs and track them.
2. **Admin panel** on the web, for staff.
3. **Android admin app** that gets a push notification for every new booking.
4. **API backend** in front of a hosted Postgres database.

This document explains how the parts fit together, so the same setup can be reused for other service businesses: repair shops, clinics, salons, home services. The sections:

- §1 Overview: what runs where and how much it costs
- §2–4 How the system works: request flows, the repo layout and each part in detail
- §5–6 Data model and API reference
- §7 Config and secrets: what can be public and what must stay secret
- §8 Deployment and release
- §9 Reuse checklist for a new project
- §10 Pitfalls we hit, with their fixes
- §11 Known limitations and next steps

---

## 1. Overview

```mermaid
flowchart LR
    subgraph Clients
        C[Customer<br/>browser]
        A[Staff<br/>browser]
        P[Staff Android<br/>app]
    end

    subgraph Vercel
        W[React site<br/>prerendered static HTML]
    end

    subgraph Render
        API[FastAPI backend]
    end

    subgraph Supabase
        AUTH[Supabase Auth]
        DB[(Postgres<br/>RLS on)]
    end

    subgraph Expo / Google
        EXPO[Expo Push API]
        FCM[Firebase Cloud<br/>Messaging]
    end

    C -- loads pages --> W
    A -- loads pages --> W
    C -- POST /booking<br/>GET /booking/:id --> API
    A -- login --> AUTH
    P -- login --> AUTH
    A -- Bearer JWT --> API
    P -- Bearer JWT<br/>register push token --> API
    API -- verify JWT --> AUTH
    API -- secret key<br/>bypasses RLS --> DB
    API -- send notification --> EXPO
    EXPO --> FCM --> P
```

| Part | Tech | Host | Folder |
|---|---|---|---|
| Website and web admin | React 19, Vite 8, Tailwind CSS 4, React Router 7, Framer Motion | Vercel | `frontend/` |
| API | Python FastAPI, supabase-py, httpx | Render (free web service) | `backend/` |
| Database and login | Supabase (Postgres + Auth) | Supabase cloud | `backend/sql/` (migrations) |
| Android admin app | Expo SDK 58 (React Native 0.88), plain JS | Built on EAS, installed as an APK | `mobile/` |
| Push notifications | Expo Push service → Firebase Cloud Messaging (FCM) V1 | Expo + Google | `backend/push.py`, `mobile/src/lib/push.js` |

**Cost:** everything runs on free tiers. The trade-off is that the free Render service sleeps when idle, so the first request after a quiet period takes 30–60 seconds (see §10).

### Key design decisions

1. **Browsers never talk to the database directly.** Every data request goes through the FastAPI backend, which holds the Supabase secret key. Row Level Security is turned on with no policies, so the public Supabase key can't read or write booking data even though it's visible in the site's code.
2. **Supabase Auth is the only login system.** The web admin and the Android app sign in with the Supabase JS client and send the resulting access token (a JWT) to the API, which checks it with `supabase.auth.get_user(token)`. Any signed-in user counts as an admin; there are no roles (see §11).
3. **The website is static.** Every public page is prerendered to HTML at build time for SEO, then React hydrates it in the browser. Private pages (admin, booking confirmation) get an empty app shell instead.
4. **The mobile app is a separate client of the same API.** It doesn't wrap the website in a WebView. It's a small native app built around one job: get notified, open the booking, update its status.
5. **Notifications never block a booking.** Pushes are sent from a FastAPI `BackgroundTasks` job after the response has been returned.

---

## 2. Request flows

### 2.1 Customer books a repair
```mermaid
sequenceDiagram
    participant C as Customer (website)
    participant API as FastAPI
    participant DB as Supabase Postgres
    participant E as Expo Push
    participant P as Staff phones
    C->>API: POST /booking {name, phone, brand, problem, ...}
    API->>DB: insert customers row
    API->>DB: insert bookings row (status "Received")
    API-->>C: booking row (id → reference shown to customer)
    Note over API: response already sent
    API->>DB: select push_tokens
    API->>E: batch of ≤100 messages (title, body, data.bookingId, channelId)
    E->>P: notification via FCM
    E-->>API: tickets (DeviceNotRegistered → delete that token)
```

### 2.2 Staff changes a status
1. `PUT /booking/{id}/status` is sent with the staff member's Bearer JWT.
2. The backend reads the old status, updates the booking, and if the status actually changed, notifies **every other staff phone**. The staff member who made the change is skipped (`exclude_user_id`).

### 2.3 Phone registers for notifications
1. The app logs in with Supabase Auth.
2. It creates its Android notification channel, asks for permission, then gets an Expo push token: `getExpoPushTokenAsync({ projectId })`.
3. It calls `POST /admin/push-token {token, channel}`. The backend upserts the row into `push_tokens` with the user's ID and the phone's channel.
4. It saves the token on the phone, so logging out can call `POST /admin/push-token/unregister`.
5. Registration runs on every app launch, which keeps tokens and channels up to date.

### 2.4 Tapping a notification
Each notification carries `data.bookingId`. The app picks up the tap in two ways:
- **When the tap launches the app:** `getLastNotificationResponseAsync()`
- **When the app is already running:** `addNotificationResponseReceivedListener`

Either way, it reloads the bookings and opens that booking.

---

## 3. Repo layout

```
TV-Repair/
├── backend/                 FastAPI service (Render)
│   ├── main.py              routes, auth dependency, CORS, error middleware
│   ├── push.py              Expo push sender (batching, dead-token cleanup)
│   ├── requirements.txt
│   ├── .env.example         SUPABASE_URL, SUPABASE_KEY (secret), optional EXPO_ACCESS_TOKEN
│   └── sql/                 run by hand in the Supabase SQL editor, in this order:
│       ├── secure_tables.sql        RLS on customers/bookings, revoke anon access
│       ├── push_tokens.sql          push token table
│       └── push_tokens_channel.sql  per-phone Android channel column
├── frontend/                React site + web admin (Vercel)
│   ├── src/
│   │   ├── App.jsx          route table (shared by browser and prerenderer)
│   │   ├── entry-server.jsx SSR render() used at build time
│   │   ├── main.jsx         hydrate prerendered HTML / render fresh
│   │   ├── config/business.js   single source of business facts (name, phone, hours, feature flags)
│   │   ├── data/            catalog (brands, TV types, problems, pricing) + SEO page content
│   │   ├── lib/             api.js (public API), adminApi.js (authed API), routes.js (sitemap list), schema.js (JSON-LD)
│   │   ├── components/      layout (Navbar, MobileTabBar), booking wizard, sections, ui
│   │   └── pages/           public pages, admin pages, seo/* detail templates
│   ├── scripts/prerender.mjs   static HTML per route + 404.html + app-shell.html + sitemap.xml
│   └── vercel.json          clean URLs, admin rewrites to app-shell, security headers, caching
└── mobile/                  Expo Android admin app (EAS)
    ├── App.js               session gate + notification-tap routing
    ├── app.json             package id, EAS projectId, expo-notifications plugin (icon, sounds, default channel)
    ├── eas.json             preview = APK, production = AAB
    ├── google-services.json Firebase Android config (safe to commit)
    ├── assets/              icons (generated from the logo SVG), sounds/booking_alert.wav
    └── src/
        ├── config.js        public API URL + Supabase publishable key
        ├── lib/             supabase.js (AsyncStorage session), api.js, push.js
        ├── screens/         LoginScreen, BookingsScreen
        └── components/      BookingDetail (call / WhatsApp / map / status)
```

---

## 4. The parts in detail

### 4.1 Backend (FastAPI)
- **Auth:** the `verify_admin` dependency reads `Authorization: Bearer <jwt>` and calls `supabase.auth.get_user()`. It returns 401 if the token is missing or invalid.
- **Error middleware:** it's registered *before* the CORS middleware, so error responses still carry CORS headers. Without that, the browser shows a misleading "blocked by CORS" error instead of the real one. Postgres permission errors (`42501`) become a clear 503: "wrong SUPABASE_KEY".
- **`/health`:** reports which *type* of key is set (secret, service_role, or the wrong publishable key) without revealing it, and whether the database is reachable. Use it first when debugging a deploy.
- **CORS:** an explicit list of origins (localhost dev, the Vercel preview domain, the production domain). The mobile app doesn't need CORS.
- **Staff user management:** `/admin/users` uses the Supabase Auth admin API, which needs the secret key. A staff member can't delete their own account.
- **Push (`push.py`):**
  - It uses only `httpx`, with no Expo SDK dependency.
  - It sends batches of at most 100 messages.
  - Tickets come back in the same order as the messages; a `DeviceNotRegistered` ticket means that row is deleted.
  - It reads the table with `select("*")`, so it keeps working before an optional column migration has been run.

### 4.2 Website (React + Vite, prerendered)
- **Build:** `vite build` builds the client, then `vite build --ssr src/entry-server.jsx` builds the renderer, then `node scripts/prerender.mjs` writes the HTML files.
- `routes.js` lists every public URL. The same list drives both prerendering and `sitemap.xml`, so a new page can't be left out of the sitemap.
- `main.jsx` hydrates when the root element already has content (a prerendered page) and renders fresh otherwise (the dev server, or the 404 page).
- **SEO head:** the prerender writes title, meta, canonical and JSON-LD tags marked `data-ssr-head`. Once the app loads, React Helmet takes over, so client-side navigation stays correct.
- **Booking wizard (8 steps):**
  - Steps: brand, TV type, issue, model, service, schedule, details, review.
  - A draft is saved in `sessionStorage`, so a refresh doesn't lose progress.
  - Deep links like `/book?brand=&type=&issue=` pre-fill the first steps and skip past them.
  - The Back/Continue bar sticks above the mobile tab bar.
- **Feature flags** in `config/business.js` (`doorstepService`, `pickupDrop`, `freeVisit`) switch options and wording on and off without code changes.
- **Mobile layout:** an app-style bottom tab bar (`MobileTabBar`) below the `lg` breakpoint, with a raised round Book button in the middle.

### 4.3 Web admin
- Routes under `/admin/*` are rewritten by Vercel to `app-shell.html` and marked `noindex`.
- Login and password reset use the Supabase JS client with the **publishable** key.
- All data comes through `adminApi.js`, which attaches the session token. A 401 sends the user back to the login page.

### 4.4 Android app (Expo)
- **Navigation:** two screens (login and bookings) plus a booking-detail modal, gated by the Supabase session. With only two screens, a router isn't needed.
- **Session storage:** `@supabase/supabase-js` keeps the session in AsyncStorage. `AppState` starts and stops token refresh as the app opens and closes.
- **Notifications (`expo-notifications`):**
  - The Android channel `booking_alerts` has MAX importance and plays a custom sound.
  - A foreground handler shows banners even while the app is open.
  - When a notification arrives while the app is open, the bookings list refreshes.
- **Native config** lives only in `app.json`, via config plugins (Continuous Native Generation). Never commit `android/`.
- **Icons:** generated from the website's SVG logo with `sharp`. The notification icon (`android-icon-monochrome.png`) must be **white on transparent**.

---

## 5. Data model (Supabase Postgres)

| Table | Key columns | Notes |
|---|---|---|
| `customers` | `id`, `name`, `phone`, `email`, `address`, `city` | One row per booking submission (no customer deduplication) |
| `bookings` | `id`, `customer_id → customers`, `brand`, `model`, `problem`, `appointment_date`, `status`, `latitude`, `longitude`, `created_at` | `status` ∈ Received, Technician Assigned, Repair Started, Completed, Delivered, Cancelled |
| `push_tokens` | `token` (PK), `user_id → auth.users` (cascade delete), `channel_id` (default `'bookings'`), `created_at`, `updated_at` | One row per phone. Deleting a staff user removes their phones |
| `auth.users` | managed by Supabase | Staff accounts. Created from the admin panel, not public sign-up |

**Security model (same for every table):** RLS is enabled with **no policies**. `anon` and `authenticated` have all privileges revoked, and only `service_role` gets grants. Only the backend can touch the data.

---

## 6. API reference

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` , `/health` | none | Liveness; configuration check |
| POST | `/booking` | none | Create customer + booking, notify staff |
| GET | `/booking/{id}` | none | Track one booking by ID |
| GET | `/bookings/by-phone/{phone}` | none | Track bookings by phone number |
| GET | `/bookings` | staff | All bookings, with customer details |
| GET | `/customers` | staff | All customers |
| PUT | `/booking/{id}/status` | staff | Change status, notify other staff |
| DELETE | `/booking/{id}` | staff | Delete a booking |
| GET/POST | `/admin/users` | staff | List / create staff logins |
| PUT | `/admin/users/{id}/password` | staff | Set a staff password |
| DELETE | `/admin/users/{id}` | staff | Delete a staff login (not yourself) |
| POST | `/admin/push-token` | staff | Register a phone `{token, channel?}` → `{registered, channel}` |
| POST | `/admin/push-token/unregister` | staff | Remove a phone `{token}` |

---

## 7. Configuration and secrets

| Value | Where | Public? |
|---|---|---|
| `SUPABASE_URL` | backend env, frontend `VITE_SUPABASE_URL`, mobile `config.js` | Yes |
| Supabase **publishable** key (`sb_publishable_…`) | frontend `VITE_SUPABASE_KEY`, mobile `config.js` | Yes (protected by RLS) |
| Supabase **secret** key (`sb_secret_…` / service_role) | **backend env only** (Render dashboard, `backend/.env`) | **No** |
| `VITE_API_URL` | frontend env, mobile `config.js` | Yes |
| `EXPO_ACCESS_TOKEN` (optional) | backend env, only if Expo "enhanced push security" is on | **No** |
| `google-services.json` | `mobile/` (committed) | Yes |
| Firebase **service-account key** (`*firebase-adminsdk*.json`) | uploaded to Expo (Credentials → Android → FCM V1); local copy is git-ignored | **No** |
| Android keystore | generated and stored by EAS | **No** |
| `VITE_GA_MEASUREMENT_ID`, `VITE_GOOGLE_SITE_VERIFICATION` | frontend env | Yes |

**Rules:**
- Only `VITE_*` variables reach the browser.
- `.env` files are git-ignored; commit the `.env.example` templates.
- Never put the secret key in `frontend/` or `mobile/`.

---

## 8. Deployment and release

| Part | How it deploys |
|---|---|
| Website | Push to `main` → Vercel builds `frontend/` (`npm run build`). Takes a couple of minutes. |
| Backend | Push to `main` → Render redeploys `backend/` (`uvicorn main:app`). Check with `GET /health`. |
| Database | Run new files in `backend/sql/` by hand in the Supabase SQL Editor, **before** deploying code that needs them. Make each file safe to run twice (`if not exists`). |
| Android app | On expo.dev, start a build (GitHub-linked, base directory `mobile`) with profile **`preview`** to get an **APK**. Share the link; staff install it over the old app. |

**Android release checklist:**
1. Raise `version` in `mobile/app.json`.
2. Push to GitHub. Website builds use the GitHub code, not your local files.
3. Build with the `preview` profile. `production` gives an AAB, which only the Play Store accepts.
4. Install over the old app; the session survives.

**Backend changes that the app depends on** must stay backward compatible, because staff phones update late. Example: `channel` is optional on `/admin/push-token`, and old app versions keep the `bookings` channel.

---

## 9. Reuse checklist (new project from this template)

1. **Supabase:** create a project. Create the tables, then run an RLS lockdown like `secure_tables.sql`, then `push_tokens*.sql`. Turn off public sign-ups and create the first staff user in the dashboard.
2. **Backend:**
   - Copy `backend/` and set `SUPABASE_URL` and `SUPABASE_KEY` (the secret key).
   - Update the CORS origins list.
   - Deploy to Render and confirm `/health` shows `"supabase_key_type": "secret"` and `"database": "ok"`.
3. **Frontend:**
   - Edit `config/business.js` and the content in `data/`.
   - Set `VITE_API_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` (publishable).
   - Update `SITE` in `scripts/prerender.mjs`.
   - Deploy to Vercel.
4. **Expo:**
   - Run `npx create-expo-app@latest mobile --template blank`, then `npx expo install` the same packages (`expo-notifications expo-device expo-constants expo-splash-screen @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill react-native-safe-area-context`).
   - Set `android.package`, `owner`, `slug` and `extra.eas.projectId` in `app.json`. The slug must match the Expo project exactly.
5. **Firebase:**
   - Create a project and add an Android app with the **same package name**.
   - Commit `google-services.json`.
   - Generate a service-account key and upload it to Expo under Credentials → Android → **FCM V1**.
6. **Build** with the `preview` profile, install, log in and allow notifications.
7. **Verify:**
   - `push_tokens` has a row for the phone.
   - Send a test push from the backend environment. Expo should return `status: ok`, and the receipt should be `ok`.
   - Make a real booking.

---

## 10. Pitfalls we hit (and the fixes)

| Symptom | Cause | Fix |
|---|---|---|
| Push "sent" but nothing arrives; Expo ticket `InvalidCredentials` | Firebase service-account key not uploaded to Expo | Upload it under Credentials → Android → FCM V1. No rebuild needed |
| `push_tokens` empty after login | Phone registered *after* the test booking, or registration failed | The app shows a yellow banner with the reason; tap it to retry. Check the table before debugging further |
| Build produced an **AAB** | Website builds default to the `production` profile | Choose the `preview` profile (`android.buildType: "apk"`) |
| Website build used old code | The commit wasn't pushed; GitHub-linked builds use the remote | Push before building on expo.dev |
| Push doesn't work in development | Expo Go has no remote push since SDK 53 | Use a built APK or a development build |
| Custom sound never plays after an update | Android fixes a channel's sound when the channel is first created | Use a **new channel ID** for a new sound; the backend stores each phone's channel |
| Notifications silently dropped | Sending to a channel that doesn't exist on the phone (e.g. it was deleted) | Delete the old channel only after the server confirms it uses the new one |
| `expo-doctor`: `splash` not allowed | SDK 58 moved splash config into a plugin | Use the `expo-splash-screen` plugin in `app.json` |
| Book tab label pushed below the mobile bar | Custom CSS outside Tailwind's layers (`.book-btn { position: relative }`) beats utilities like `absolute` | Use `!absolute`, or put custom CSS in `@layer components` |
| Sticky bar not sticking | `overflow-hidden` on an ancestor creates a scroll container | Use `overflow-clip` instead |
| …then the page got wider than the phone | `overflow-clip`, unlike `overflow-hidden`, lets a grid/flex item grow to fit its content | Add `min-w-0` to the item; use `[overflow-wrap:anywhere]` + `min-w-0` for long emails or addresses |
| "Submit booking" cut off on small phones | Back + large button wider than a 360px card | Icon-only Back on phones; main button fills the rest of the row |
| First booking of the day is slow | The free Render service sleeps | Accept it, upgrade the plan, or ping `/health` on a schedule |
| `"now()"` stored as text | String values in an upsert aren't SQL | Send `datetime.now(timezone.utc).isoformat()` |
| Misleading CORS error in the browser | The server error response had no CORS headers | Register the error middleware before CORS |

---

## 11. Known limitations and next steps

- **No roles:** every Supabase user is a full admin. For a multi-tenant or larger team, add a `staff` table with roles, and check it in `verify_admin`.
- **Public tracking endpoints:** `/booking/{id}` and `/bookings/by-phone/{phone}` need no auth. Anyone who knows a phone number can see that customer's bookings. Consider rate limiting, an OTP, or a reference code plus phone check.
- **No rate limiting or captcha** on `POST /booking`.
- **Push receipts aren't checked** after sending. Only tickets are checked, so later delivery failures such as `InvalidCredentials` go unnoticed. A scheduled receipt check would catch them.
- **No automated tests** or CI; changes are checked by building, linting and taking screenshots.
- **The mobile app covers bookings only.** Staff management and booking deletion stay in the web admin.
- **Customers aren't deduplicated:** each booking creates a new `customers` row.
