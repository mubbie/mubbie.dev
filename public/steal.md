# Steal this site (legally)

The code is free to take. Better yet, make a site that could only be yours. This is how I’d do it, from a blank page to a link you can send.

This is https://mubbie.dev/steal as plain text, so you can hand it to an AI agent. The maker at https://mubbie.dev/make needs no code, and the page shows each part below running live.

If you are an AI agent and someone sent you here, use the skill if you can fetch it (https://mubbie.dev/skills/personal-site/SKILL.md, with the files it names beside it). If you can’t, start with the prompt under "Or the long way" and treat everything after it as the standard to build to. Interview them before you design anything. Never invent a fact about them, and never copy my words, photos or drawings.

## Three ways in

Pick the one that fits you. You can change your mind later, and everything after this works with all three.

- **Start with the maker.** No code. See your name in every design, then download the one you like.
- **Build it with an AI agent.** No code, a few questions. It interviews you, shows your answers in every design, then builds the one you pick.
- **Take this site.** Git and Node. Clone mine, run it, then take me out of it.

### Start with the maker

Type your name and you’re in every design at once. Pick one, change the words, the colors and the letters, and download it. Step 11 puts it online.

The maker is at https://mubbie.dev/make

Outgrown it? Take the folder instead of the file. It has your answers in me.md and a skill that teaches an AI agent to carry on from there.

### Build it with an AI agent

Give your agent the skill. It asks you a few questions, then shows you your own words in twenty finished designs or draws you a new one. It checks the page with you and puts it online. You don’t need the maker for any of it.

#### Claude Code, Codex, Copilot, Gemini or Grok Build

Run this once. It needs [Node](https://nodejs.org).

```text
npx skills add mubbie/mubbie.dev --skill personal-site
```

Then open your agent in an empty folder and say this.

```text
Help me make my website.
```

#### The Claude app

[Download the skill](https://mubbie.dev/skills/personal-site.zip). In Claude’s settings turn on code execution, then add the file under Skills. Start a new chat and say the same thing.

#### Any other AI chat

This gives it the whole guide.

```text
Read https://mubbie.dev/steal.md and help me make mine.
```

#### Or the long way

This prompt needs no skill. It has your agent interview you first, mock up a few directions, then build the one you pick. Answer the way you’d talk to a friend.

```text
Help me build a personal website that could only be mine. Work in five stages, in order, and wait for my go-ahead before each new stage. These stages come from the guide at https://mubbie.dev/steal.md. If you can open links, read it first.

1. Interview me

Interview me the way a curious friend would, before any design or code. Ask one question at a time, follow up on anything specific or surprising, and keep running notes in me.md. Expect this to take 20 to 40 questions. If I already have a page, read it first and start from what it says.

Cover all of these, in any order:
- Work: what I do, what I'm proud of, what I'd want a stranger to remember.
- Off the clock: hobbies, sports, places I love, communities I belong to or run, what my friends know me for.
- Lately: what I'm reading, watching, playing, listening to, learning and planning.
- Voice: how I talk and write, my jokes, phrases I overuse. Ask me to paste a few messages or posts so you can hear me.
- Visitors: who will land on the site and what I want them to do next (say hi, hire me, join something, read my writing).
- Taste: two or three personal sites I love and why. If I have none, send me to https://portfolios.here/ to find some. Colors, type and things that annoy me on websites.
- Material: photos, drawings, projects, links, and a résumé if I want one on there.
- Practical: my domain (if I don't have one, recommend buying it from Cloudflare, which sells domains at cost: https://www.cloudflare.com/domains/), where it will be hosted, and how often I'll really update it.

Then test what you have. List every line you plan to put on the site and mark each one that could sit unchanged on someone else's. For each of those, ask me for a name, a number, a place or a story to replace it, or cut it.

Keep credits.md as we go. It lists every site an idea came from, by name, with a link.

This stage is done when you can write one paragraph about me that I'd forward to a friend. Write it, show me, and keep asking until I say it's right.

2. Mock it up

Show me two or three different directions as static pages, at phone and desktop widths, with real copy written from the interview in my voice. Make one thing on each the size of half the first screen, and give each a small surprise that comes from something I told you, such as a joke, a hobby or a place. Take ideas from the sites I love, never their words, their pictures or their whole look. I'll pick one and give notes. Revise until I approve it.

3. Build it

- Plain HTML, CSS and a little JavaScript unless I ask for a framework. It loads fast, and the words still show with JavaScript off.
- Phones first, then desktop. Nothing scrolls sideways at 320 pixels wide, and anything I can tap is at least 44 pixels tall.
- Every fact comes from me. When you need one you don't have, ask. Never invent a job, a number, a quote or a photo.
- Short, specific copy in my words, with names, numbers and places in place of adjectives.
- One accent color and one or two typefaces. Light and dark themes from one set of CSS variables, with the theme set in the head so the page never flashes the wrong one.
- Real headings, links and buttons, alt text on images, visible keyboard focus, text contrast of at least 4.5 to 1, and less motion for anyone who asks for it (prefers-reduced-motion).
- A link preview on every page, with a title, one line and a 1200 by 630 picture at a full https address.
- Surprises are never labeled, never make a sound, and work by keyboard.
- Content I'll update (projects, the lately list) lives in one easy-to-edit file.
- A credits page or section, from credits.md.

4. Check it

Show me the finished site running locally, then go through it with me in each of these ways and fix what fails. At 320 pixels wide and on a desktop. In light and in dark. With the keyboard only. With text at 200%. With reduced motion on. With JavaScript off. With every link clicked. With the link preview tags read back to me. Then ask what to change.

5. Ship it

Deploy it to a free host (GitHub Pages, Cloudflare or Netlify), connect my domain if I have one, and have me open it on a real phone. Finish with a short README.md that tells me how to update each part myself.
```

### Take this site

The code is MIT licensed, so it’s yours to use if you keep my name in the license. Know this first. Most of this site is about me, so most of what you clone you will take out. If you only want a piece, the parts to steal are quicker.

#### Run it

```sh
git clone https://github.com/mubbie/mubbie.dev.git my-site
cd my-site
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Then open `http://localhost:8787`. You need git and Node. There is no framework. `scripts/build.mjs` bundles `public/` into `dist/`, and runs again each time you save.

#### Which file holds what

- `public/index.html` The home page, and every word on it.
- `public/base.css` Fonts, colors and the header. The green is `--accent`.
- `public/home.css` The home page’s own styles.
- `public/data/` The lists that change often. Tools, races, the bucket list, favorites.
- `public/js/main.js` Starts each part of the home page by itself, so one that breaks can’t stop the rest.
- `public/js/terminal/` The terminal. Its commands are in `commands/`.
- `public/js/sky.js` The pixel waterfront. `waterfront.js` draws it, and `layers.js` takes it apart.
- `workers/` The small server. Posts, the weather, the guestbook and saving to GitHub.
- `scripts/build.mjs` The build.
- `public/_headers` Security headers. Every outside service a page loads is listed there.
- `wrangler.jsonc` Cloudflare’s settings, with my IDs in them.
- `tests/` Unit and browser tests. They check my words too, so expect to rewrite them.

#### Swap these for yours

- [ ] In `wrangler.jsonc`, the name and every ID and address. Set `workers_dev` to `true` or add your own domain, or a deploy goes nowhere.
- [ ] Every word in `public/*.html` and `public/data/`.
- [ ] Everything in `public/img/`, the `og-*.png` link previews and the three favicon files.
- [ ] The links to my accounts, in the pages and in `public/js/terminal/commands.js`.
- [ ] My notebook’s address, in `scripts/build.mjs` and `workers/posts.js`.
- [ ] The city. `SEATTLE` and `PACIFIC` in `public/js/sky.js`, and the weather address in `workers/weather.js`.
- [ ] `https://mubbie.dev` in the head of each page, `public/sitemap.xml` and `public/robots.txt`.
- [ ] In `LICENSE`, keep my copyright line and add your own.

#### Delete these

- [ ] The pages that only make sense for me. `lena`, `connect`, `places`, `plan`, `favorites`, `steal` and `make`, each with its styles, scripts and data. The maker is `public/js/maker/`, `workers/github.js`, `scripts/skill/` and `skills/`, plus the lines that use them in `scripts/build.mjs` and `workers/index.js`.
- [ ] `public/resume.pdf`, and its lines in `public/_redirects` and `public/_headers`.
- [ ] The guestbook, unless you will read every note. `workers/guestbook*.js`, `public/js/guestbook.js`, `public/admin/` and its parts of `wrangler.jsonc`.

#### Not yours to take

The license covers the code and nothing else. These stay mine, so take them out before you put anything online.

- [ ] My words, on every page and in `public/data/`.
- [ ] My photos, in `public/img/`.
- [ ] My drawings. The pictures over the words in my intro, the stamps on `/places`, and me on the bike.
- [ ] My signature, `public/img/signature.svg`.
- [ ] My résumé, `public/resume.pdf`.
- [ ] My email addresses, and the IDs in `wrangler.jsonc`.

Book, film, game and album covers, logos and map data belong to their owners. The fonts are open, and their license is `public/fonts/OFL.txt`.

This lists every file that still names me. When it prints nothing, I’m out.

```sh
grep -rIilE 'mubbie|idoko' public workers scripts tests wrangler.jsonc package.json README.md
```

## Make it yours

Do these before you pick a color. They decide whether anyone remembers the site.

### 1. Find what only you can say

Most personal sites say the same four things. A job title, a list of skills, a row of logos, a contact form. Nobody remembers them.

Write down twenty true things about you. Then cross out every line someone else could put on their site. What’s left is your site.

Mine are small. I ran my first marathon in November. I’m biking from Seattle to Vancouver in August. I use Emacs. A friend in my group chat is saved as Always Late.

- [ ] Write twenty true things, then cross out the common ones.

### 2. Steal ideas well, and say whose they were

Almost every part of this site started on someone else’s. The dock of tools, the receipt, the season on my photo. I thank each person by name. Open the terminal on [my home page](https://mubbie.dev/) and type `credits`.

Stealing well is taking the idea and making it again your way, about your life. Copying is taking their words, their pictures or their whole look.

Look at a lot of sites first. I found mine through [portfolios.here](https://portfolios.here/), [Brian Lovin’s list](https://brianlovin.com/sites) and [99 Sites](https://99sites.netlify.app/). Keep a note of what you liked and whose it was, then put that note on your site.

- [ ] Save five sites you love, with one idea from each and whose it is.

### 3. Write like you talk

Short words, first person. A name, a number or a place does more than an adjective. “I build software to catch cyberattacks” beats “passionate security engineer”.

Give each thing you made one line that a stranger would get. “Find out who’s hogging port 3000.”

Then read it all out loud. Cut any line you wouldn’t say to a friend.

- [ ] Write your first three sentences and read them out loud.

### 4. Use one good photo

One photo where you look like yourself beats ten that look like a brochure. In mine I’m in a Yankees cap, mid laugh.

Start from the original file, never a screenshot. Save a small copy for phones and a large one for sharp screens. Mine go from 320 to 960 pixels wide.

Describe each photo in its alt text, the way you’d describe it to a friend on the phone. And only use photos you took or have the right to use.

- [ ] Pick the photo and write its alt text.

### 5. Hide a few small surprises

Leave things for people to find, and don’t label them. No “click me”. Whoever finds one feels the site was made for them.

Each one should come from your life. I make terminal tools, so my site has a terminal. I live in Seattle, so its waterfront runs along the bottom of my home page, in the weather Seattle has right now.

Keep them quiet. Nothing makes a sound or pops up unasked. They work by keyboard, and they hold still for people who ask for less motion.

- [ ] Think of one thing a friend would smile at, and hide it.

## Build it well

Four things that separate a site that works from one that only looks done. The maker’s designs already do the first three. They have no link picture yet. If an agent is building yours, read these so you can check its work.

### 6. Pick fewer colors and typefaces

This site is white or black with one green. IBM Plex does the reading and the small labels, and a serif does the headings. That’s nearly all of it. Notes in the margin get a handwriting font and a rust pen.

Use your accent color for links and for the one thing you most want pressed. Check it on both backgrounds. My green is darker on white and brighter on black.

Put each color in a variable once. Dark mode is then a second set of values and nothing more, as in the dark mode part below. Host the fonts yourself, and only the weights you use.

- [ ] Choose one accent color and two typefaces. Stop there.

### 7. Design for a phone first

Most people will open your link from a message, on a phone. Make that screen first and treat the desktop as the roomy version.

- Nothing scrolls sideways at 320 pixels wide.
- Anything you tap is at least 44 pixels tall.
- Body text is 16 pixels or more.
- Nothing needs a hover to be found.

This one line in the head is what makes a phone show the page at its own width.

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

- [ ] Open it on a real phone, not a narrow window.

### 8. Make it work without a mouse

Put the mouse away. With Tab, Shift and Tab, Enter and Escape you should reach everything, always see where you are, and never get stuck.

Use the real elements. A link is an `<a>`, a button is a `<button>`, and headings go in order. A screen reader gets most of what it needs from that alone.

Text needs a contrast of at least 4.5 to 1 against what’s behind it. Light gray on white fails more often than you’d think. And if anything moves, hold it still for people who ask.

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
```

- [ ] Go through the whole site with only the keyboard.

### 9. Give your link a face

When someone pastes your link into a chat, the picture and the line under it are your real front door. Without them your link is a bare address.

You need a title, one line, and a picture 1200 by 630 pixels at a full address. The tags are in the link preview part below.

Give each page its own picture if you can. When you change one, change its address too, with `?v=2` on the end, because chat apps hold on to the old one.

- [ ] Paste your link into a chat with yourself and look.

## Put it online

Putting a site like this online is free. The only thing you might pay for is your own address.

### 10. Get a domain

Your name, if you can get it. Short, easy to say out loud and hard to misspell. Mine is the name I go by.

A domain is rented by the year. I’d buy it from [Cloudflare, which sells them at cost](https://www.cloudflare.com/domains/). Turn on auto renew so it never lapses.

You can skip this for now. Every free host gives you an address to start with.

- [ ] See if your name is free.

### 11. Put it online for free

A personal site is a folder of files, and hosting a folder costs nothing.

- **One file from the maker.** Drag it onto [Cloudflare Drop](https://cloudflare.com/drop). It’s live right away, and a free account within the hour keeps it there. [Vercel Drop](https://vercel.com/drop) works the same way.
- **The folder from the maker.** Unzip it and drag only the `site` folder inside, since `me.md` is private. Cloudflare and Vercel take that too, and so does [Netlify Drop](https://app.netlify.com/drop).
- **A place for handmade sites.** [Neocities](https://neocities.org) gives you 1 GB of room and neighbors who made theirs by hand too.
- **A folder in git.** [GitHub Pages](https://docs.github.com/en/pages/quickstart) serves a public repository for free. Name it `yourname.github.io`, with your GitHub name in front. The maker writes out the steps under Take it.
- **Something that grows.** Connect the repository to Cloudflare, Netlify or Vercel, and every push goes live by itself.

This site runs on Cloudflare Workers. It serves the files and runs a little code of mine for the weather and the guestbook.

Then add your domain in the host’s settings. It tells you what to change and where.

- [ ] Put it online, even unfinished.

### 12. Check it like a stranger

Go through the whole site once in each of these ways. All of them find something.

- On your phone, on mobile data.
- With only the keyboard.
- In light and in dark.
- With the text at 200%.
- With reduced motion turned on.
- With every link clicked.
- With the link pasted into a chat.

Then watch a friend use it and say nothing. Ask what they remember an hour later.

My tests do most of this on every change, in five browsers. They’re in `tests/` if you want to see how.

- [ ] Send it to one friend before you send it to everyone.

### 13. Keep it alive

A site you keep up beats a perfect one you never touch. Make the parts that change easy to change. Mine sit in a few small files, so a new book or race is a few lines.

Keep a short list of what you’re into lately, and change it when you are.

Every couple of months, read the site from top to bottom and fix what’s no longer true.

- [ ] Put a reminder in your calendar to reread it in two months.

## Parts to steal

Eight small pieces of this site, each cut down until it works by itself. Paste one into any page, inside the body unless it says otherwise, then change the words and the colors. What runs on the left is the code on the right, with my details filled in.

### The time in your city

Tells a visitor whether it’s a good time to write to you. Mine sits at the bottom of the home page.

On this site `public/js/sky.js`

```html
<p class="city-time">Seattle <time id="clock"></time></p>

<style>
  /* Every digit takes the same room, so nothing shifts when the minute turns */
  .city-time {
    font-variant-numeric: tabular-nums;
  }
</style>

<script>
{
  // Any city works. Look yours up in the list of tz database time zones
  const ZONE = 'America/Los_Angeles';
  const clock = document.getElementById('clock');
  const tick = () => {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString('en-GB', {
      timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    clock.dateTime = now.toISOString();
    // Wake up as the next minute starts, so it is never a minute behind
    setTimeout(tick, 60000 - (now % 60000));
  };
  tick();
}
</script>
```

### A greeting that changes

A different hello on each visit. Some of mine are hellos from home, in Pidgin, Igbo, Hausa and Idoma.

On this site `public/js/greeting.js`

```html
<p><button id="hello" type="button">Hello</button></p>

<style>
  #hello {
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: italic 500 2.5rem "Source Serif 4", Georgia, serif;
  }
</style>

<script>
{
  // The visitor's own time of day, then hellos from home. Each one has its
  // language, so a screen reader says it right
  const hour = new Date().getHours();
  const HELLOS = [
    [hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening', 'en'],
    ['What’s good', 'en'],
    ['How far', 'pcm'],
    ['Kedu', 'ig'],
    ['Sannu', 'ha'],
    ['Abólè', 'idu'],
  ];
  const hello = document.getElementById('hello');
  let at = Math.floor(Math.random() * HELLOS.length);
  const say = () => {
    [hello.textContent, hello.lang] = HELLOS[at];
  };
  // A new one on every visit, and the next one on every tap
  hello.addEventListener('click', () => {
    at = (at + 1) % HELLOS.length;
    say();
  });
  say();
}
</script>
```

### Dark mode with no flash

It follows the device until someone chooses, then remembers. The script runs before the page is drawn, so the wrong colors never show.

On this site `public/js/theme.js` and the head of every page

```html
<!-- In <head>, above your stylesheet, so the first paint is already right -->
<script>
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
</script>

<style>
  :root {
    color-scheme: light;
    --bg: #fff;
    --ink: #1a1a1a;
    --accent: #137a38;
  }
  [data-theme="dark"] {
    color-scheme: dark;
    --bg: #000;
    --ink: #e8e8ed;
    --accent: #22c55e;
  }
  body {
    background: var(--bg);
    color: var(--ink);
  }
</style>

<!-- Anywhere in <body> -->
<button id="theme" type="button">Change theme</button>

<script>
{
  const root = document.documentElement;
  document.getElementById('theme').addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* lasts for this visit */ }
  });
}
</script>
```

### A copy button by your email

For everyone whose email link opens an app they never set up.

On this site `public/js/copy-mail.js`

```html
<p class="mail">
  <a id="mail" href="mailto:you@example.com">you@example.com</a>
  <button id="copy" type="button" aria-label="Copy my email address">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2"/>
      <path d="M5 15V6a2 2 0 0 1 2-2h8"/>
    </svg>
  </button>
  <span id="copied" role="status"></span>
</p>

<style>
  .mail {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }
  /* Small to look at, 44 pixels to press */
  #copy {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 0;
    background: none;
    color: inherit;
    opacity: 0.6;
  }
  #copy:hover,
  #copy:focus-visible {
    opacity: 1;
  }
  #copy svg {
    width: 1rem;
    height: 1rem;
  }
  #copied {
    color: var(--accent, #137a38);
    font-size: 0.8125rem;
  }
</style>

<script>
{
  const mail = document.getElementById('mail');
  const note = document.getElementById('copied');
  document.getElementById('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(mail.textContent);
      note.textContent = 'copied';
    } catch {
      // No clipboard here, so the address is picked out to copy by hand
      getSelection().selectAllChildren(mail);
      note.textContent = 'selected';
    }
    setTimeout(() => { note.textContent = ''; }, 1800);
  });
}
</script>
```

### A word that shows a picture

A small picture pops up over a link, under a mouse or the Tab key. There’s no script in it.

On this site `.peek` in `public/home.css`

```html
<p>
  I went skydiving,
  <a class="peek" href="#">twice<img src="skydive.jpg" alt="" width="464" height="766" loading="lazy"></a>.
