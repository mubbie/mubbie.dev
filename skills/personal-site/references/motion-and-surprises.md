# Motion and small surprises

## Motion

A page that doesn't move is fine. Add movement only for one of three jobs.

1. **It answers a touch.** A button that says "Copied". A photo that lifts when pressed.
2. **It explains a change.** Something opens from where it was pressed.
3. **It is the signature moment** chosen in `references/direction.md`. One per page.

Rules for whatever you add:

- Short. 150 to 250 milliseconds for small things, up to 500 for a large one. Ease out.
- Move with `transform` and `opacity`, which stay smooth on old phones.
- Under `prefers-reduced-motion: reduce`, swap movement for an instant change or a short fade. The visitor still gets the result, only without the travel.
- Anything that moves by itself for more than five seconds needs a way to pause, or must change so slowly that it reads as a still picture. A sky that redraws once a minute is a still picture.
- Stop drawing when the tab is hidden or the moving part is off screen.
- Scrolling belongs to the visitor. The page never takes it over. No sound plays by itself.

## Small surprises

A surprise is a small thing on the page that a visitor may find and that could only be on this person's site. It is why people send a page to a friend.

**Each surprise must be all of these.**

- **Sourced.** It comes from a line in `me.md`. Write the line in a comment beside the code.
- **Unexplained.** No "click me", no hint. People find it or they don't.
- **Harmless if missed.** Nothing a visitor needs is behind it.
- **Reachable.** It works by touch and by keyboard. The thing you press is a real `button`, with a name a screen reader can say.
- **Honest.** It never shows a fact the person didn't give.
- **Quiet under reduced motion.** It still happens, without the movement.
- **Rare.** One or two on a page. Ten is a toy.

The test is whether a friend of theirs would laugh and say "that's so you".

**Shapes a surprise can take.** Each still needs a line from `me.md` to hang on.

| Shape | Needs from the person |
| --- | --- |
| A hello that changes each time it's pressed | More than one way they say hi |
| The time where they are, written as a sentence | Their city |
| A sky or view that follows their real time of day | Their city and what's out their window |
| A word in a sentence that shows a picture when pressed | A photo of that thing |
| A photo that turns over to show what's written on the back | A caption in their words |
| A copy button for their email that answers the way they talk | A phrase of theirs |
| A signature that writes itself | Their own signature, drawn by them |
| A word that does something when typed anywhere on the page | A word that matters to them |
| A printed version that comes out as a recipe card, a setlist or a score sheet | Something they make that has that shape |
| A line that changes with the day of the week | A habit with a day, such as bread on Sundays |
| A page for a wrong address that tells their joke | A joke of theirs |

Choose the shape after the hook. A night nurse's page going dark when it's dark in her city comes from her saying she works nights. The same sky on an accountant's page, with no reason, is decoration.
