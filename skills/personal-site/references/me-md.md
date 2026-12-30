# me.md

One file that holds what a person has said about themselves. The maker at mubbie.dev/make writes one. You write one during the interview if none exists. A person with no coding experience should be able to read it aloud and change it in a text editor.

## The format

```markdown
---
me: 1
updated: 2026-12-29
template: window
palette: glacier
type: survey
shape: soft
space: regular
paper: plain
window: desert
zone: America/Phoenix
updated_on_page: 2026-12-29
---

# Full name

Called: what people call them
City: where they are

## Hello

- one hello per line

## My days

Their answer, as they typed it.

## When the day is mine

Their answer.

## Made

- Name of the thing
  - about: one line
  - year: 2024
  - link: https://...
  - photo: site/photos/made-1.jpg
  - alt: what's in the photo

## Writing

- Title
  - date: 2026-10-02
  - text:
    The words, set in by four spaces.

    A new paragraph after an empty line.

## Photos

- site/photos/photos-1.jpg
  - caption: where it was
  - alt: what's in it

## One more

- Oddly good at: their answer

## Photo

- site/photos/me.jpg
  - alt: what's in it

## Lately

- one per line

## The ask

What a visitor should do next, in one line.

## How I write

- a message they really sent, one per line

## Find me

- an email or a full link per line

## Keep off the site

## Who it's for
## Sites I like
## From my résumé
## For the site
## Portrait
## Not answered yet
## Decisions
- 2026-12-29 what was decided
## Agent notes
```

## What each part means

- **The top block** holds only the look, as single words. `me` is the format number. Every key can be missing.
  - `template`: window, letter, wall, work, notebook, shelf, poster, card, resume, index, now, trail, terminal, departures, sleeve, scrapbook, gazette, field, loom, interview
  - `palette`: postmark, tomato, lichen, bindery, glacier, carbon, marmalade, rosewood, pool, blueprint, pollen, studio. `accent` is a color of their own in place of the palette's, such as `#137a38`
  - `type`: dispatch, broadside, almanac, survey, daily, ledger, folio, margins, signal
  - `shape`: soft, cut, block. `space`: tight, regular, open. `paper`: plain, fleck, dots
  - `window`: mountains, city, sea, fields, desert, hills
  - `zone`: a time zone name such as `America/Chicago`, used for the clock
  - `updated_on_page`: the date the page shows, for a page that says when it was last true
  - `language`: a language code such as `es`, when the page isn't in English
- **Lists with details** are Made, Work, Writing, Loves, Where I've lived, Jobs and Photos. The first line is the thing's name, and the lines set in under it are its details. Work also has `did` and `after`. Loves has `why`. Jobs has `where`, `years` and `better`.
- **Short answers** can also be In six words, Letter to, Letter, Sign off, P.S., Secret word, What it says, School and Saying no to. A secret word is a surprise on the page. Don't give it away.
- **"Words on the page"** changes small headings the maker wrote, such as `made: Things I've grown`.
- **"Signature"** is a drawing, as one SVG path in a box 144 wide and 64 tall. Leave it as it is.
- **Everything from the name down to "Decisions"** is the person's own words and counts as sourced. Quote it freely on the site.
- **"How I write"** holds messages they really sent. Match their rhythm. Don't publish the messages.
- **"Portrait"** is your one paragraph about them, once they've said it's right. **"For the site"** is what they told you in pass three, such as who will open the page and how often they'll change it.
- **"From my résumé"** holds facts copied from a document they gave you. Sourced, but written for another purpose. Confirm a fact from here before giving it weight on the page.
- **"Keep off the site"** lists what must not appear. Check the finished page against every line.
- **"Not answered yet"** lists open questions. Ask these first.
- **"Decisions"** is a dated log of choices, newest last.
- **"Agent notes"** is yours. Guesses, plans and ideas go here. Nothing under this heading is sourced, and none of it goes on the site until the person says it themselves and you move it up.

The maker reads this file back in, so keep its headings and the shape of its lists as they are. It carries along headings it doesn't know, such as Decisions, without showing them.

A section can be missing. A section you don't recognize was added by the person or another tool. Keep it and ask what it's for.

## Working from one

1. Read the whole file before asking anything.
2. Don't ask again for what it answers well. Do ask where an answer is thin, using `references/interview.md`.
3. If `template` is set, the person already chose a kind of page. Start from that choice. Offer one other direction at most, and say why.
4. If the folder also holds `site/index.html` from the maker, the person has seen that page and may like it. Ask what they want changed before replacing anything.
5. Write to the file as you learn. Add answers under the right heading in their words, move items out of "Not answered yet", add a dated line under "Decisions", and set `updated`.
6. Keep the file private. It holds an email address, a list of things to keep off the site, and your notes. It lives outside the `site` folder. In a public code repository, add it to `.gitignore` unless the person says they want it public.

## Writing one from scratch

Use the headings above, in that order, and leave out the ones you have nothing for. Put the person's words in as they said them. Fix nothing but obvious typing slips, and ask about anything that might be how they mean to write.
