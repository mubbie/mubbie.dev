# Type, color and layout

The aim is a calm, exact page with real hierarchy. Each choice below should have a reason you can say in a sentence, and where you can, the reason comes from `me.md`.

## One big thing

Decide what the page is remembered for and give it half of the first screen or more, on a phone too. Their name as tall as the window. One photo to the edges. Six words that fill the sheet. A drawing made for them. The common failure is timid, a small name and a narrow column of small text in the middle of an empty screen.

- At least 6 to 1 between the largest words and the smallest. Nothing under 15 pixels.
- The `h1` is their name, and it can be the big thing or it can be small. The big thing is whatever only they have, and sometimes that's a sentence.
- Let something run off the edge, overlap or turn when the idea wants it.
- Use color with nerve. A page can be orange. It can't be beige because beige is safe.
- End as strongly as you began. The ask is the last line of a letter, set large, with room around it.
- Judge the page with only a name and one sentence in it. If it isn't striking then, more content won't save it.

## Type

**Fonts.** Type is the fastest way for two pages to look alike, so choose it for a reason from `me.md`. A typewriter face for someone who keeps ledgers. A schoolbook serif for an English teacher. A sign-painter's condensed face for someone who drives a truck.

Start with fonts already on the device. They load instantly and cost nothing. These stacks, from Modern Font Stacks, each name a kind of face and fall back across Mac, Windows, Android and Linux.

```css
/* plain */         system-ui, sans-serif
/* friendly */      Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif
/* clean, round */  Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif
/* carved */        Optima, Candara, "Noto Sans", source-sans-pro, sans-serif
/* signage */       Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Nimbus Sans Narrow", sans-serif-condensed, sans-serif
/* soft */          ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT", "Arial Rounded MT Bold", Calibri, source-sans-pro, sans-serif
/* bookish */       "Iowan Old Style", "Palatino Linotype", "URW Palladio L", P052, serif
/* newspaper */     Charter, "Bitstream Charter", "Sitka Text", Cambria, serif
/* poster serif */  Didot, "Bodoni MT", "Noto Serif Display", "URW Palladio L", P052, Sylfaen, serif
/* sturdy */        Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", "Sitka Small", serif
/* old print */     Superclarendon, "Bookman Old Style", "URW Bookman", "URW Bookman L", "Georgia Pro", Georgia, serif
/* typewriter */    "Nimbus Mono PS", "Courier New", monospace
/* code */          ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace
/* by hand */       "Segoe Print", "Bradley Hand", Chilanka, TSCu_Comic, casual, cursive
```

A stack shows a different face on each kind of device. Your pictures show only yours, so keep the design loose enough to hold any face in the stack, and tell the person it will look a little different on a friend's computer.

When the page needs one exact face, add a font file. Ask before downloading it. Use one or two `.woff2` files under an open license such as the SIL Open Font License, keep the license file beside them in the site's folder, and set `font-display: swap`. Load nothing from a font service.

**One family.** A second family needs a separate job, such as figures in a table.

**Sizes.**
- Body text 17 to 19 pixels, written in `rem` so it grows when the visitor raises their text size. `1.0625rem` to `1.1875rem`.
- Three or four sizes on the whole page, with steps large enough to see.
- The largest size uses `clamp()` with a `rem` part, for example `clamp(3.5rem, 22vw, 18rem)`, so it scales with the screen and still responds to text size. Try it with the longest word in their name, which must not break.
- Line height about 1.5 for body text and 1.05 to 1.2 for large headings.
- Letter spacing slightly tight on large type, about `-0.02em`. None on body text.

**Lines.** 45 to 75 characters. A text column of about `40rem` does it. Use `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs.

**Details.** Curly quotes and apostrophes in the page text. `font-variant-numeric: tabular-nums` on clocks and columns of figures. `overflow-wrap: anywhere` on anything that may hold a long email or address.

**Hierarchy.** Show what matters with size, weight and space. Boxes and color come last.

## Color

**Five names are enough.**

```css
:root {
  color-scheme: light dark;
  --accent: /* their color, dark enough to read on light paper */;
  --paper: color-mix(in srgb, var(--accent) 3%, #fff);
  --ink: #1c1c1c;
  --soft: #595959;
  --line: color-mix(in srgb, var(--ink) 16%, var(--paper));
}
@media (prefers-color-scheme: dark) {
  :root {
    --accent: /* the same color, light enough to read on dark paper */;
    --paper: color-mix(in srgb, var(--accent) 4%, #0b0b0c);
    --ink: #ececec;
    --soft: #a9a9a9;
  }
}
```

- **One accent**, from their world. The teal of their scrubs, the orange of a trail sign, the green of a chalkboard. Write the reason in a comment beside it.
- **Two values for the accent.** A darker one for light paper and a lighter one for dark paper. One value rarely passes on both.
- **Paper is not pure white and ink is not pure black.** Tint the paper with a few percent of the accent.
- **Measure contrast.** Body text at least 4.5 to 1. Large text, lines that matter and focus outlines at least 3 to 1. Work the numbers out for both light and dark. Don't judge by eye.
- **Color is never the only signal.** Links are underlined.
- **Dark is designed, not flipped.** Shadows don't show on dark paper, so use a line. Photos keep their own brightness.
- Add `<meta name="theme-color">` for light and for dark so the browser's own bars match the paper.

## Layout

**Phone first.** Build at 320 wide in one column, with at least `1.25rem` at each side. Then let it widen. Look at 320, 390, 768, 1280 and 1600.

**One left edge.** Headings, text and lists start on the same line down the page.

**A short set of spaces.** Pick steps such as 0.25, 0.5, 1, 1.5, 2.5, 4 and 6 rem and use only those. Put more space between groups than inside them, so things that belong together sit together.

**Wide screens.** Decide what the extra room is for. A margin, a second column for a photo or notes, or a larger picture. Text lines stay within 75 characters at any width.

**No sideways scrolling.** Give flexible children `min-width: 0`, let rows wrap, and check that the page is never wider than the screen.

**Things to press.** At least 44 by 44 pixels, with space between them.

**Full height.** Use `100dvh` where you'd use `100vh`, so phone browser bars don't cut the page.

**The first screen on a phone** shows their name and the line that passes the swap test, without scrolling.

**Print.** Add a small `@media print` block. Black text on white, no backgrounds, moving parts hidden, items not split across pages, and the address shown after each link.

```css
@media print {
  body { background: #fff; color: #000; }
  canvas, button { display: none; }
  li, section { break-inside: avoid; }
  a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 0.85em; }
}
```
