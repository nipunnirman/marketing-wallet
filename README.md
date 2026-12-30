# Marketing Wallet

A simple wallet for a marketing business, organised **project by project, month by month**.
Built with **Next.js (App Router)** and **MongoDB** (Mongoose). No login.

## How it is organised

```
Total  =  management cost of all projects
  └─ Project / month        e.g. Dharana / Dec 2026
       ├─ Payment             money received from the client
       ├─ Ad cost             boosting only
       ├─ Post creating cost  making posts and videos
       └─ Management cost     decided by us = our income → goes to Total
```

- **Total income** = management cost of every project
- **Client should pay** = management cost + ad cost + post creating cost
- **Client still owes** = client should pay − payments

Ad cost and post creating cost are spent for the client with no profit, so they never change the total.
Create one project per client per month.

## Clear data from the old version

This version keeps its data in a new collection (`month_projects`), so it starts empty.
To delete what the old version saved (`projects`), run:

```bash
npm run reset-old-data
```

It saves a copy in `backups/` and asks before deleting.

## Setup

1. Install Node.js 18.18 or newer.
2. Install packages:
   ```bash
   npm install
   ```
3. Create `.env.local` from the example and set your MongoDB connection string:
   ```bash
   cp .env.example .env.local
   ```
   - Local MongoDB: `mongodb://127.0.0.1:27017/marketing-wallet`
   - MongoDB Atlas: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/marketing-wallet`
4. Run it:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000

## Mobile app (PWA)

The app works on phones (tables turn into cards) and can be installed like an app.

- **Android / Chrome / Edge:** tap **Install app** in the top bar (or browser menu → *Install app*).
- **iPhone / iPad (Safari):** tap **Share → Add to Home Screen**.

Notes:
- Installing needs **HTTPS** (or `localhost`). To use it on your phone, deploy it (for example to Vercel with a MongoDB Atlas database) or open it through an HTTPS tunnel.
- The service worker only runs in production. To test the PWA locally: `npm run build && npm start`.
- Offline: pages and data you've already opened can still be viewed. Adding, editing or deleting needs internet.
- After changing `public/sw.js`, bump `VERSION` in it so phones get the new version.

## Project structure

```
app/
  page.js                      # Total + projects by month
  projects/[id]/page.js        # One project / month: Payment, Ad cost, Post creating cost, Management cost
  api/projects/...             # REST API (Next.js route handlers)
components/                    # EntryTable, ManagementPanel, ProjectForm, StatCard, PwaRegister
app/manifest.js                # PWA manifest
public/sw.js                   # service worker (offline cache)
public/icons/                  # app icons
lib/                           # MongoDB connection, field config, summary maths, formatting
models/Project.js              # Mongoose model (payments, ad costs, post costs stored inside the project)
```

## API

| Method | URL | Does |
| --- | --- | --- |
| GET / POST | `/api/projects` | list / create projects |
| GET / PATCH / DELETE | `/api/projects/:id` | read / update / delete a project |
| POST | `/api/projects/:id/:section` | add an entry (`payments`, `adCosts`, `postCosts`) |
| PATCH / DELETE | `/api/projects/:id/:section/:entryId` | update / delete an entry |

> There is no login. If you deploy it so your phone can reach it, anyone with the link can see and change your data — keep the URL private, or add a simple password later.
