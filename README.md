# Q

Q is a personal curator. Catch files screenshots and links into Supabase, and Q is where you and the people you share with browse, search, tag and act on them. Claude and other agents use the same Q API through MCP.

- Web app: `web/`, at q.selflux.com
- Q API: `supabase/functions/q-api/`, one Supabase Edge Function in project `kapgnbypoxkmzjwmwtzn`
- Data: the `catch` schema, which is not exposed to the public API. Only the Q API reads it.

## Layout

| Path | What |
| --- | --- |
| `web/` | Vite + React 18 + Tailwind 4 app with the Selflux tokens (`web/src/styles/index.css`) |
| `supabase/functions/q-api/` | The Q API. `index.ts` holds the routes, and `tabs.ts` places entities into tabs and Travel trips (tests in `tabs_test.ts`) |
| `supabase/migrations/` | Migrations already applied to the `catch` schema |

## Q API

Requests use `Authorization: Bearer <Supabase session JWT>` from the web app, or `Bearer q_…` with a personal token for agents.

| Route | What |
| --- | --- |
| `GET /me` | Member, homes, groups |
| `GET /pile?tab=&status=&tag=` | Your pile plus your groups' shares. Each item carries `tab`, `travel` (road_trip or far_away) and a signed `image_url`. With `tab=travel` you also get `trips`, which groups stops within 50 miles of each other |
| `GET /search?q=` | Full text and fuzzy search over titles, creators, addresses, tags, captions and sighting text |
| `GET /items/:id` | One item with its sightings |
| `POST /items/:id/status` | `{status: to_do, done or dismissed}` |
| `POST /items/:id/tags` | `{tags: string[]}` |
| `POST /items/:id/save` | Save a group-shared item to your own pile |
| `POST /homes` | `{label, address}`. The address is geocoded with OpenStreetMap Nominatim |
| `POST /homes/:id/delete` | Remove a home |

Tabs: Places means within `local_miles` (100) of any home. Travel splits into road trips, up to `road_trip_miles` (450), and far away, which covers anything farther plus deals. Places to try or buy (classes, spas, tastings) sort by distance like any other place; there is no Experiences tab.

## Deploy (not done yet)

1. Edge Function secrets: `Q_OWNER_EMAIL` (Nick) and `Q_ALLOWED_ORIGINS=https://q.selflux.com,http://localhost:5173`.
2. `supabase functions deploy q-api --project-ref kapgnbypoxkmzjwmwtzn`
3. Supabase Auth: add `https://q.selflux.com` to the redirect URLs.
4. Vercel: a new project with root `web/`, build `npm run build`, output `dist`, and env `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Add the domain `q.selflux.com`.

## Develop

```
cd web && cp .env.example .env.local   # add the anon key
npm install && npm run dev
cd supabase/functions/q-api && deno test tabs_test.ts && deno check index.ts
```
