# Linkd - LinkedIn Clone (MERN + Socket.IO + Cloudinary)

A full-stack professional networking platform: profiles, feed, connections, real-time messaging, notifications, global search and a jobs board with recruiter tools.

| | |
|---|---|
| Frontend | React 19, Vite 7, Tailwind CSS 4, React Router 7, Redux Toolkit, Axios, React Hot Toast, Lucide |
| Backend | Node.js, Express 5, MongoDB + Mongoose, JWT (HTTP-only cookie), bcrypt, Multer, Socket.IO, Zod |
| Media | Cloudinary (avatars, covers, post images) |
| Tests | Backend: Jest + Supertest (real MongoDB) · Frontend: Vitest + React Testing Library |

## Screenshots

| Sign in | Home feed | Profile |
|---|---|---|
| ![Login](docs/screenshots/01_login_desktop.png) | ![Feed](docs/screenshots/03_home_desktop.png) | ![Profile](docs/screenshots/02_profile_desktop.png) |

| My network | Messaging | Jobs |
|---|---|---|
| ![Network](docs/screenshots/04_network_desktop.png) | ![Messaging](docs/screenshots/06_messaging_desktop.png) | ![Jobs](docs/screenshots/08_jobs_desktop.png) |

| Search | Mobile feed | Mobile chat |
|---|---|---|
| ![Search](docs/screenshots/09_search_desktop.png) | ![Mobile](docs/screenshots/11_mobile_home.png) | ![Mobile chat](docs/screenshots/11_mobile_messaging.png) |

## Features

- **Auth** - register / login / logout, bcrypt hashing, JWT in an HTTP-only cookie (survives refresh), forgot + reset password (hashed single-use token, 30 min expiry), role `user` or `recruiter`.
- **Profiles** - headline, about, location, phone (private), skills, education, experience, social links, avatar + cover upload, view other users.
- **Feed** - text/image posts, edit/delete (owner only), likes, comments (author or post owner can delete), share, newest-first infinite scroll.
- **Network** - send / accept / reject / cancel / remove, pending + sent lists, people you may know (ranked by mutual connections), duplicate and self-request protection enforced by a unique DB index.
- **Messaging** - Socket.IO one-to-one chat, history, conversation list, timestamps, online/offline + last seen, typing indicator, sent/seen receipts, unread counters.
- **Notifications** - connection request/accepted, like, comment, message; real-time toast + badge; read/unread, mark all read, delete.
- **Search** - users, posts, jobs, companies with location / job-type filters and pagination.
- **Jobs** - browse, search, filter, details, apply (duplicates blocked), applied list; recruiters create / edit / close / delete listings, view applicants and set status.
- **UX** - responsive (mobile bottom nav, tablet, desktop), skeleton loaders, empty + error states, confirmation dialogs, toasts, accessible dialogs/labels.

## Folder structure

```
backend/
  src/
    config/        env, db, cloudinary
    models/        User Post Comment Connection Conversation Message Notification Company Job JobApplication
    controllers/   auth user post connection message notification job company search
    routes/        index.js (all routes, grouped)
    middleware/    auth, validate, sanitize, upload, rateLimit, error
    services/      storage (Cloudinary), notification, email
    socket/        Socket.IO server + presence
    validators/    Zod schemas
    utils/         AppError, asyncHandler, response helpers, token
    app.js server.js
  tests/           8 Jest suites     scripts/check-cloudinary.js     api.http
frontend/
  src/
    api/ components/ hooks/ pages/ socket/ store/ utils/ test/
```

## Setup

Requirements: Node 20.19+ (22 recommended), a MongoDB database (Atlas or local), a Cloudinary account.

### Backend
```bash
cd backend
npm install
cp .env.example .env     # then fill in values
npm run dev              # http://localhost:9080
```

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `CLIENT_URL` | Allowed frontend origin(s), comma separated (default `http://localhost:5173`) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Cloudinary credentials (**server only**, never in the frontend) |
| `SMTP_*` (optional) | Password-reset emails. If unset, the reset link is printed in the server log |
| `MONGO_URI_TEST` | Used only by `npm test`. **The test run wipes this database** - never point it at real data |

Verify Cloudinary on a machine with internet access: `npm run check:cloudinary` (uploads a 1px image, then deletes it).

### Frontend
```bash
cd frontend
npm install
npm run dev              # http://localhost:5173  (proxies /api and /socket.io to :9080)
```
`VITE_API_URL` / `VITE_SOCKET_URL` are only needed in production (see `.env.example`).

## API overview

