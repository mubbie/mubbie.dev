// ─── make site: the guide at /steal, and its prompt for your AI agent ───
//
// The same prompt is printed on /steal and in /steal.md (tests/steal.test.mjs checks they match).

export const SITE_PROMPT = `Help me build a personal website that could only be mine. Work in five stages, in order, and wait for my go-ahead before each new stage. These stages come from the guide at https://mubbie.dev/steal.md. If you can open links, read it first.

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

Deploy it to a free host (GitHub Pages, Cloudflare or Netlify), connect my domain if I have one, and have me open it on a real phone. Finish with a short README.md that tells me how to update each part myself.`;

export function makeCommands({ out }) {
  return {
    make(trimmed, arg) {
      const target = arg.trim().toLowerCase();
      if (!target) {
        out.addLine('$', trimmed, 'make: *** No targets specified and no makefile found.  Stop.\ntry make site', true);
        return;
      }
      if (target !== 'site') {
        out.addLine('$', trimmed, `make: *** No rule to make target '${arg.trim()}'.  Stop.\ntry make site`, true);
        return;
      }
      out.addLine('$', trimmed, null);
      // Copy now, while the keypress or tap still counts as the visitor's own action (not inside a pipe)
      const copying = out.live ? navigator.clipboard?.writeText(SITE_PROMPT) : null;
      out.addLine(null, null, 'how to make your own site');
      out.addLine(null, null, 'type your name and see it in every design:');
      out.addLink('   mubbie.dev/make', '/make');
      out.addLine(null, null, 'the whole guide, with parts to copy:');
      out.addLink('   mubbie.dev/steal', '/steal');
      out.addLine(null, null, 'or give your AI agent this prompt:');
      out.addLine(null, null, `\n${SITE_PROMPT}\n`);
      out.addLine(null, null, 'made one? send the link to hi@mubbie.dev');
      if (!out.live) return;
      const report = out.guard((ok) => {
        if (ok) out.addOk('✓ prompt copied to your clipboard');
        else out.addLine(null, null, 'select the prompt above to copy it');
      });
      if (!copying) return report(false);
      return copying.then(() => report(true), () => report(false));
    },
  };
}
