# Putting it online, and a domain

Publishing makes the page public. Ask before you do it, and say so in those words.

## Before

- Steps 4 and 5 are done. The person has said the page is them.
- Only the `site` folder is going up. `me.md`, the pictures in `shots`, notes and drafts stay behind. Open the folder and look.
- Everything under "Keep off the site" is absent, in the page and in file names.

## Where to host

A personal site is a folder of files, and several companies host that for free. Choose by what the person already has.

| The person | Use | How it goes |
| --- | --- | --- |
| Has no accounts and doesn't code | Cloudflare Drop, at `https://cloudflare.com/drop` | They drag the `site` folder, or a single `.html` file, onto the page and get an address. They make a free account within the hour, or the site goes away. Vercel Drop, at `https://vercel.com/drop`, works the same way, and so does Netlify Drop, at `https://app.netlify.com/drop`, with a folder |
| Has a GitHub account, or wants the code kept with its history | GitHub Pages | The files go in a repository, and Pages is turned on in its settings. See below |
| Likes handmade sites, or wants to edit the page in the browser | Neocities, at `https://neocities.org` | They make a free account and upload what's inside the `site` folder, with `index.html` over the one that's there |
| Works in a terminal | Vercel or Surge | From the folder above `site`, run `npx vercel site` or `npx surge site`. Both ask them to sign in |
| Already pays for hosting, or has a server | What they have | Upload what's inside the `site` folder to its public folder |
| Has, or wants, a domain at Cloudflare | Cloudflare Workers | From the folder above `site`, run `npx wrangler deploy site --name their-site --compatibility-date` with today's date. It asks them to sign in the first time |

Three cautions.

- **Hosting screens change.** Read the host's current help page before you give click-by-click steps, and never guess at the name of a button.
- **A free GitHub Pages site needs a public repository.** Everything in it can be read by anyone. Keep `me.md` out of it. Put the `site` folder's contents in the repository, or add `me.md` to `.gitignore` before the first commit.
- **Accounts belong to the person.** They sign up with their own email and choose their own password. You don't create an account in their name or hold their password.

### GitHub, with `gh`

If `gh auth status` says they're signed in, and they've said yes to a public repository, run this inside `site`. A repository named `USERNAME.github.io`, all lowercase, serves at `https://USERNAME.github.io`. Any other name serves at `https://USERNAME.github.io/NAME/`.

```
git init -b main && git add . && git commit -m "My site"
gh repo create USERNAME.github.io --public --source=. --push
gh api -X POST 'repos/{owner}/{repo}/pages' -f 'source[branch]=main' -f 'source[path]=/'
```

If they already have a repository by that name, stop and look at what's in it. Never push over it. The first time can take ten minutes. After that, a change is `git commit` and `git push`.

### GitHub, in the browser

1. Make a public repository at `https://github.com/new`, named as above.
2. Upload everything inside `site`.
3. In the repository, open Settings, then Pages. Under Build and deployment choose Deploy from a branch, pick `main` and `/ (root)`, and save.

If you can run commands and they're signed in, do the upload yourself and tell them what you did. If you can't, walk them through it one click at a time and wait after each.

## A domain

The free address the host gives works and can be shared. A domain such as `rosadelgado.com` is optional. It costs money every year and is the one part of a site worth owning for good.

**Choosing the name**
- Their own name if it's free. First and last, no hyphens.
- `.com` if they can get it. Otherwise `.me`, `.dev`, or their country's ending.
- Say it aloud. If it has to be spelled out, look for another.
- Check that it's free at the place they'll buy it. Never tell them a name is available without checking.

**Buying it**
- Expect roughly ten to twenty dollars a year for the common endings. Look at the price to renew, since some sellers make the first year cheap and the second dear.
- Cloudflare Registrar sells domains at the price it pays, with no markup, and suits a site hosted at Cloudflare. Porkbun and Namecheap are also well regarded. Check current prices on the day.
- The person buys it. They type the card number, in their own account, under their own name and email. Then it belongs to them and not to you or a friend.
- Have them turn on automatic renewal and two-step sign-in. A domain that lapses can be taken by someone else.
- Their home address should be hidden from the public record. Good sellers do this free. Check that it's on.

**Connecting it**
1. In the host, add the domain. The host shows one or two records to create.
2. Where the domain was bought, create those records exactly as shown.
3. Wait. It takes from a few minutes to a few hours.
4. The host adds the padlock by itself. Check that the address opens with `https://`.
5. Check both the plain name and the one starting with `www`. One should send visitors to the other.

## After it's up

- Put the final address into `og:url`, `og:image` and the canonical link, as full `https://` addresses, and upload again. See `references/floor.md`.
- Have the person open it on their own phone.
- Have them send the link to themselves in a message and look at the preview card. Apps keep old cards for a while, so a card that's wrong after a fix may only be stale.
- Have them send it to one friend. What the friend says back is the best check there is.
- Write the address and the date under "Decisions" in `me.md`.

## Keeping it alive

- In `README.md`, say how to change the words and put the change online, in the fewest steps their host allows.
- Ask how often they'll really update. For "almost never", take out anything that goes stale, such as a lately list, or put a date beside it.
- No counters or trackers by default. If they want to know how many people visit, look for a count built into their host that sets no cookies, and tell them what it records.
- Mail at their domain, such as `hello@rosadelgado.com`, is a separate thing. Most places that sell domains can forward it to the mailbox they already use. Offer it and set it up only if they want it.
