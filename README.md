# Event Management & Registration Platform (MERN + Tailwind)

React (Vite) + Tailwind CSS frontend, Node/Express + MongoDB (Mongoose) backend.

> Deploying? See **DEPLOYMENT.md**.

## Run it

Requirements: Node 18+, a running MongoDB (local or Atlas).

```bash
# 1) Backend
cd server
npm install
# .env is pre-created from .env.example — edit MONGO_URI / JWT_SECRET if needed
npm run dev          # http://localhost:5000

# 2) Frontend (new terminal)
cd client
npm install
npm run dev          # http://localhost:5173
```

Register an organization at `/register`, create an event from the dashboard, then:
1. Fill **Basic Details**, build the **Landing Page**, design the **Registration Form**.
2. In **Tickets & Publishing** add ticket categories, set capacity + registration dates, and **Publish**.
3. Open the public link (`/event/<slug>`) and register. A confirmation email is sent; with no SMTP
   settings the server uses an Ethereal fake inbox and prints the preview URL in the server console (set `EMAIL_MODE=off` to disable).

## Structure

```
server/
  config/db.js
  middleware/        authMiddleware.js, uploadMiddleware.js
  models/            Organization, Event, TicketCategory, Registration
  controllers/       auth, event, ticket, public
  routes/            auth, event, ticket, public
  utils/             ownership.js, eventDefaults.js, sendEmail.js
  uploads/           local image storage (served at /uploads)
client/src/
  context/AuthContext.jsx
  services/          api.js, eventService.js
  pages/             Login, Register, Dashboard, EventWorkspace, PublicEventPage
  components/        DashboardLayout, landing/, public/, workspace/
```

## Key design points (interview cheat-sheet)

- **Multi-tenant isolation**: `utils/ownership.js → getOwnedEvent()` compares
  `event.organizationId.toString()` with `req.org._id.toString()`; every event, ticket,
  participant and CSV route goes through it (403 otherwise).
- **No overselling**: registration reserves a seat with one atomic `findOneAndUpdate` using
  `$expr: { $lt: ['$registeredCount', '$capacity'] }` + `$inc`, first on the Event (overall
  `maxCapacity`), then on the TicketCategory. If any later step fails, the seats are released.
- **Dynamic form validation** happens on the server against the event's own `formFields`.
- **Landing page** is data (`landingPageConfig`) rendered by one component used by both the
  Live Preview and the public page.
- Duplicate protection: unique index on `(eventId, participantEmail)`.

## API summary

| Method | Route | Auth |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | – |
| GET | /api/auth/me | yes |
| GET/POST | /api/events | yes |
| GET | /api/events/dashboard-stats | yes |
| GET/PUT | /api/events/:eventId | yes |
| GET/POST | /api/events/:eventId/tickets | yes |
| GET | /api/events/:eventId/participants?search=&ticketCategoryId=&date= | yes |
| GET | /api/events/:eventId/export-csv | yes |
| GET | /api/public/events/:slug | – |
| POST | /api/public/events/:slug/register | – |
