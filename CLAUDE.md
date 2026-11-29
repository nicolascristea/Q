# Q repo rules

- Touch only the `catch` schema and the `catches` bucket in Supabase project `kapgnbypoxkmzjwmwtzn`. `public.design_library` and the `DesignReferences` bucket are written only by Send to Design Library, which is a manual button. Never touch any other `public.*` table.
- Ask Nick before any Supabase schema change, deploy, or paid API call. Nothing is public without sign-in.
- `catch` is not exposed to PostgREST. All reads and writes go through the `q-api` Edge Function, which talks to Postgres directly. RLS is on with no policies, on purpose.
- UI uses the Selflux design system (claude.ai artifact "Selflux"). Use the tokens in `web/src/styles/index.css`, not raw hex. Each tab sets its own ground and label colour, and pairs must pass 4.5:1 for text.
- Keep `web/src/lib/tabs.ts` in sync with `supabase/functions/q-api/tabs.ts`.
