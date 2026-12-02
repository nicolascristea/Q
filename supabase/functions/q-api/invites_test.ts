import { assert, assertEquals } from 'jsr:@std/assert@1';
import { inviteEmail, inviteLink, newKey, normalizeKey, showKey } from './invites.ts';

Deno.test('keys are 8 unambiguous characters and survive typing', () => {
  for (let i = 0; i < 200; i++) {
    const k = newKey();
    assertEquals(k.length, 8);
    assert(!/[01OIL]/.test(k));
    assertEquals(normalizeKey(showKey(k).toLowerCase()), k);
    assertEquals(normalizeKey(` ${k.slice(0, 4)} ${k.slice(4)} `), k);
  }
  assertEquals(normalizeKey('QK7X-M2P'), null);
  assertEquals(normalizeKey('QK7X-M2P0'), null);
});

Deno.test('invite email escapes the note and carries the link and key', () => {
  const m = inviteEmail({ from: 'Nick', to: 'sam@example.com', name: 'Sam', note: '<b>hi</b> & bye', key: 'QK7XM2PQ',
    link: inviteLink('https://q.selflux.com', 'QK7XM2PQ'), expires: new Date('2026-12-31T12:00:00Z') });
  assertEquals(m.subject, 'Nick invited you to Q');
  assert(m.html.includes('&lt;b&gt;hi&lt;/b&gt; &amp; bye'));
  assert(m.html.includes('https://q.selflux.com/invite/?key=QK7X-M2PQ'));
  assert(m.text.includes('QK7X-M2PQ'));
});
