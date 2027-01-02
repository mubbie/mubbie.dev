// ─── What I've written for Lena's blog ───
//
// Lena's blog has no feed, so each of my posts there is added here by hand. They sit among the
// Substack ones by date everywhere posts are listed: the home page, the terminal, /plan and mubbie.md.

/** @type {Post[]} */
const LENA_POSTS = [
  {
    title: 'Hand it in anyway',
    slug: 'hand-it-in-anyway',
    canonical_url: 'https://lena.africa/now/post/hand-it-in-anyway',
    post_date: '2027-01-01T08:00:00.000Z', // January 1, as the post says, in Seattle too
    wordcount: 6000, // a 24 minute read there
  },
];

// Newest first. On a tie the Substack post stays ahead
export const withLena = (/** @type {Post[]} */ posts) =>
  [...posts, ...LENA_POSTS].sort((a, b) => Date.parse(b.post_date) - Date.parse(a.post_date));
