# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Backend

The Express backend is in `server/` and uses the official MongoDB Node.js driver.

1. Add your MongoDB Atlas connection string to `server/.env` as `MONGO_URI=...`.
   In Atlas, create a database user and allow your development IP address in
   Network Access before connecting. Keep the URI private and never put it in
   frontend code.
2. From the `server` directory, run `npm install` once and then `npm start`.
3. Check `http://localhost:3000/api/health` for the API and database status.

The backend uses port `3000` (configured in `server.js`) and reads `MONGO_URI`
from `server/.env`.
Replace the URI's username and password placeholders with your Atlas database
user credentials. Percent-encode special characters in either credential.

Reader and writer registration and login use `POST /api/auth/register` and
`POST /api/auth/login`. Accounts are stored in the `users` collection with
server-side scrypt password hashes; plaintext passwords are never stored.

The backend seeds library records into the MongoDB `books`, `writers`, and
`categories` collections when it starts. The frontend reads the library from
`GET /api/library`; the seed records are kept in `server/seed/libraryData.js`
and are inserted only when their IDs/names are not already present.

Writer sessions use short-lived bearer tokens stored as hashes in the MongoDB
`sessions` collection. Writers can upload PNG, JPEG, or WebP covers (up to 5 MB)
and manage their own books from the writer dashboard. Cover files are served
from `server/uploads`; book metadata and chapter text are stored in the `books`
collection. Drafts are private to their author, and publishing makes a book
available through `GET /api/library`.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