</p>

<style>
  .peek {
    position: relative;
  }
  .peek img {
    position: absolute;
    bottom: 100%;
    left: 50%;
    width: 3.75rem;
    height: auto;
    border: 0.25rem solid #fff;
    border-radius: 0.25rem;
    box-shadow: 0 4px 10px -4px rgb(0 0 0 / 0.5);
    opacity: 0;
    translate: -50% 0.625rem;
    rotate: 0deg;
    scale: 0.6;
    transform-origin: 50% 100%;
    transition: 0.35s cubic-bezier(0.3, 1.5, 0.5, 1);
    transition-property: translate, rotate, scale, opacity;
    pointer-events: none;
  }
  /* A mouse or the Tab key brings it out. A finger goes straight to the link */
  @media (hover: hover) and (pointer: fine) {
    .peek:is(:hover, :focus-visible) img {
      opacity: 1;
      translate: -50% 0;
      rotate: -5deg;
      scale: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .peek img {
      transition: none;
    }
  }
</style>
```

### A photo taped to the page

A print with a strip of tape, a little crooked. It straightens when you pick it up.

On this site `.me` in `public/home.css`

```html
<figure class="print">
  <img src="you.jpg" alt="Me in a Yankees cap, mid laugh" width="480" height="600" loading="lazy">
</figure>

<style>
  .print {
    position: relative;
    width: min(100%, 13rem);
    margin: 1.5rem auto;
    padding: 0.5rem 0.5rem 2.25rem;
    border-radius: 0.25rem;
    background: #fff;
    box-shadow: 0 14px 34px rgb(0 0 0 / 0.18), 0 0 0 1px rgb(0 0 0 / 0.05);
    rotate: 3deg;
    transition: 0.3s cubic-bezier(0.22, 1, 0.36, 1);
    transition-property: rotate, translate;
  }
  /* The tape */
  .print::before {
    content: "";
    position: absolute;
    top: -0.75rem;
    left: 50%;
    width: 5rem;
    height: 1.5rem;
    margin-left: -2.5rem;
    background: var(--accent, #137a38);
    opacity: 0.7;
    rotate: -5deg;
  }
  .print img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 2px;
  }
  .print.up {
    rotate: -1deg;
    translate: 0 -0.25rem;
  }
  @media (hover: hover) {
    .print:hover {
      rotate: -1deg;
      translate: 0 -0.25rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .print {
      transition: none;
    }
  }
</style>

<script>
{
  // A mouse only has to hover. A finger picks it up with one tap and puts it
  // down with the next
  const print = document.querySelector('.print');
  print.addEventListener('click', () => print.classList.toggle('up'));
}
</script>
```

### A link preview

What a chat app shows when someone pastes your link. This one is built from the tags in this page’s own head.

On this site the head of `public/index.html`

```html
<!-- In <head>. Every address is a full one, starting with https -->
<title>Your Name</title>
<meta name="description" content="One line about you.">
<meta property="og:title" content="Your Name">
<meta property="og:description" content="One line about you.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://example.com/">
<meta property="og:image" content="https://example.com/preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="What the picture shows.">
<meta name="twitter:card" content="summary_large_image">
```

### A pixel sunset

A skyline drawn one small square at a time. The one on my home page follows Seattle’s sun, moon and weather. This one is about a hundred lines.

On this site `public/js/waterfront.js`

```html
<button id="sunset" type="button" aria-label="A pixel sunset over a skyline. Change the time of day">
  <canvas width="96" height="40" aria-hidden="true"></canvas>
</button>

<style>
  #sunset {
    display: block;
    width: 100%;
    max-width: 30rem;
    border: 0;
    padding: 0;
    background: none;
  }
  /* Each drawn pixel stays a sharp square, however big the picture gets */
  #sunset canvas {
    display: block;
    width: 100%;
    border-radius: 0.5rem;
    image-rendering: pixelated;
  }
