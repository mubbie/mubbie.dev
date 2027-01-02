// ─── What the server's functions are given, for the checker (npm run check) ───
//
// Nothing here runs or is deployed. tsc reads it along with the notes above the functions, and says when
// one file sends something the next one doesn't expect.
//
// What comes from outside (Substack, wttr.in, Cal.com, a visitor) is unknown until the code has looked at it.

// The bindings and vars in wrangler.jsonc, and the secrets set in Cloudflare. Only the files are always
// there. The code has to manage without any of the others
interface Env {
  ASSETS: Fetcher;
  POSTS_CACHE?: KVNamespace;
  GUESTBOOK?: DurableObjectNamespace<Store>;
  GUESTBOOK_EMAIL?: SendEmail;
  AI?: Ai;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
  GUESTBOOK_SALT?: string;
  NOTIFY_FROM?: string;
  NOTIFY_TO?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ADMIN_TOKEN?: string;
  REFRESH_TOKEN?: string;
  GITHUB_APP?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GITHUB_PRIVATE_KEY?: string;
  // Only the tests set these, to stand in for GitHub
  GITHUB_HOST?: string;
  GITHUB_API?: string;
  GITHUB_BROWSER_API?: string;
}

type With<Names extends keyof Env> = Env & Required<Pick<Env, Names>>;
// Once isOpen() in guestbook.js or github.js has said yes
type GuestbookEnv = With<'GUESTBOOK' | 'GUESTBOOK_SALT' | 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET'>;
type GithubEnv = With<'GITHUB_APP' | 'GITHUB_CLIENT_ID' | 'GITHUB_CLIENT_SECRET' | 'GITHUB_PRIVATE_KEY'>;

// All the code uses of Cloudflare's ExecutionContext
type Ctx = Pick<ExecutionContext, 'waitUntil'>;

// A guestbook note as it's stored
interface Note {
  id: string;
  name: string;
  message: string;
  createdAt: string;
  visitor: string;
  flag?: string;
  aiChecked?: boolean;
  rejectedFor?: string;
  rejectedAt?: number;
}
// The piles: pending, approved and rejected
type Pile = 'p' | 'a' | 'r';
// A visitor's two hashes, the current one first
type Visitors = string[];
// What the guestbook's Durable Object can be asked
type Store = import('./guestbook-do.js').Guestbook;

// A post as /api/posts sends it
interface Post {
  title: string;
  slug: string;
  canonical_url: string;
  post_date: string;
  wordcount?: unknown;
}