All routes are under `/api`, return `{ success, message?, data }` (errors: `{ success:false, message, details? }`) and, except `/auth/*`, require the auth cookie.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` `POST /auth/login` `POST /auth/logout` `GET /auth/me` `POST /auth/forgot-password` `POST /auth/reset-password/:token` |
| Users | `GET /users/:idOrUsername` `GET /users/suggestions` `PUT /users/me` `POST\|DELETE /users/me/avatar` `POST\|DELETE /users/me/cover` `POST /users/me/skills` `DELETE /users/me/skills/:skill` `POST\|PUT\|DELETE /users/me/education[/:itemId]` `POST\|PUT\|DELETE /users/me/experience[/:itemId]` |
| Posts | `GET /posts?page&limit&author` `POST /posts` (multipart: `content`, `image`) `GET\|PUT\|DELETE /posts/:id` `POST /posts/:id/like` `POST /posts/:id/share` `GET\|POST /posts/:id/comments` `DELETE /posts/:id/comments/:commentId` |
| Connections | `GET /connections` `GET /connections/pending` `GET /connections/sent` `POST /connections/request/:userId` `PUT /connections/:id/accept` `PUT /connections/:id/reject` `DELETE /connections/:id/cancel` `DELETE /connections/user/:userId` |
| Messages | `GET /messages/conversations` `GET /messages/unread-count` `POST /messages` `GET /messages/:userId` `PATCH /messages/:userId/read` |
| Notifications | `GET /notifications` `GET /notifications/unread-count` `PATCH /notifications/read-all` `PATCH /notifications/:id/read` `DELETE /notifications/:id` |
| Jobs | `GET /jobs?q&location&type&company&page` `GET /jobs/:id` `POST /jobs` *(recruiter)* `PUT\|DELETE /jobs/:id` *(owner)* `POST /jobs/:id/apply` `GET /jobs/applications/mine` `GET /jobs/mine/posted` `GET /jobs/:id/applications` `PATCH /jobs/applications/:id/status` |
| Other | `GET /search?q&type=all\|users\|jobs\|posts\|companies&location&jobType&page` `GET /companies` `GET /companies/:id` `GET /health` |

Socket.IO (cookie-authenticated): server emits `message:new`, `message:sent`, `message:read`, `notification:new`, `presence`, `presence:list`, `typing`, `stop_typing`; client emits `typing` / `stop_typing` with `{ to }`.

## Security

bcrypt (cost 12) · JWT in `httpOnly` + `SameSite` cookie (`Secure` in production) · Helmet · CORS allow-list with credentials · rate limiting (stricter on auth) · Zod validation with unknown-field rejection on profile updates · NoSQL-operator / dotted-key stripping and HTML-tag stripping on all input · 100 KB JSON limit · upload allow-list (JPEG/PNG/WEBP/GIF) and 5 MB cap, kept in memory and streamed to Cloudinary · ownership checks on every mutation · generic login / forgot-password responses (no account enumeration) · password and reset tokens never serialised.

## Testing

```bash
cd backend  && npm test     # 40 tests / 8 suites, needs a local MongoDB (MONGO_URI_TEST)
cd frontend && npm test     # 25 tests / 4 files
cd frontend && npm run build
```

Backend tests run against a real MongoDB and real Socket.IO connections. Only the outbound Cloudinary network call is replaced in tests (`storage.upload/destroy`), so upload validation, replacement and cleanup logic are exercised without internet access.

## Deployment

1. **Database:** MongoDB Atlas; allow your server's IP.
2. **Backend** (Render / Railway / Fly / VPS): `npm install && npm start`; set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend`, Cloudinary and SMTP variables. Socket.IO needs a host that supports WebSockets.
3. **Frontend** (Netlify / Vercel / any static host): set `VITE_API_URL=https://your-api/api` and `VITE_SOCKET_URL=https://your-api`, run `npm run build`, serve `dist/` with an SPA fallback to `index.html`.
4. Cross-site cookies require HTTPS on both sides (the backend sets `SameSite=None; Secure` in production). Hosting front and back on one parent domain is the simplest setup.

## Changes from the original starter

- Backend restructured into `src/` (config / models / controllers / routes / middleware / services / validators / utils). Original `User` and `Post` fields were kept where sensible; `Profile` was merged into `User` to avoid duplicated data, and `username` was kept.
- Original crash bugs fixed (typo `console.console.log`, duplicate `connectionRequest` declaration, `typr` / `Date.no` in the post model, wrong comment `ref`, wrong exports, duplicate router mount). Unused packages (`crypto`, `pdfkit`, `pdf-creator-node`) removed.
- The Next.js frontend was only the default scaffold; it was replaced by a Vite + React app as requested.
- `POST /register` moved to `POST /api/auth/register`.
