# CS-Tech IT Solutions website

Public website and admin panel, following the setup in `ARCHITECTURE.md`.

| Part | Folder | Runs on |
|---|---|---|
| Website and admin panel (`/admin`) | `frontend/` | Vercel |
| API (FastAPI) | `backend/` | Render |
| Database, staff logins, images | `backend/sql/` | Supabase |

`index.html` in the repo root is the old static site. The version that was live, with its images and `CNAME`,
is on the `ctech_code3` branch. Keep both until the new site is live.

## Run it on your computer

No accounts needed. Data is kept in `backend/.local/`.

```
cd backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements-dev.txt
cp .env.example .env
.venv/Scripts/python -m uvicorn main:app --port 8000
```

In a second terminal:

```
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Website: http://localhost:5173. Admin: http://localhost:5173/admin (login is in `backend/.env`).

Tests: `cd backend && .venv/Scripts/python -m pytest`

## How changes reach the website

1. Saving in the admin panel writes to the database through the API.
2. Pages are prerendered for speed and search engines. On load they fetch `/content` and swap in anything newer.
3. If `VERCEL_DEPLOY_HOOK_URL` is set, the API asks Vercel to rebuild about a minute after the last edit, so
   the prerendered HTML catches up too. Without it, visitors can briefly see old prices while the page loads.

To add a new kind of content: a model in `backend/models.py`, a table in `backend/sql/`, a form in
`frontend/src/admin/schemas.js`, and a section on the page that shows it.

## Go live

1. **Supabase:** create a project and turn off public sign-ups. Run `backend/sql/001_schema.sql`. Create your
   login under Authentication, then run `002_first_admin.sql` with that email.
2. **Starting content:** put `SUPABASE_URL` and `SUPABASE_KEY` (secret key) in `backend/.env`, remove
   `APP_MODE=local`, and run `python seed.py` once.
3. **Render:** root directory `backend`, build `pip install -r requirements.txt`, start
   `uvicorn main:app --host 0.0.0.0 --port $PORT`. Set `SUPABASE_URL`, `SUPABASE_KEY`, and `ALLOWED_ORIGINS`
   (the website's addresses, with and without `www`). `/health` should show `"secret"` and `"ok"`.
4. **Vercel:** root directory `frontend`. Set the variables from `frontend/.env.example`. Create a deploy hook
   and add it to Render as `VERCEL_DEPLOY_HOOK_URL`.
5. Point the domain at Vercel.

Access: **editors** change content, prices and enquiries. **Admins** can also manage logins and delete enquiries.
A Supabase login with no role gets no access.
