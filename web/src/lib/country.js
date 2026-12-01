// The country a far-away thing is in, worked out from its address (or, for a deal with no address, its title).
// Addresses are free text from the daily run: "Ine, Yosa District, Kyoto Prefecture, Japan", "Supai, Arizona, USA",
// "Lamb's Conduit Street, London", "Jamaica's South Coast". So: look for a country name or alias, rightmost first.
const ALIASES = {
    usa: 'USA', 'u.s.a.': 'USA', us: 'USA', 'united states': 'USA', 'united states of america': 'USA',
    uk: 'UK', 'united kingdom': 'UK', england: 'UK', scotland: 'UK', wales: 'UK', 'northern ireland': 'UK', london: 'UK',
    méxico: 'Mexico', 'mexico city': 'Mexico', cdmx: 'Mexico',
    curacao: 'Curaçao',
};
const COUNTRIES = [
    'Argentina', 'Australia', 'Austria', 'Belgium', 'Belize', 'Bolivia', 'Brazil', 'Cambodia', 'Canada', 'Chile', 'China', 'Colombia',
    'Costa Rica', 'Croatia', 'Cuba', 'Curaçao', 'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt', 'Fiji', 'Finland',
    'France', 'French Polynesia', 'Germany', 'Greece', 'Guatemala', 'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia',
    'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kenya', 'Laos', 'Malaysia', 'Maldives', 'Malta', 'Mexico', 'Monaco',
    'Mongolia', 'Montenegro', 'Morocco', 'Namibia', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Norway', 'Panama', 'Peru',
    'Philippines', 'Poland', 'Portugal', 'Puerto Rico', 'Romania', 'Scotland', 'Singapore', 'Slovenia', 'South Africa', 'South Korea',
    'Spain', 'Sri Lanka', 'Sweden', 'Switzerland', 'Taiwan', 'Tanzania', 'Thailand', 'Turkey', 'UK', 'Uruguay', 'USA', 'Vietnam',
];
const US_STATES = new Set([
    'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut', 'delaware', 'florida', 'georgia', 'hawaii',
    'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan',
    'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska', 'nevada', 'new hampshire', 'new jersey', 'new mexico', 'new york',
    'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode island', 'south carolina', 'south dakota',
    'tennessee', 'texas', 'utah', 'vermont', 'virginia', 'washington', 'west virginia', 'wisconsin', 'wyoming',
    'al', 'ak', 'az', 'ar', 'ca', 'co', 'ct', 'de', 'fl', 'ga', 'hi', 'id', 'il', 'in', 'ia', 'ks', 'ky', 'la', 'me', 'md', 'ma', 'mi',
    'mn', 'ms', 'mo', 'mt', 'ne', 'nv', 'nh', 'nj', 'nm', 'ny', 'nc', 'nd', 'oh', 'ok', 'or', 'pa', 'ri', 'sc', 'sd', 'tn', 'tx', 'ut',
    'vt', 'va', 'wa', 'wv', 'wi', 'wy',
]);
const byName = new Map(COUNTRIES.map((c) => [c.toLowerCase(), c]));
// One comma-separated part of an address: "Kyoto Prefecture" → null, "Japan" → Japan, "MA 02139" → USA, "Jamaica's South Coast" → Jamaica.
function fromPart(part) {
    const p = part.trim().toLowerCase().replace(/\s+\d[\d\s-]*$/, ''); // drop a trailing postcode
    if (!p)
        return null;
    if (ALIASES[p])
        return ALIASES[p];
    if (byName.has(p))
        return byName.get(p);
    if (US_STATES.has(p))
        return 'USA';
    for (const [name, c] of byName)
        if (new RegExp(`\\b${name}\\b`).test(p))
            return c;
    for (const [alias, c] of Object.entries(ALIASES))
        if (alias.length > 3 && new RegExp(`\\b${alias}\\b`).test(p))
            return c;
    return null;
}
export function countryOf(item) {
    const parts = (item.address ?? '').split(',');
    for (let i = parts.length - 1; i >= 0; i--) {
        const c = fromPart(parts[i]);
        if (c)
            return c;
    }
    // A deal with no address can still name where it goes: "Going – Japan Roundtrip Flight Deal".
    return item.address ? null : fromPart(item.title);
}
