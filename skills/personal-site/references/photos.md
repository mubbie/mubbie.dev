# Photos

## Whose photos

- Only photos the person gives you, of them or of things that are theirs.
- No stock photos. No generated pictures of the person, their work or their life. A page with no pictures is better than a page with a false one.
- Ask about other people in a photo. Have they said yes? Ask twice about children.
- If someone else took it, ask who, and credit them where the person wants.
- Ask for the original file. A screenshot or a copy saved from a social app is small and already squeezed.

A photo of the person is optional. Their hands at work, their desk, their dog, or the thing they made often says more.

## Describing a photo

Every photo needs a line for people who can't see it, in the `alt` attribute.

- If you can view the image, write one plain line of what you see and ask the person to correct it. You can't know who is in it, where it is or when, so ask.
- If you can't view it, ask them. "What's in this photo, in one line?"
- Use their words. Record the line in `me.md` as the photo's `alt`.
- A picture that is only decoration gets `alt=""`.

## Preparing the file

1. **Turn it upright and remove the hidden data.** Phone photos carry the place and time they were taken. Remove that before the file goes online, then check it's gone. See what tools the machine has. With ImageMagick, `magick in.jpg -auto-orient -strip out.jpg`. With exiftool, `exiftool -all= -tagsfromfile @ -orientation -overwrite_original file.jpg`, which keeps the photo the right way up. `scripts/draft.mjs` does it to every photo it copies, but not to the originals. A resize alone may keep the location, so check the output with `exiftool file.jpg | grep -i gps` or a similar command. If you have none of these tools, tell the person and ask them to export a copy with location turned off.
2. **Resize.** Twice the width it will show at, and no more. About 1600 pixels wide for a photo that spans the page, about 800 for a portrait beside text.
3. **Save small.** WebP at quality 75 to 80, or JPEG at 80. Aim for under 200 kilobytes each. Give the file a plain name such as `summit.webp`, and check the name against "Keep off the site".

## In the page

```html
<img src="photos/summit.webp" alt="Rosa and her dog at the top of Mount Lemmon. The dog is lying down."
     width="800" height="1000" loading="lazy" decoding="async">
```

- Always set `width` and `height` to the file's real size, so the page doesn't jump as the photo loads.
- A photo on the first screen loads at once. Leave off `loading="lazy"` and add `fetchpriority="high"`. Photos further down load lazily.
- For a photo shown wider than about 600 pixels, offer two sizes with `srcset` and `sizes`.

## Cropping and treatment

- Keep the photo's real shape when you can. A frame cut through the middle of a wide photo loses the subject.
- When a crop is needed, ask where the subject sits and set `object-position` to match.
- Leave the photo as taken. No tint to match the accent color, no filter.
- No words inside images. Words go in the page, where they can be read aloud, resized and translated.
- Large and uncropped beats framed and small. A caption in their words and the year is treatment enough.
- In dark mode the photo keeps its brightness. A thin line around it stops dark edges melting into the paper.
