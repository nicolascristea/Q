#!/bin/bash
# lookup.sh: the only way the lookup step reaches the internet. Each subcommand calls one free source and
# prints its JSON. Claude never gets curl itself, so it can only ask these hosts, and the TMDB token stays here.
#
#   lookup.sh osm "<name, address>"                 OpenStreetMap: address, neighborhood, hours, cuisine, website, phone
#   lookup.sh book "<title>" "<author>"             Open Library: year, pages, ISBNs, work id
#   lookup.sh wikidata-film "<title>" [year]        Wikidata: IMDb id, runtime, Letterboxd id, seasons
#   lookup.sh tmdb-find <imdb_id>                   TMDB: TMDB id for an IMDb id
#   lookup.sh tmdb-search movie|tv "<title>" [year] TMDB: search by title
#   lookup.sh tmdb-details movie|tv <tmdb_id>       TMDB: runtime, seasons, IMDb id (external_ids)
#   lookup.sh tmdb-providers movie|tv <tmdb_id>     TMDB (JustWatch data): where to stream in the US
#   lookup.sh tvmaze <imdb_id>                      TVmaze: network, seasons, status
#   lookup.sh itunes song|album|musicArtist|software "<terms>"   Apple: album, year, Apple Music / App Store link
#   lookup.sh mixcloud-search "<terms>"            Mixcloud: shows and DJ sets (cloudcasts) matching the terms
#   lookup.sh mixcloud <mixcloud url>               Mixcloud: one show's name, uploader, length and date
#   lookup.sh soundcloud <soundcloud url>           SoundCloud oEmbed: a track or set's title and uploader (no search without an app key)
#   lookup.sh page <https url>                      the item's own page: its schema.org JSON-LD (Recipe, Product, Event)
set -euo pipefail
[ -f "$HOME/.catch/env" ] && { set -a; . "$HOME/.catch/env"; set +a; }

UA="Q-catch/1.0 (personal reading list; one request at a time)"
enc() { /usr/bin/perl -MURI::Escape -e 'print uri_escape($ARGV[0])' "$1" 2>/dev/null || /usr/bin/perl -e '$s=$ARGV[0]; $s =~ s/([^A-Za-z0-9\-._~])/sprintf("%%%02X", ord($1))/ge; print $s' "$1"; }
get() { curl -sS --max-time 20 -A "$UA" "$@"; }
tmdb() {
  [ -n "${TMDB_TOKEN:-}" ] || { echo '{"error":"TMDB_TOKEN missing in ~/.catch/env"}'; exit 0; }
  get -H "Authorization: Bearer $TMDB_TOKEN" -H "Accept: application/json" "https://api.themoviedb.org/3/$1"
}
year_ok() { [[ "${1:-}" =~ ^[0-9]{4}$ ]]; }
kind_ok() { [[ "${1:-}" == movie || "${1:-}" == tv ]] || { echo '{"error":"type must be movie or tv"}'; exit 0; }; }
id_ok() { [[ "${1:-}" =~ ^[0-9]+$ ]] || { echo '{"error":"bad id"}'; exit 0; }; }
imdb_ok() { [[ "${1:-}" =~ ^tt[0-9]{6,10}$ ]] || { echo '{"error":"bad imdb id"}'; exit 0; }; }

