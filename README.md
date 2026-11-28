# Marketing Wallet

A simple wallet for a marketing business, organised **project by project** (one project per client).
Built with **Next.js (App Router)** and **MongoDB** (Mongoose). No login.

## What you can track in each project

| Tab | Columns |
| --- | --- |
| **Posts** | Name, date, editor, editor payment, editor paid? (Yes/No), price charged to client, boosting cost |
| **Videos** | Same as posts |
| **Expenses** | Date, category (Internet, AI Tools, Software, Transport, Other), description, amount |
| **Client payments** | Date, for (Maintenance, Boosting, Post Editing, Video Editing, Other), amount, note |

Each project also has a monthly **maintaining fee** (the agreed amount), status and notes.

### How the numbers are worked out

- **Total received** = all client payments
- **To bill for work** = post prices + video prices + boosting cost (boosting is charged to the client at cost)
- **Client still owes** = to bill for work − client payments that are not "Maintenance"
- **Costs** = editor payments + boosting cost + expenses
- **Profit** = total received − costs
- **Unpaid to editors** = editor payments on posts/videos marked "No"

Click the Yes/No badge in a table to flip an editor's paid status.

The home page shows every project and the totals across all projects.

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
  page.js                      # Wallet overview (all projects)
  projects/[id]/page.js        # One project: summary + Posts / Videos / Expenses / Client payments
  api/projects/...             # REST API (Next.js route handlers)
components/                    # EntryTable, ProjectForm, StatCard, PwaRegister
app/manifest.js                # PWA manifest
public/sw.js                   # service worker (offline cache)
public/icons/                  # app icons
lib/                           # MongoDB connection, field config, summary maths, formatting
models/Project.js              # Mongoose model (posts, videos, expenses, payments stored inside the project)
```

## API

| Method | URL | Does |
| --- | --- | --- |
| GET / POST | `/api/projects` | list / create projects |
| GET / PATCH / DELETE | `/api/projects/:id` | read / update / delete a project |
| POST | `/api/projects/:id/:section` | add an entry (`posts`, `videos`, `expenses`, `payments`) |
| PATCH / DELETE | `/api/projects/:id/:section/:entryId` | update / delete an entry |

> There is no login. If you deploy it so your phone can reach it, anyone with the link can see and change your data — keep the URL private, or add a simple password later.
