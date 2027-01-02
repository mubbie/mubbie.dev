# mubbie.dev

Personal website. Deployed to [mubbie.dev](https://mubbie.dev) via Cloudflare Workers.

## Development

```sh
npm install
npm run dev          # http://localhost:8787
```

For local dev, copy `.dev.vars.example` to `.dev.vars`. In production the posts
refresh token is a Worker secret: `npx wrangler secret put REFRESH_TOKEN`.

Deploy with `npm run deploy`. Content lives in `public/data/*.json` (currently, tools,
races, places, bucket list, favorites, reading and writing plan); edit those, no code changes needed. In the bucket list,
`"featured": 1` to `5` picks the items shown before "The rest of the list", in that order. In the race lists,
a race on foot in a cycling season needs `"sport": "run"` (and a ride in a running one `"ride"`), so the waterfront knows.

## Layout

```
public/                 the site. `npm run build` bundles it into dist/, which is what's served
  index.html            the page: header, hero, projects, races, connect, terminal drawer
  base.css              fonts, colors, reset and the header, shared by every page but the 404
  home.css              the homepage: hero, projects, races, connect, terminal drawer
  favorites.html/.css   /favorites, the cover shelves (data/favorites.json)
  plan.html/.css        /plan, the month-by-month reading and writing calendar (data/plan.json)
  connect.html/.css     /connect, ways to meet up, race, train and build together
  places.html/.css      /places, where friends say I should go, with a stamp for each (data/places.json)
  make.html/.css        /make, a site maker: twenty designs, filled in with your own answers
  lena.html/.css        /lena, three demos of what I build at Lena
  steal.html/.css       /steal, the guide to making your own site, with parts to copy
  steal.md              the same guide in plain text, for AI agents
  play/pointers/        /play/pointers/, small demos that go with my essay on pointers. Stands alone: its own styles, script and font
  pages.css             the 404 and guestbook admin pages
  _headers              security headers (Content-Security-Policy) and font/image caching
  fonts/                self-hosted latin subsets (SIL OFL, see fonts/OFL.txt)
  img/me.jpg            my photo at the top of the home page (me-960.jpg for sharp screens)
  img/races/            the run and ride photos on the race section and the poster
  js/main.js            entry: starts each part on its own, global keys
  js/sections.js        writing, lately, bucket list, tool dock (from data/*.json and /api/posts)
  js/photo-season.js    the season on my photo: Seattle's calendar, real snow and wind, brushing it off
  js/season-art.js      draws its petals and leaves
  js/visit.js           what this tab has seen, for the terminal's receipt (never sent)
  js/races.js           season picker, trail, full list (data/races*.json)
  js/favorites.js       the cover shelves, and On repeat: Spotify’s player next to a photo of me listening
  js/plan.js            the plan: month trail, full plan, links to a month (/plan#2027-02)
  js/connect.js         the run map, the pitch, the week and the photos on /connect
  js/places.js          the list, the stamps, the compass and the trips
  js/suitcase.js        the suitcase in Been there. The rest of it loads once you're near
  js/suitcase/          the suitcase
    case.js             the places: opening a sticker, dragging one, the keyboard
    stickers.js         draws them, one for everywhere with a visit. A new place needs nothing added
    room.js             where they all go, however many there are
    reveal.js           the two sides, and the turn from one to the other
    case3d.js, paper.js the case, the tag and the stickers that peel, in WebGL
    flat.js             all of that without WebGL
    sticker.js          peeling one off, dropping it, putting it back
    plane.js, airframe.js   the plane: where it flies, and drawing it
    push.js, tag.js     pushing the case so it rocks, and the tag that swings
  js/postcard.js        the postcard a visitor writes a place on
  js/make.js            starts the maker, which is in js/maker/
  js/maker/             the maker
    studio.js           the questions, the designs and taking it home
    build.js            answers and a design in, a page out
    take.js             one file, a folder, or words for an agent, and the way back in
    hub.js, github.js   "Save to my GitHub"
    live/               the small scripts a finished site carries
  js/lena.js            the demos: offline hand-in, load race, agent, search
  js/steal.js           the guide: three ways in, ticks kept in the browser, each part built from its printed code
  js/page-header.js     clock and theme button for /favorites, /plan and /lena
  js/poster.js          "Share year": a race poster drawn from freshly fetched data
  js/greeting.js        the rotating greeting (popcorn on "What’s poppin’")
  js/hangout.js         the Seattle Hangouters invite and its group chat
  js/chat.js            reactions on that chat, and what Always Late says back
  js/chat-moves.js      what each reaction does to its message (loaded when the emoji first open)
  js/sky.js             the pixel Seattle waterfront: real Seattle light, moon, weather and season
  js/waterfront.js      draws it
  js/climate.js         turns the weather report into what it shows: rain, cloud, wind, puddles, lying snow
  js/air.js             its clouds, rain, snow, fog and lightning
  js/sea.js             its water, reflections, puddles and snow on the ground
  js/life.js            its birds, seal, runners’ leaps, and what answers a tap
  js/ride.js            the bike ride to Vancouver on /places: the clock, the riders and what moves
  js/ride-land.js       its scenery, on one long road
  js/ride-life.js       what answers a tap on the ride
  js/road-signs.js      the drive from Boston to Seattle on /places
  js/drive-life.js      what lives along that drive, and what answers a tap
  js/drive-seasons.js   its snow, blossom and fall colors, by the date in Seattle
  js/pixels.js          the pens, light and rider the waterfront and the ride share
  js/moments.js         when its rare moments happen: New Year’s fireworks, race days
  js/vendor/suncalc.js  sunrise and sunset times (BSD, Vladimir Agafonkin)
  js/drawer.js          the terminal drawer: open, close, focus trap
  js/inline-terminal.js the same terminal inside a page: the 404 and the window on /connect
  js/terminal/          the terminal
    index.js            wires it together; returns run/stop for the drawer
    executor.js         runs a line: !-history, ; && ||, pipes, $?
    input.js            keys, caret, Ctrl+R, Tab
    router.js           where output goes (screen or the next pipe stage)
    commands/           the commands, by theme (files, search, builtins, web, editors, fun)
    commands.js         command list, help, man pages
    credits.js          who inspired the site, and whose maps it uses
    receipt.js          the receipt: your visit, itemized, and the picture to keep
  js/guestbook.js       signing the guestbook (opened from the terminal)
  admin/guestbook.html  the review page (served only through the Worker, after auth)
workers/                the Cloudflare Worker
  index.js              router
  posts.js              /api/posts (Substack) and /api/xkcd proxies
  guestbook.js          guestbook API and moderation
  guestbook-store.js    where the notes live (a Durable Object)
  github.js             "Save to my GitHub" on /make: asks GitHub and gives the access back
  weather.js            the weather for the sky and the terminal
  card.js, about.js     the card you get from `curl mubbie.dev`
  slots.js              open times on /connect
  lookalikes.js         letters that pass for Latin ones, from Unicode's confusables.txt
  access.js             Cloudflare Access sign-in check
  http.js               shared response helpers
scripts/build.mjs       public/ to dist/ (npm run build)
scripts/favorites.mjs   covers and links for the lists (npm run favorites)
scripts/skill/          builds skills/personal-site from the maker (npm run skill)
scripts/lookalikes.mjs  rebuilds workers/lookalikes.js (npm run lookalikes)
tests/                  worker unit, integration, and Playwright browser tests
```

## Tests

```sh
npm run check               # the server's files agree with each other (TypeScript's checker, nothing built)
npm test                    # worker unit tests (mocked upstreams, no network)
npm run test:integration    # against a running server (start `npm run dev` first)
npm run test:browser        # Playwright: desktop Chrome/Safari/Firefox + iPhone/Android
```

- `BASE_URL=https://mubbie.dev npm run test:integration` runs the integration
  checks against production.
- `npm run check` reads `workers/` only. The files stay JavaScript: a note above each function says what
  it's given, and the shared shapes are in `workers/types.d.ts`. A new binding or secret goes in `Env` there.
- GitHub runs the checker, the unit tests and the browser tests on every pull request and on `main`
  (`.github/workflows/tests.yml`).
- The browser tests reuse a server already on :8787. If that's a different checkout,
  pick another port: `PORT=8790 npm run test:browser`. A reused server needs `.dev.vars`
  from `.dev.vars.example` for the review page test; one the tests start sets that up itself.
- First time only, install the browser engines with `npx playwright install chromium webkit firefox`.

## Guestbook

"Sign my guestbook" at the bottom of the page opens the terminal on `guestbook sign`.
Visitors read notes with `guestbook` and leave one with `guestbook sign` (or `emacs guestbook`).
Nothing is public until approved at `/admin/guestbook`. The notes live in one Durable
Object (`workers/guestbook-store.js`: `gb:p:` pending, `gb:a:` published, `gb:r:` rejected), which
handles one request at a time, so no two writes ever collide.

Spam and abuse checks, in order: Cloudflare Turnstile → block list → 3 notes/hour per
visitor → no links, emails or phone numbers → room in the queue (200 waiting at most) →
spam phrases → Llama Guard (Workers AI) → the pending queue. Visitors are stored as a
salted hash, never a raw IP; IPv6 visitors count by their /64, since one person can use
any address in it (IPv4-mapped addresses count as the IPv4 address). Invisible characters,
direction overrides and stacked accents are stripped (emoji sequences and flags stay whole),
and a name that passes for mine ("Мubbie" with a Cyrillic М, "M u b b i e", "rnubbie") is
marked "look closer" on the review page. Lookalike letters come from Unicode's
confusables list (Unicode License V3, see `workers/LICENSE-UNICODE`); `npm run lookalikes`
rebuilds `workers/lookalikes.js` from the latest one.
Email alerts stop after five notes are waiting, until they're reviewed; the review page
says when alerts are paused and when the queue is full. The code is in
`workers/guestbook.js`.

Setup (everything is optional and fails closed):

1. **Accept notes:** a Turnstile widget for `mubbie.dev` (its site key is in
   `wrangler.jsonc` → `vars.TURNSTILE_SITE_KEY`), plus two secrets:
   `npx wrangler secret put TURNSTILE_SECRET` and `npx wrangler secret put GUESTBOOK_SALT`
   (any long random string; it keeps the stored visitor hashes from being reversed).
   Until all three are set the guestbook says "opens soon".
2. **Review notes:** on, via Cloudflare Access. The Zero Trust app "mubbie.dev guestbook admin"
   guards `mubbie.dev/admin/*` and `mubbie.dev/api/guestbook/admin*`, allowing only the owner's
   email; the Worker also checks the sign-in against `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`
   (vars). An `ADMIN_TOKEN` secret works too, but Access sits in front, so it isn't needed.
3. **Email alerts:** on. Alerts go from `NOTIFY_FROM` to `NOTIFY_TO` (vars in `wrangler.jsonc`) through the `send_email` binding. Email Routing must stay on for mubbie.dev, with the destination verified.

Locally, `.dev.vars.example` has Cloudflare's Turnstile test keys, which always pass. It
also blanks `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`, so `/admin/guestbook` asks for
`ADMIN_TOKEN` instead of a Cloudflare Access sign-in that can't happen locally.

## Security headers

`public/_headers` sets a Content-Security-Policy for every page. Inline `<script>` blocks
are allowed by hash, so after editing one, `npm test` fails and prints the hash to put in
`script-src`. A new outside service (a script, an iframe, an API the page calls) needs
its origin added there too. That includes Cloudflare features that inject scripts, such
as Web Analytics' automatic setup.

## Save to my GitHub

The button on `/make` is a GitHub App, [Mubbie Site Maker](https://github.com/apps/mubbie-site-maker), plus
`workers/github.js`. It stays hidden until all four of these are set. The first two are public and live in
`wrangler.jsonc`. The other two go in Cloudflare, under Settings, then Variables and Secrets, with the type
Secret. A plain variable added there is wiped by the next deploy.

| Name | What it is |
| --- | --- |
| `GITHUB_APP` | The app's name in its address, `github.com/apps/<this>` |
| `GITHUB_CLIENT_ID` | On the app's page |
| `GITHUB_CLIENT_SECRET` | Made on the app's page |
| `GITHUB_PRIVATE_KEY` | The whole `.pem` file the app's page gives you |

The app needs write access to Repository creation, Contents and Pages, and nothing else. Its
callback is `https://mubbie.dev/api/github/callback`, "Request user authorization (OAuth)
during installation" is on, and its webhook is off.

It makes a new public repository, adds the site, turns on Pages, then takes itself off the
person's account. It never writes to a repository that was already there, and nothing is kept.

## License

The code is MIT licensed, so use it for your own site. My photos, drawings, writing,
signature and résumé aren't included. A website made with `/make` or the skill belongs to
whoever made it, with no credit or notice needed. See `LICENSE`.
