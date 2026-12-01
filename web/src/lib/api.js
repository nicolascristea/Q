import { supabase } from './supabase';
const BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/q-api`;
async function call(path, init) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const res = await fetch(`${BASE}${path}`, {
        ...init,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token ?? ''}`, ...(init?.headers ?? {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok)
        throw new Error(body.error ?? `Q API ${res.status}`);
    return body;
}
export const api = {
    pile: (tab, status = 'to_do') => call(`/pile?tab=${tab}&status=${status}`),
    // Every tab at once: Account › Activity lists done and skipped things.
    activity: (status) => call(`/pile?status=${status}`),
    search: (q) => call(`/search?q=${encodeURIComponent(q)}`),
    item: (id) => call(`/items/${id}`),
    setStatus: (id, status) => call(`/items/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
    remove: (id) => call(`/items/${id}/delete`, { method: 'POST', body: '{}' }),
    setLocation: (id, lat, lng) => call(`/items/${id}/location`, { method: 'POST', body: JSON.stringify({ lat, lng }) }),
    setKind: (id, kind) => call(`/items/${id}/kind`, { method: 'POST', body: JSON.stringify({ kind }) }),
    setTags: (id, tags) => call(`/items/${id}/tags`, { method: 'POST', body: JSON.stringify({ tags }) }),
    save: (id) => call(`/items/${id}/save`, { method: 'POST' }),
    share: (id, group_id) => call(`/items/${id}/share`, { method: 'POST', body: JSON.stringify({ group_id }) }),
    unshare: (id, group_id) => call(`/items/${id}/unshare`, { method: 'POST', body: JSON.stringify({ group_id }) }),
};
const post = (path, body = {}) => call(path, { method: 'POST', body: JSON.stringify(body) });
export const groups = {
    list: () => call('/groups'),
    create: (name) => post('/groups', { name }),
    invite: (id, email) => post(`/groups/${id}/invite`, { email }),
    uninvite: (id, email) => post(`/groups/${id}/uninvite`, { email }),
    remove: (id, user_id) => post(`/groups/${id}/remove`, { user_id }),
    leave: (id) => post(`/groups/${id}/leave`),
};
export const account = {
    me: () => call('/me'),
    addHome: (label, address, at) => call('/homes', { method: 'POST', body: JSON.stringify({ label, address, ...(at ?? {}) }) }),
    removeHome: (id) => call(`/homes/${id}/delete`, { method: 'POST' }),
    setSharing: (group_id) => call('/me/sharing', { method: 'POST', body: JSON.stringify({ group_id }) }),
    setTabOrder: (order) => call('/me/tab-order', { method: 'POST', body: JSON.stringify({ order }) }),
    saveProfile: (p) => call('/me/profile', { method: 'POST', body: JSON.stringify(p) }),
};
export const API_BASE = BASE;
export const inputs = {
    // Sends a multipart form: file (repeatable), url, note. No content-type header, so the browser sets the boundary.
    add: async (form) => {
        const { data } = await supabase.auth.getSession();
        const res = await fetch(`${BASE}/captures`, { method: 'POST', body: form, headers: { authorization: `Bearer ${data.session?.access_token ?? ''}` } });
        const body = await res.json().catch(() => ({}));
        if (!res.ok)
            throw new Error(body.error ?? `Q API ${res.status}`);
        return body;
    },
    recent: () => call('/captures'),
    // How far along this person's backlog is. `left` is null for the owner, who has no limit.
    backlog: () => call('/captures/backlog'),
    tokens: () => call('/tokens'),
    newToken: (name) => call('/tokens', { method: 'POST', body: JSON.stringify({ name, scope: 'read_write' }) }),
    revokeToken: (id) => call(`/tokens/${id}/revoke`, { method: 'POST' }),
};
