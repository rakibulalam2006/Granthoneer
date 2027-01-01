# Granthoneer

granthoneer.netlify.app

The project is split into two independently runnable applications:

- `frontend/` contains the React + Vite client.
- `backend/` contains the Express API and MongoDB integration.

## Run locally

Start the backend in one terminal:

```powershell
cd backend
npm install
npm run dev
```

In another terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

The backend uses port `3000` by default; check `http://localhost:3000/api/health`.
Use `npm start` in production; `npm run dev` restarts the backend when files
change.
Set `MONGO_URI` in `backend/.env` to your MongoDB Atlas connection string.
Create a database user and allow your development IP in Atlas Network Access.
Keep the URI private and percent-encode special characters in credentials.

If port `3000` is already in use, start the backend with `PORT=3001` from its
terminal (`$env:PORT=3001; npm start`) and set
`VITE_API_BASE_URL=http://localhost:3001` in `frontend/.env`.

Email registration sends a one-time code before creating a reader or writer
account. Configure Gmail SMTP in `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-address@gmail.com
SMTP_PASS=your-16-character-google-app-password
MAIL_FROM=Granthoneer <your-address@gmail.com>
```

Enable 2-Step Verification on the Google account and create an App Password
for `SMTP_PASS`; do not use the account's normal password. `MAIL_FROM` is
optional and defaults to `SMTP_USER`. The code expires after 5 minutes, allows
5 verification attempts, and can be resent once per minute for the same email.
Passwords and verification codes are stored as server-side scrypt hashes.
Registration uses `POST /api/auth/register/request-otp`,
`POST /api/auth/register/resend-otp`, and
`POST /api/auth/register/verify-otp`.

Authentication uses signed HS256 JWT bearer tokens, with a hashed MongoDB
session record so logout and account deactivation can revoke tokens. Set
`JWT_SECRET` in `backend/.env` to a private random value of at least 32 bytes.
Generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

The backend refuses to start if `JWT_SECRET` is missing or too short.

Google sign-in requires a Web OAuth client ID from Google Cloud. Set
`GOOGLE_CLIENT_ID` in `backend/.env` and the same value as
`VITE_GOOGLE_CLIENT_ID` in `frontend/.env`; add the frontend origin to the
OAuth client's authorized JavaScript origins. The backend verifies each Google
credential before creating or signing in a reader account.

### Deploy the frontend to Netlify

The root `netlify.toml` configures Netlify to build `frontend/` and publish its
`dist/` folder. It also supplies the Render API URL and the public Google Web
OAuth client ID at build time. The `frontend/public/_redirects` file keeps
client-side routes such as `/login` working on direct visits and page refreshes.
After pushing changes, trigger a new Netlify deploy. In Google Cloud Console,
add `https://granthoneer.netlify.app` (and any custom frontend domain) as an
authorized JavaScript origin for the Web OAuth client.

Email login uses `POST /api/auth/login`. Email registration uses
those three OTP endpoints above.

The backend seeds library records into the MongoDB `books`, `writers`, and
`categories` collections when it starts. The frontend reads the library from
`GET /api/library`; the seed records are kept in `backend/seed/libraryData.js`
and are inserted only when their IDs/names are not already present.

Writer sessions use JWT bearer tokens backed by hashed session records in the
MongoDB `sessions` collection. Writers can upload PNG, JPEG, or WebP covers (up
to 5 MB) and manage their own books from the writer dashboard. Cover files are
served from `backend/uploads`; book metadata and chapter text are stored in the
`books` collection. Drafts are private to their author; a publish request stays
pending until an administrator approves it and then becomes available through
`GET /api/library`.

### Admin workspace

The admin workspace is available at `/admin`. It uses the same server-verified
MongoDB bearer sessions as the rest of the application; Firebase is not used.
Public registration accepts reader and writer roles only. To grant the first
admin, register a normal account, then use an authorized MongoDB shell to set
that account's role:

```javascript
db.getSiblingDB("granthoneer_db").users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin", status: "active" } }
)
```

Admin APIs are protected by both authentication and a database role check.
Writer publish requests enter a pending state and only become public after
approval. Reviews, reports, moderation activity, account deactivation and
platform settings are stored in MongoDB collections; deactivation retains
account and book history while revoking sessions. Reviews and book/user reports
can be submitted from the public book and writer pages by signed-in users.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