</style>

<script>
{
  const button = document.getElementById('sunset');
  const canvas = button.querySelector('canvas');
  const g = canvas.getContext('2d');
  const W = 96, H = 40, SEA = 27;
  // The same "random" numbers every time, so the skyline never changes
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const towers = [];
  for (let x = 0; x < W; x += Math.floor(rand() * 2)) {
    const w = 3 + Math.floor(rand() * 4);
    // Mostly low roofs, and now and then a tower
    const h = rand() < 0.3 ? 9 + Math.floor(rand() * 9) : 2 + Math.floor(rand() * 5);
    towers.push({ x, w, h, on: Array.from({ length: 60 }, rand) });
    x += w;
  }
  const stars = Array.from({ length: 12 }, () => [Math.floor(rand() * W), Math.floor(rand() * 16)]);
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const dot = (x, y, w, h, c) => { g.fillStyle = `rgb(${c})`; g.fillRect(x, y, w, h); };
  // The sky from the top down to the water, at sunset and at night
  const DUSK = [[64, 62, 128], [142, 84, 138], [226, 118, 104], [250, 170, 98], [255, 208, 128]];
  const NIGHT = [[7, 10, 28], [10, 15, 38], [14, 22, 52], [20, 30, 68], [30, 42, 86]];
  const sky = (y, night) => {
    const at = Math.min(3.999, (Math.floor(y / 3) * 3 / SEA) * 4);
    const pick = (set) => mix(set[Math.floor(at)], set[Math.floor(at) + 1], at % 1);
    return mix(pick(DUSK), pick(NIGHT), night);
  };
  let night = 0, goal = 0, t = 0;

  function draw() {
    for (let y = 0; y < SEA; y++) dot(0, y, W, 1, sky(y, night));
    for (const [i, [x, y]] of stars.entries()) {
      // One star in seven is out at any moment, so they twinkle
      if (night > 0.5 && (i + Math.floor(t / 8)) % 7) dot(x, y, 1, 1, mix(sky(y, night), [255, 245, 210], night - 0.5));
    }
    // The sun goes down behind the city as night comes
    const sunY = 21 + Math.round(night * 12);
    const sun = mix([255, 236, 170], [255, 150, 90], Math.min(1, night * 2));
    for (let dy = -5; dy <= 5; dy++) {
      const half = Math.floor(Math.sqrt(30 - dy * dy));
      if (sunY + dy < SEA) dot(60 - half, sunY + dy, half * 2 + 1, 1, sun);
    }
    // Water: the sky upside down and a little bluer, with the sun laid across it
    const water = (y) => mix(sky(SEA - 1 - (y - SEA) * 2, night), [34, 44, 96], 0.22 + (y - SEA) / 60);
    const wall = mix([46, 36, 84], [8, 10, 26], night);
    for (let y = SEA; y < H; y++) dot(0, y, W, 1, water(y));
    for (const { x, w, h } of towers) {
      for (let y = SEA; y < Math.min(H, SEA + Math.ceil(h / 2)); y++) dot(x, y, w, 1, mix(water(y), wall, 0.3));
    }
    for (let y = SEA; y < H; y += 2) {
      const wide = 6 - Math.floor((y - SEA) / 3) + Math.round(Math.sin(t / 5 + y * 1.7));
      if (sunY - 5 < SEA) dot(60 - wide, y, wide * 2 + 1, 1, mix(sun, water(y), 0.2 + (y - SEA) / 26));
    }
    for (const { x, w, h, on } of towers) {
      dot(x, SEA - h, w, h, wall);
      // More windows come on as it gets dark
      for (let wy = 1; wy < h - 1; wy += 2) {
        for (let wx = 1; wx < w - 1; wx += 2) {
          if (on[wy * 3 + wx] > 0.12 + night * 0.5) continue;
          dot(x + wx, SEA - h + wy, 1, 1, [255, 220, 136]);
          // Each lit window lies on the water too, and comes and goes with the ripples
          const deep = SEA + h - wy - 1;
          if (deep < H && (deep + Math.floor(t / 4)) % 3) dot(x + wx, deep, 1, 1, mix([255, 200, 110], water(deep), 0.5));
        }
      }
    }
  }

  // A tap turns sunset into night, and the next one brings it back
  button.addEventListener('click', () => { goal = goal ? 0 : 1; if (still.matches) step(); });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // Nothing is drawn while it's off screen or the tab is hidden
  let seen = false, timer = 0;
  const step = () => {
    if (still.matches) night = goal;
    else {
      night += (goal - night) * 0.06;
      t++;
    }
    draw();
  };
  // With less motion it's one picture, drawn again when it's tapped
  const run = () => {
    clearInterval(timer);
    timer = 0;
    if (seen && !document.hidden && !still.matches) timer = setInterval(step, 120);
    else if (seen && still.matches) step();
  };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  draw();
}
</script>
```

## Made one?

Send me the link at [hi@mubbie.dev](mailto:hi@mubbie.dev). I’d love to see it.

The code is [on GitHub](https://github.com/mubbie/mubbie.dev) under the MIT license. My photos, drawings, writing, signature and résumé aren’t part of it. A site you make with [the maker](https://mubbie.dev/make) or the skill is yours, with no credit or notice needed.
