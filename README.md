# Q

Q is a personal curator. Catch files screenshots and links into Supabase, and Q is where you and the people you share with browse, search, tag and act on them. Claude and other agents use the same Q API through MCP.

- Web app: `web/`, at q.selflux.com
- Q API: `supabase/functions/q-api/`, one Supabase Edge Function in project `kapgnbypoxkmzjwmwtzn`
- Data: the `catch` schema, which is not exposed to the public API. Only the Q API reads it.
