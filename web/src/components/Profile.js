import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { account } from '../lib/api';
import { Homes } from './Homes';
import { Services } from './Services';
import { SendToQ } from './SendToQ';
const label = 'text-sm tracking-[0.08em] uppercase text-[var(--label)]';
const field = 'h-10 rounded-sm bg-[var(--panel)] px-md shadow-inset-subtle outline-none placeholder:text-[var(--fg-2)]';
// Profile: everything about you and this account. Sharing with people lives on the Groups page.
export function Profile({ name, email, onSaved, onSignOut }) {
    const [first, setFirst] = useState(name.first);
    const [last, setLast] = useState(name.last);
    const [msg, setMsg] = useState('');
    useEffect(() => { setFirst(name.first); setLast(name.last); }, [name.first, name.last]);
    const changed = first.trim() !== name.first || last.trim() !== name.last;
    async function save(e) {
        e.preventDefault();
        if (!first.trim())
            return;
        setMsg('');
        try {
            await account.saveProfile({ first_name: first, last_name: last });
            setMsg('Saved.');
            onSaved();
        }
        catch (err) {
            setMsg(err.message);
        }
    }
    return (_jsxs(_Fragment, { children: [_jsxs("section", { className: "flex max-w-[450px] flex-col gap-lg", children: [_jsx("h2", { className: "text-[32px] font-light tracking-[-1px] tablet:text-[38px]", children: "Profile" }), _jsxs("form", { onSubmit: save, className: "flex flex-col gap-sm", children: [_jsx("p", { className: "text-[var(--fg-2)]", children: "Your first name is how people in your groups see what you share." }), _jsx("label", { htmlFor: "first-name", className: label, children: "First name" }), _jsx("input", { id: "first-name", required: true, value: first, onChange: (e) => setFirst(e.target.value), autoComplete: "given-name", className: field }), _jsx("label", { htmlFor: "last-name", className: label, children: "Last name" }), _jsx("input", { id: "last-name", value: last, onChange: (e) => setLast(e.target.value), autoComplete: "family-name", className: field }), changed && _jsx("button", { className: "h-10 rounded-sm bg-[var(--fg)] font-medium text-[var(--ground)]", children: "Save name" }), msg && _jsx("p", { role: "status", className: "text-sm", children: msg })] }), _jsxs("div", { className: "flex flex-col gap-xs", children: [_jsx("span", { className: label, children: "Signed in as" }), _jsx("span", { className: "break-all", children: email }), _jsx("button", { onClick: onSignOut, className: "self-start text-sm text-[var(--fg-2)] underline underline-offset-4", children: "Sign out" })] })] }), _jsx(Homes, {}), _jsx(SendToQ, {}), _jsx(Services, {})] }));
}
