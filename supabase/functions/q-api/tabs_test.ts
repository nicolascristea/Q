import { assertEquals } from 'jsr:@std/assert@1.0.8';
import { clusterTrips, placeEntity } from './tabs.ts';

const homes = [{ label: 'San Francisco', lat: 37.77, lng: -122.42 }, { label: 'Tahoe', lat: 39.17, lng: -120.14 }];
const place = (lat: number, lng: number, intent = 'visit') => ({ kind: 'place', intent, lat, lng });

Deno.test('Petaluma is local', () => assertEquals(placeEntity(place(38.23, -122.64), homes).tab, 'places'));
Deno.test('Truckee counts as local via the Tahoe home', () => assertEquals(placeEntity(place(39.33, -120.18), homes).tab, 'places'));
Deno.test('Big Sur is a road trip', () => assertEquals(placeEntity(place(36.27, -121.81), homes).travel, 'road_trip'));
Deno.test('LA is a road trip', () => assertEquals(placeEntity(place(34.05, -118.24), homes).travel, 'road_trip'));
Deno.test('Santa Fe is far away', () => assertEquals(placeEntity(place(35.69, -105.94), homes).travel, 'far_away'));
Deno.test('Wakayama is far away', () => assertEquals(placeEntity(place(33.8, 135.5), homes).travel, 'far_away'));
Deno.test('a nearby place to try is in Places', () => assertEquals(placeEntity(place(38.23, -122.64, 'try'), homes).tab, 'places'));
Deno.test('no homes: every place is local', () => assertEquals(placeEntity(place(33.8, 135.5), []).tab, 'places'));
Deno.test('deals are far away', () => assertEquals(placeEntity({ kind: 'deal', intent: 'buy', lat: null, lng: null }, homes).travel, 'far_away'));
Deno.test('design goes to Art & Design', () => assertEquals(placeEntity({ kind: 'design', intent: 'inspire', lat: null, lng: null }, homes).tab, 'design'));
Deno.test('every kind lands in its tab', () => {
  for (const [kind, tab] of [['event', 'events'], ['product', 'products'], ['article', 'articles'], ['website', 'apps'], ['app', 'apps'], ['tool', 'apps'],
    ['recipe', 'food'], ['tip', 'tips'], ['game', 'film'], ['video', 'film'], ['other', 'articles']]) {
    assertEquals(placeEntity({ kind, intent: 'try', lat: null, lng: null }, homes).tab, tab);
  }
});
Deno.test('Kumano stops cluster, Big Sur stays apart', () => {
  const trips = clusterTrips([
    { id: 'a', lat: 33.79, lng: 135.57 }, { id: 'b', lat: 33.80, lng: 135.50 }, { id: 'c', lat: 33.83, lng: 135.77 },
    { id: 'd', lat: 36.27, lng: -121.81 }, { id: 'e', lat: null, lng: null },
  ]);
  assertEquals(trips.map((t) => t.map((i) => i.id).sort().join('')).sort(), ['abc', 'd', 'e']);
});
Deno.test('style lands in the Style tab', () => assertEquals(placeEntity({ kind: 'style', intent: 'inspire', lat: null, lng: null }, homes).tab, 'style'));
Deno.test('a tutorial video is a tip', () => assertEquals(placeEntity({ kind: 'video', intent: 'learn', lat: null, lng: null, subtype: 'tutorial' }, homes).tab, 'tips'));
