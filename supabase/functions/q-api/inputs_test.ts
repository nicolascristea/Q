import { assertEquals } from 'jsr:@std/assert@1';
import { firstLink, senderEmail, senderLooksForged, uploadsFromEmail } from './inputs.ts';

Deno.test('firstLink pulls the link out of shared text', () => {
  assertEquals(firstLink(null, 'Look at this https://www.instagram.com/p/abc/?igsh=1, wow'), 'https://www.instagram.com/p/abc/?igsh=1');
  assertEquals(firstLink('no link here'), null);
});

Deno.test('email with an image attachment becomes one upload with the subject as note', () => {
  const ups = uploadsFromEmail({
    Subject: 'Fwd: ramen place', TextBody: 'hi',
    Attachments: [{ Name: 'a.png', ContentType: 'image/png', Content: btoa('PNGDATA') }, { Name: 'x.pdf', ContentType: 'application/pdf', Content: 'eA==' }],
  });
  assertEquals(ups.length, 1);
  assertEquals(ups[0].type, 'image/png');
  assertEquals(new TextDecoder().decode(ups[0].bytes), 'PNGDATA');
  assertEquals(ups[0].note, 'ramen place');
});

Deno.test('email with only a link becomes a link-only upload; empty email adds nothing', () => {
  assertEquals(uploadsFromEmail({ Subject: 'film', TextBody: 'watch https://letterboxd.com/film/x/' }), [{ url: 'https://letterboxd.com/film/x/', note: 'film' }]);
  assertEquals(uploadsFromEmail({ Subject: 'hello', TextBody: 'nothing' }), []);
});

Deno.test('sender and SPF checks', () => {
  assertEquals(senderEmail({ FromFull: { Email: ' Dea@Example.com ' } }), 'dea@example.com');
  assertEquals(senderLooksForged({ Headers: [{ Name: 'Received-SPF', Value: 'Fail (sender not allowed)' }] }), true);
  assertEquals(senderLooksForged({ Headers: [{ Name: 'Received-SPF', Value: 'Pass' }] }), false);
});
