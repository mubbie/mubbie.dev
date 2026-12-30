# The floor

What every page passes before it goes online, whatever it looks like. Write yes or no beside each line. `references/checking.md` says how to test them.

## Everyone can use it

**Structure**
- [ ] `<html lang="...">` matches the language of the words.
- [ ] One `h1`. Headings go down in order with no level skipped.
- [ ] The content sits in `main`. A group of links is a `nav` with a name. Lists are lists.
- [ ] A link goes somewhere and is an `a`. A control does something and is a `button`.

**Keyboard**
- [ ] The Tab key reaches every link and control, in reading order, and nothing traps it.
- [ ] The item in focus has a clear outline at least 2 pixels thick, at 3 to 1 against what's behind it.
- [ ] Every surprise and every moving part can be worked from the keyboard.

**Seeing and reading**
- [ ] Body text is at least 4.5 to 1 against its background, in light and in dark. Large text and lines that matter are at least 3 to 1.
- [ ] Nothing is shown by color alone. Links are underlined.
- [ ] At 200% text size nothing is cut off, hidden or overlapping.
- [ ] At 320 pixels wide the page scrolls one way only.
- [ ] Things to press are at least 44 by 44 pixels.

**Hearing it read**
- [ ] Every photo has a description the person wrote or approved. Decoration has `alt=""` or `aria-hidden="true"`.
- [ ] A change with no reload, such as "Copied", is announced with `role="status"`.
- [ ] Dates and times use `time`.

**Motion**
- [ ] With reduced motion turned on, nothing travels, and nothing is lost.
- [ ] Anything that moves by itself for more than five seconds can be paused.

**Without the extras**
- [ ] With JavaScript off, every word is still there.
- [ ] It prints as black text on white with the links readable.

An automatic checker such as axe finds some of these and misses most of the rest. Run one if you have it, then do the keyboard pass and read the page's accessibility tree yourself.

## The link looks right when shared

When the address is pasted into a message, the app shows a card. Without these tags the card is blank or wrong. Rosa is a made-up person. Every value comes from the real person's `me.md`.

```html
<title>Rosa Delgado</title>
<meta name="description" content="I keep six people alive at a time, nights, in Tucson.">
<link rel="canonical" href="https://rosadelgado.com/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://rosadelgado.com/">
<meta property="og:title" content="Rosa Delgado">
<meta property="og:description" content="I keep six people alive at a time, nights, in Tucson.">
<meta property="og:image" content="https://rosadelgado.com/card.png">
<meta property="og:image:alt" content="Rosa Delgado, in white letters on teal">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

- [ ] The title is their name. The description is their sentence, within about 155 characters.
- [ ] `og:image` is a PNG or JPEG, 1200 by 630, under 300 kilobytes, at a full `https://` address. It can't be an SVG, a path like `/card.png`, or data placed inline.
- [ ] The card image is made for the job. Their name and one line in the site's own type and color, large enough to read at thumbnail size. Take it as a picture of a small page built for the purpose.
- [ ] The full addresses are filled in after the site has its final address, in `references/online.md`.
- [ ] The icon is theirs. An initial, or an object from their life. The Apple icon is a 180 by 180 PNG.
- [ ] You asked whether they want to be found by search. If not, add `<meta name="robots" content="noindex">`.

## It's fast

- [ ] Nothing loads from another website unless the person asked for it. No trackers, counters or font services.
- [ ] The first load is under about 500 kilobytes with photos, and under 100 without.
- [ ] No script holds up the words. Scripts sit at the end of the page or use `defer` or `type="module"`.
- [ ] Every image has `width` and `height`, so nothing jumps while loading.
- [ ] Moving parts stop when the tab is hidden or they're off screen.
- [ ] If you can measure, the largest thing on the first screen shows within 2.5 seconds on a phone, the page shifts less than 0.1, and a press answers within 200 milliseconds. If you can't measure, list every file with its size and the number of requests, and report that.
