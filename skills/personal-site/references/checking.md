# Checking with pictures

Code that reads well can still make a page that looks wrong. Take pictures and look at them, the way the person will.

## Take the pictures

Use the first option that works where you are. Save pictures in a `shots` folder outside `site`.

1. **Your agent's own browser or screenshot tool**, if it has one. Set the window size, load the page, take a full-page picture.
2. **Playwright**, if it's installed. Installing its browsers is a large download, so ask the person first.
   ```
   npx playwright screenshot --viewport-size "390,844" --full-page site/index.html shots/phone-light.png
   npx playwright screenshot --viewport-size "390,844" --full-page --color-scheme dark site/index.html shots/phone-dark.png
   npx playwright screenshot --viewport-size "1280,800" --full-page site/index.html shots/desk-light.png
   npx playwright screenshot --viewport-size "1280,800" --full-page --color-scheme dark site/index.html shots/desk-dark.png
   ```
   Use a `file://` address or a local address in place of the path if your version needs one.
3. **Chrome or Edge already on the machine**, run with no window. `--headless --screenshot=shots/phone.png --window-size=390,844` followed by the page's address. This takes the first screen only.
4. **Ask the person.** "Open the file on your phone and on your computer and send me a picture of each." Slower, and it shows you their real devices.

A site of one file opens straight from the folder. A site with several files may need a small local server, such as `python3 -m http.server 8000 --directory site`. Stop the server when you're done.

**The set**

| Picture | Size | Why |
| --- | --- | --- |
| Phone, light and dark | 390 by 844 | How most visitors will see it |
| Desktop, light and dark | 1280 by 800 | The other common view |
| Narrow | 320 wide | The smallest phone still in use |
| Wide | 1600 wide | Where pages stretch or float |
| Large text | 640 wide | The same layout as a desktop at 200% zoom |

If you can't take pictures at all, say so to the person plainly. Ask them for pictures, and don't report this step as done until you've looked at some.

## Look at each picture

Open every picture and write an answer to each question. "Looks fine" is not an answer.

1. Cover the name. Whose page is this? What on the first screen says so?
2. What does the eye land on first? Is that the most important thing?
3. Is anything cut off, overlapping, touching an edge, or wider than the screen?
4. Is there one left edge, or do things start at several places?
5. Are the spaces regular, with more room between groups than inside them?
6. Is any text too small, too faint, or in lines too long to read?
7. Is a single word left alone on the last line of a heading?
8. In dark, does anything glow, vanish, or sit in a white box?
9. Is the photo cropped so the subject is whole?
10. At 1600 wide, does the page fill the room on purpose?
11. Which rows of `references/machine-made.md` does this picture match?

## Measure what a picture can't show

Where you can run script in the page, measure. Where you can't, say that you couldn't.

- **Sideways scroll.** `document.documentElement.scrollWidth > innerWidth` should be false at every width.
- **Errors.** The browser console is empty.
- **Size of things to press.** The width and height of every link and button.
- **Contrast.** Work out the ratio for each pair of text and background colors, in light and dark.
- **Keyboard.** Press Tab through the page and write down the order.
- **JavaScript off.** Load the page with scripts blocked and confirm the words are there.
- **Reduced motion.** Take one picture with reduced motion turned on.
- **Print.** Save the page as a PDF and look at it.

Then go through `references/floor.md` line by line.

## The fact trace

Make a table of every statement on the page, including the page title, the description, photo descriptions and anything a surprise reveals.

| On the page | From `me.md` | The person's words |
| --- | --- | --- |
| "Eleven years on nights" | My days | "Eleven years now." |

A row with nothing in the second column is not sourced. Cut it, or ask the person and add their answer to `me.md`. Then read "Keep off the site" and confirm none of it appears anywhere, file names included.

## Fix, then look again

Fix what you found and take the set again. Put new and old side by side so a fix in one place doesn't break another. Two or three rounds is usual. Show the person the last four pictures.