cmd="${1:-}"; shift || true
case "$cmd" in
  osm)
    sleep 1.1   # Nominatim allows one request a second
    get "https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=en&limit=3&extratags=1&addressdetails=1&q=$(enc "$1")" ;;
  book)
    get "https://openlibrary.org/search.json?limit=3&fields=key,title,author_name,first_publish_year,number_of_pages_median,isbn&title=$(enc "$1")&author=$(enc "${2:-}")" ;;
  wikidata-film)
    title="${1//\"/}"; yf=""
    if year_ok "${2:-}"; then yf="FILTER(!BOUND(?d) || ABS(YEAR(?d) - $2) <= 1)"; fi
    q="SELECT ?item ?imdb ?runtime ?letterboxd ?seasons ?d WHERE { ?item rdfs:label \"$title\"@en; wdt:P345 ?imdb. FILTER(STRSTARTS(?imdb, \"tt\")) OPTIONAL{?item wdt:P577 ?d} OPTIONAL{?item wdt:P2047 ?runtime} OPTIONAL{?item wdt:P6127 ?letterboxd} OPTIONAL{?item wdt:P2437 ?seasons} $yf } LIMIT 10"
    get -H "Accept: application/sparql-results+json" "https://query.wikidata.org/sparql?query=$(enc "$q")" ;;
  tmdb-find)
    imdb_ok "$1"; tmdb "find/$1?external_source=imdb_id" ;;
  tmdb-search)
    kind_ok "$1"; yp=""
    if year_ok "${3:-}"; then [ "$1" = movie ] && yp="&year=$3" || yp="&first_air_date_year=$3"; fi
    tmdb "search/$1?query=$(enc "$2")$yp" ;;
  tmdb-details)
    kind_ok "$1"; id_ok "$2"; tmdb "$1/$2?append_to_response=external_ids" ;;
  tmdb-providers)
    kind_ok "$1"; id_ok "$2"
    # Only the US entry: link (TMDB's watch page, powered by JustWatch), flatrate, free, ads, rent, buy.
    tmdb "$1/$2/watch/providers" | /usr/bin/perl -0777 -ne 'print $1 if /"US":(\{.*?\]\})(?=,"[A-Z]{2}":|\}\}$)/s; print "{}" unless /"US":/' ;;
  tvmaze)
    imdb_ok "$1"; get -L "https://api.tvmaze.com/lookup/shows?imdb=$1" ;;
  itunes)
    case "$1" in song|album|musicArtist|software|macSoftware) ;; *) echo '{"error":"bad entity"}'; exit 0;; esac
    get "https://itunes.apple.com/search?country=US&limit=3&entity=$1&term=$(enc "$2")" ;;
  mixcloud-search)
    get "https://api.mixcloud.com/search/?type=cloudcast&limit=5&q=$(enc "$1")" \
      | /usr/bin/perl -MJSON::PP -0777 -ne 'my $d = eval { decode_json($_) } or do { print $_; exit }; print encode_json([ map { { url => $_->{url}, name => $_->{name}, user => $_->{user}{name}, username => $_->{user}{username}, audio_length => $_->{audio_length}, created_time => $_->{created_time} } } @{ $d->{data} || [] } ])' ;;
  mixcloud)
    [[ "${1:-}" =~ ^https://(www\.|m\.)?mixcloud\.com/([^?#]+)$ ]] || { echo '{"error":"not a mixcloud.com link"}'; exit 0; }
    path="${BASH_REMATCH[2]%/}/"
    get "https://api.mixcloud.com/$path" \
      | /usr/bin/perl -MJSON::PP -0777 -ne 'my $d = eval { decode_json($_) } or do { print $_; exit }; print encode_json({ url => $d->{url}, name => $d->{name}, user => $d->{user}{name}, audio_length => $d->{audio_length}, created_time => $d->{created_time}, error => $d->{error} })' ;;
  soundcloud)
    [[ "${1:-}" =~ ^https://((www|m|on)\.)?soundcloud\.com/ ]] || { echo '{"error":"not a soundcloud.com link"}'; exit 0; }
    get -L "https://soundcloud.com/oembed?format=json&url=$(enc "$1")" ;;
  page)
    [[ "${1:-}" =~ ^https:// ]] || { echo '{"error":"https only"}'; exit 0; }
    # Prints only the page's JSON-LD blocks, one per line, never the rest of the page.
    get -L --max-filesize 5000000 -H "Accept: text/html" "$1" \
      | /usr/bin/perl -0777 -ne 'while (/<script[^>]*type=["\x27]application\/ld\+json["\x27][^>]*>(.*?)<\/script>/gsi) { my $j=$1; $j =~ s/\s+/ /g; print "$j\n"; }' ;;
  *)
    sed -n '2,18p' "$0"; exit 1 ;;
esac
