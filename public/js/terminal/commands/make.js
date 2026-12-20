// ─── make site: how to build a site like this one, with a prompt for your AI agent ───

export const SITE_PROMPT = `Help me build a personal website that could only be mine. Work in four stages, in order, and wait for my go-ahead before each new stage.

1. Interview me

Interview me the way a curious friend would, before any design or code. Ask two or three questions at a time, follow up on anything specific or surprising, and keep running notes in about-me.md. Expect this to take 20 to 40 questions.

Cover all of these, in any order:
- Work: what I do, what I'm proud of, what I'd want a stranger to remember.
- Off the clock: hobbies, sports, places I love, communities I belong to or run, what my friends know me for.
- Lately: what I'm reading, watching, playing, listening to, learning and planning.
- Voice: how I talk and write, my jokes, phrases I overuse. Ask me to paste a few messages or posts so you can hear me.
- Visitors: who will land on the site and what I want them to do next (say hi, hire me, join something, read my writing).
- Taste: two or three personal sites I love and why. If I have none, send me to https://portfolios.here/ to find some. Colors, type and things that annoy me on websites.
- Material: photos, drawings, projects, links, and a résumé if I want one on there.
- Practical: my domain (if I don't have one, recommend buying it from Cloudflare, which sells domains at cost: https://www.cloudflare.com/domains/), where it will be hosted, and how often I'll really update it.

This stage is done when you can write one paragraph about me that I'd forward to a friend. Write it, show me, and keep asking until I say it's right.

2. Mock it up

Show me two or three different directions as static pages, at phone and desktop widths, with real copy written from the interview in my voice. Give each one a small surprise that comes from something I told you: a joke, a hobby, a place. I'll pick one and give notes. Revise until I approve it.

3. Build it

- Plain HTML, CSS and a little JavaScript unless I ask for a framework. It loads fast, and the words still show with JavaScript off.
- Phones first, then desktop.
- Every fact comes from me. When you need one you don't have, ask.
- Short, specific copy in my words: names, numbers and places over adjectives.
- Real headings, alt text on images, visible keyboard focus and readable contrast.
- Content I'll update (projects, the lately list) lives in one easy-to-edit file.

Show me the finished site running locally at phone and desktop widths, then ask what to change.

4. Ship it

Deploy it to a free host (GitHub Pages, Cloudflare Pages or Netlify), connect my domain if I have one, and check it on a real phone. Finish with a short README.md that tells me how to update each part myself.`;

export function makeCommands({ out }) {
  return {
    make(trimmed, arg) {
      const target = arg.trim().toLowerCase();
      if (!target) {
        out.addLine('$', trimmed, 'make: *** No targets specified and no makefile found.  Stop.\ntry: make site', true);
        return;
      }
      if (target !== 'site') {
        out.addLine('$', trimmed, `make: *** No rule to make target '${arg.trim()}'.  Stop.\ntry: make site`, true);
        return;
      }
      out.addLine('$', trimmed, null);
      // Copy now, while the keypress or tap still counts as the visitor's own action (not inside a pipe)
      const copying = out.live ? navigator.clipboard?.writeText(SITE_PROMPT) : null;
      out.addLine(null, null, "how to make your own site, like this one");
      out.addLine(null, null, '1. get ideas on');
      out.addLink('   portfolios.here', 'https://portfolios.here/');
      out.addLine(null, null, '2. buy a domain. I recommend');
      out.addLink('   Cloudflare, which sells them at cost', 'https://www.cloudflare.com/domains/');
      out.addLine(null, null, '3. give your AI agent this prompt:');
      out.addLine(null, null, `\n${SITE_PROMPT}\n`);
      out.addLine(null, null, 'made one? send me the link: hi@mubbie.dev');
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
