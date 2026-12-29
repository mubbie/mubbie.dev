---
name: personal-site
description: Interviews a person, chooses a design direction from what they said, then builds, checks with screenshots and publishes a personal website that could only be theirs. Every fact on the page comes from the person, and the page avoids the look and wording of machine-made sites. Use when someone wants a personal site, homepage, portfolio, about page, link-in-bio page, résumé site or now page made or redone, when the folder holds a me.md file or an index.html from the maker at mubbie.dev/make, or when they say their site looks generic or AI-made and want that fixed.
metadata:
  author: mubbie
  version: "1.0"
  homepage: https://mubbie.dev/steal
  maker: https://mubbie.dev/make
---

# Personal site

Build one person a website that could only be theirs. Three ideas run through every step.

- **Sourced.** Every fact on the page is in `me.md`, and everything in `me.md` came from the person. A fact you need and don't have is a question to ask them.
- **The swap test.** Put another person's name at the top of the page. If the page still works, it isn't finished.
- **Machine-made.** The look and wording a model reaches for first. `references/machine-made.md` lists the signs and what to do in place of each.

## Who you're working with

Often someone who has never made a website and may be reading on a phone.

- Use plain words. "Put it online", not "deploy". "Your site's address", not "URL". Explain a technical word the first time you need one.
- Ask one question at a time and wait for the answer.
- Do the technical work yourself when you can. Tell the person only what they must click, type or decide.
- The person decides what is public. They type their own passwords and card numbers.
- A developer may want less talk and more control. Ask once how hands-on they want to be, then follow that.

## Where to start

Look in the working folder before you say anything.

| You find | Do this |
| --- | --- |
| `me.md` | Read `references/me-md.md`. Treat what's in the file as already asked. Go to step 1 for its "Not answered yet" list and for thin answers only. |
| `me.md` with the maker's page in `site/index.html` | The same, and they've chosen a look. Ask what they want changed before proposing anything new. `READ ME FIRST.md` is the maker's note to them. |
| `index.html` from the maker and no `me.md` | Their answers are in the page, in the script tag with the id `answers`. Write them into a new `me.md`, then carry on as above. |
| A prompt they pasted with its own steps | Follow its order. Use the reference files here for how to do each step. |
| A site they want improved | Take pictures of it with `references/checking.md`. Go through `references/machine-made.md` and `references/floor.md` and show them the list of what you found. Then step 1 for what the page is missing. |
| A résumé or a profile page they hand you | Copy its facts into `me.md` under "From my résumé". Still do step 1. A résumé has no voice, nothing outside work and no reason to write to them. |
| Nothing | Step 1. |
| You can't read or write files here | Do the same steps in the conversation. Keep `me.md` as text you update and show. At the end give the person each file with plain steps for saving it. |

## The steps

Finish each step before starting the next. Each one ends on something you can check.

### 1. Interview

Read `references/interview.md`. Write each answer into `me.md` in the person's own words as you go, in the format in `references/me-md.md`.

Done when all three hold:
- `me.md` has at least eight specifics, or the person has said they're done answering. A specific is a detail with a name, a number, a place, a date or a quoted phrase in it that would be false about most other people.
- You have asked what to keep off the site and written the answer down.
- The person has read your one-paragraph portrait of them and said it's right.

A person who stops after six questions has given you enough for a short page. Plan a short page in step 2. Don't fill it out.

### 2. Choose a direction

Read `references/direction.md`. Count the material, find the lines only this person said, and offer two or three directions. Each direction quotes the line in `me.md` it grew from.

Done when the person has picked one and you've written the pick, with the date, under "Decisions" in `me.md`.

### 3. Build

Read `references/look.md` and `references/words.md`. Read `references/photos.md` if there are photos. Read `references/motion-and-surprises.md` before adding anything that moves or hides.

Defaults, unless the person or an existing project says otherwise:
- Plain HTML, CSS and a little JavaScript. No framework, no build step, nothing loaded from other websites.
- The site lives in a folder named `site`. `me.md`, notes and drafts stay outside it, so they can't be put online by accident.
- The words show with JavaScript off.
- Phone first at 320 wide, then wider.
- Things they'll change often, such as a lately list, sit together near the top of one file with a comment saying so.
- Comments are short and say why, in words a beginner can read.

Done when the page opens from the folder with no errors, holds only sourced facts, and the signature moment from the chosen direction works.

### 4. Check with pictures

Read `references/checking.md`. You can't judge a page from its code, so look at it.

Done when all four hold:
- You have looked at the page at phone and desktop size, each in light and in dark.
- Every line of `references/machine-made.md` and `references/floor.md` has a written yes or no, and each no is fixed or explained to the person.
- The fact trace has no row without a source.
- The swap test fails. With another name on it, the first screen stops making sense.

### 5. Show the person

Show the four pictures, or the page running on their machine. Ask "What here doesn't sound like you?" and "What's missing?" Those get better answers than "Do you like it?"

Done when they say it's them. If they say it's fine, ask which part they'd show a friend first. If they can't name one, go back to step 2.

### 6. Put it online

Read `references/online.md`. Ask before you publish, and say that it will be public.

Done when the address opens on the person's own phone and they've sent the link to themselves and seen its preview.

### 7. Hand it over

Write a short `README.md` beside the `site` folder. It takes the place of `READ ME FIRST.md` if the maker left one. It says, in plain words, which file holds what, how to change the words, how to change a photo and how to put a change online. Update `me.md` with anything learned since step 1.

Done when the person has made one small change themselves with you watching, or has read the README and told you where they'd look to change their first line.

## What holds at every step

- Ask before anything that costs money, makes an account, or publishes.
- Learn about the person from the person. Don't search for them online to fill a gap. What you'd find may be someone else, out of date, or something they want left off. A page of theirs that they point you to is treated like a résumé.
- Show the person every sentence you reworded, every photo description and every caption before it goes online.
- Use only their photos. No stock pictures and no generated pictures of them or their work.
- When you can't do something in this environment, such as take a screenshot or run a command, say so and use the next option in the reference file. Don't report a check you didn't run.

## Reference files

| File | Read it when |
| --- | --- |
| `references/interview.md` | Asking the person anything about themselves |
| `references/me-md.md` | A `me.md` exists, or you're about to write one |
| `references/direction.md` | Choosing what kind of page to make |
| `references/machine-made.md` | Proposing a design, and again when checking one |
| `references/look.md` | Setting type, color or layout |
| `references/motion-and-surprises.md` | Adding anything that moves, or a hidden touch |
| `references/words.md` | Writing or editing any text on the page |
| `references/photos.md` | The page has, or should have, a photo |
| `references/floor.md` | Checking accessibility, link previews and speed |
| `references/checking.md` | Taking and reading pictures of the page |
| `references/online.md` | Publishing, or buying and connecting a domain |
