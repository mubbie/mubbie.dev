// ─── Terminal command data & definitions ───

// ─── Files (the directories themselves live in fs.js) ───

export const FILES = {
  '/dev/secrets.txt': 'red dead redemption 2 is the greatest game ever made. uncharted 4 is a close second',
  '/dev/fuel': 'lots of protein, sparkling ice && gym training sessions',
  '/dev/goals': 'ironman  pilot-license  startup  (marathon done ✓)',
  '/dev/mood': 'counting down to the vancouver ride in august',
  '/dev/about.txt': 'software engineer. based in seattle.',
  '/dev/editor': 'emacs. obviously.',
  'about': 'mubbie idoko. software engineer at microsoft security in seattle. I build software to catch cyberattacks. after hours, I write, train and help build lena, which keeps schools running on weak internet and gives teachers an AI agent. ran my first marathon in november. in august I’m biking from seattle to vancouver.',
  'resume.md': 'mubbie idoko\nsoftware engineer 2, microsoft security, seattle\n\nnow · microsoft sentinel graph, since 2024\n- designed dynamic expressions (data pipelines from config alone, ~470B records a day)\n- cut build times from 2h to 47m\n- automated response now covers 96% of incidents\n\nbefore\n- microsoft purview analytical store, 2023 to 2024\n- internships at lyft level 5 and microsoft security\n\non the side\n- lena, learning on weak internet in 3 schools, ~350 students\n- gx and officecat, open source\n\nschool · dartmouth, B.E. computer engineering, high honors\n\nfor the full one, run open resume',
  'about.txt': 'mubbie idoko. software engineer at microsoft security in seattle. I build software to catch cyberattacks. after hours, I write, train and help build lena, which keeps schools running on weak internet and gives teachers an AI agent. ran my first marathon in november. in august I’m biking from seattle to vancouver.',
};

// The projects on the home page, with the same one-liners
export const PROJECTS = [
  { name: 'lena', line: 'Keeps schools learning on a weak connection. AI grades, teachers decide.', href: 'https://lena.africa' },
  { name: 'gx', line: 'Undo a Git mistake. Then undo the undo.', href: 'https://github.com/mubbie/gx-cli', docs: 'https://gx.mubbie.dev' },
  { name: 'officecat', line: 'Read a Word doc without leaving the terminal.', href: 'https://github.com/mubbie/officecat' },
  { name: 'portctl', line: 'Find out who\'s hogging port 3000.', href: 'https://github.com/mubbie/portctl' },
  { name: 'chaos-pong', line: 'Pong with friends and very few rules.', href: 'https://github.com/mubbie/chaos-pong' },
];

export const OPENABLES = [
  ...PROJECTS.map(({ name, href }) => ({ name, href })),
  { name: 'sorcery', href: 'https://sorcery.lol' },
  { name: 'github', href: 'https://github.com/mubbie' },
  { name: 'substack', href: 'https://notebook.mubbie.dev' },
  { name: 'notebook', href: 'https://notebook.mubbie.dev' },
  { name: 'lena-blog', href: 'https://lena.africa/now' },
  { name: 'linkedin', href: 'https://www.linkedin.com/in/mubarak-idoko' },
  { name: 'x', href: 'https://x.com/imubbiee' },
  { name: 'twitter', href: 'https://x.com/imubbiee' },
  { name: 'instagram', href: 'https://www.instagram.com/mubbiee' },
  { name: 'threads', href: 'https://www.threads.com/@mubbiee' },
  { name: 'strava', href: 'https://strava.app.link/ySjT1gEwn2b' },
  { name: 'hangouters', href: 'https://chat.whatsapp.com/JDZW4Em5UyJEd7RS4leUNd' },
  { name: 'resume', href: '/resume' },
];

// ─── 8-ball responses ───

export const EIGHT_BALL_RESPONSES = [
  'it is certain.',
  'without a doubt.',
  'you may rely on it.',
  'yes, definitely.',
  'as I see it, yes.',
  'most likely.',
  'outlook good.',
  'signs point to yes.',
  'reply hazy, try again.',
  'ask again later.',
  'better not tell you now.',
  'cannot predict now.',
  'concentrate and ask again.',
  'don\'t count on it.',
  'my reply is no.',
  'my sources say no.',
  'outlook not so good.',
  'very doubtful.',
];

// ─── Neofetch output lines ───

export const NEOFETCH_LINES = [
  'mubbie.dev',
  '├── os: human 1.0',
  '├── shell: sparkling-ice-fueled',
  '├── uptime: since \'00',
  '├── location: seattle, wa',
  '├── role: software engineer at microsoft security',
  '└── status: training to bike to vancouver',
];

// ─── Command registry ───
// Every command's name, aliases and help text. A new command needs an entry here
// and a handler in commands/, in the file for its theme.

export const COMMAND_DEFS = [
  { name: 'help',     aliases: ['?'],                   usage: 'help',               help: 'show this list' },
  { name: 'ls',       aliases: ['ll', 'la'],            usage: 'ls [-l] [path]',     help: 'list what\'s here, or in a path' },
  { name: 'cd',                                         usage: 'cd <dir>',           help: 'move to a section (cd .., cd -, cd ~)' },
  { name: 'cat',                                        usage: 'cat <file>',         help: 'read a file' },
  { name: 'open',                                       usage: 'open <name>',        help: 'open a project, link or post by name' },
  { name: 'about',                                      usage: 'about',              help: 'who I am, in a few lines' },
  { name: 'whoami',                                     usage: 'whoami',             help: 'who is this' },
  { name: 'theme',                                      usage: 'theme [mode]',       help: 'switch to dark, light or default' },
  { name: 'shortcuts',                                  usage: 'shortcuts [on|off]', help: 'turn the single-key shortcuts on or off' },
  { name: 'weather',                                    usage: 'weather',            help: 'seattle weather right now' },
  { name: 'sudo',                                       usage: 'sudo hire-me',       help: 'my résumé, the short version' },
  { name: 'matrix',   aliases: ['hack'],                usage: 'matrix',             help: 'take the red pill' },
  { name: 'cocktail', aliases: ['drink', 'sorcery'],   usage: 'cocktail',           help: 'conjure your next drink' },
  { name: 'echo',                                       usage: 'echo <text>',        help: 'repeat after me' },
  { name: 'date',                                       usage: 'date',               help: 'current date and time' },
  { name: 'pwd',                                        usage: 'pwd',                help: 'print working directory' },
  { name: 'repo',                                       usage: 'repo',               help: 'open the site repo' },
  { name: 'steal',                                      usage: 'steal',              help: 'take this site (legally)' },
  { name: 'clear',    aliases: ['c', 'cls'],            usage: 'clear',              help: 'clear the screen' },
  { name: 'claude',                                     usage: 'claude',             help: 'who helped build this' },
  { name: 'credits',                                    usage: 'credits',            help: 'who inspired this site' },
  { name: 'disclaimer',                                 usage: 'disclaimer',         help: 'whose opinions these are' },
  { name: 'history',                                    usage: 'history',            help: 'recent commands' },
  { name: 'receipt',                                    usage: 'receipt',            help: 'your visit, itemized' },
  { name: 'neofetch',                                   usage: 'neofetch',           help: 'system info' },
  { name: 'ping',                                       usage: 'ping',               help: 'pong' },
  { name: 'man',                                        usage: 'man <command>',      help: 'show manual for a command' },
  { name: 'uptime',                                     usage: 'uptime',             help: 'time since page load' },
  { name: 'curl',                                       usage: 'curl xkcd',         help: 'show an xkcd comic' },
  { name: 'grep',                                       usage: 'grep <term>',       help: 'search site content' },
  { name: 'hangout',  aliases: ['hang'],                usage: 'hangout',           help: 'roll a seattle hangout idea' },
  { name: 'popcorn',                                     usage: 'popcorn',           help: "what's poppin'" },
  { name: 'confetti',                                   usage: 'confetti',           help: 'for when something goes right' },
  { name: 'sky',                                        usage: 'sky [time]',         help: 'see seattle at another time of day' },
  { name: 'layers',                                     usage: 'layers',             help: 'pull the waterfront apart into its layers' },
  { name: 'ssh',                                        usage: 'ssh',               help: 'connect to a remote host' },
  { name: 'tree',                                       usage: 'tree [path]',       help: 'the whole site as a tree' },
  { name: 'env',      aliases: ['printenv'],            usage: 'env',               help: 'environment variables ($USER, $PWD, …)' },
  { name: 'which',    aliases: ['type'],                usage: 'which <command>',   help: 'where a command lives' },
  { name: 'cowsay',                                     usage: 'cowsay <text>',     help: 'a cow says what you type' },
  { name: 'emacs',                                      usage: 'emacs [file]',      help: 'the one true editor. M-x doctor inside' },
  { name: 'guestbook',                                  usage: 'guestbook [sign]',  help: 'read the guestbook, or sign it' },
  { name: 'make',                                       usage: 'make site',         help: 'make your own site, like this one' },
  { name: 'git',                                        usage: 'git log',            help: 'what changed on this site lately' },
  { name: 'project',                                    usage: 'project <name>',    help: 'what one of my projects does' },
  { name: 'read',                                       usage: 'read latest',       help: 'my newest post' },
  { name: 'race',                                       usage: 'race next',         help: 'my next race' },
  { name: 'favorite', aliases: ['fav'],                 usage: 'favorite [shelf]',  help: 'one of my favorite things' },
  { name: 'places',                                     usage: 'places spin',       help: 'spin the compass for a place to go' },
  { name: 'lena',                                       usage: 'lena',              help: 'what I build after hours' },
  // Pipe filters (documented in man pages; reachable via Tab)
  { name: 'head' },
  { name: 'tail' },
  { name: 'wc' },
  { name: 'sort' },
  { name: 'uniq' },
  { name: 'export' },
  { name: 'sl' },
  { name: 'officecat' },
  { name: 'vim',      aliases: ['vi'] },
  { name: 'nano' },
  { name: 'true' },
  { name: 'false' },
  // Hidden commands (no help text, so they stay out of the help table but still tab-complete)
  { name: 'rm' },
  { name: 'exit' },
  { name: 'quit',     aliases: ['q'] },
];

// ─── Man pages ───

export const MAN_PAGES = {
  help:     'Display a list of all available commands with brief descriptions.',
  ls:       'List directory contents. With no path, lists the current directory.\n\n  Paths:\n    ~, .        home directory (site sections)\n    ..          one level up\n    <section>   what\'s in a section (try ls lately or ls cycling)\n    /dev        hidden developer files\n\n  Options:\n    -l          long format\n    -a          include . and ..\n    -1          one entry per line\n\n  Aliases: ll, la',
  cd:       'Change directory. The prompt shows where you are, and the page scrolls there.\n\n  cd <section>   projects, writing, lately, races, bucketlist, connect\n  cd ..          up one level\n  cd -           back to the previous directory\n  cd ~ (or cd)   home\n  cd /dev        the hidden developer directory\n\n  Shortcuts work from anywhere: now, tools/uses, running, cycling, bucket.\n  cd running / cd cycling also open that year\'s race tab.',
  cat:      'Print a file. Paths are relative to where you are.\n\n  Try cat about.txt, cat bucketlist.md, cat /dev/secrets.txt\n  In ~/lately: cat reading, cat watching, …\n  Run ls or ls /dev to see what\'s there. Works in pipes: cat bucketlist.md | grep x',
  open:     'Open a project, social link, or post in a new tab.\n\n  Projects: lena, gx, officecat, portctl, chaos-pong, sorcery\n  Social: github, linkedin, x, twitter, instagram, threads, strava\n  Community: hangouters\n  Links: substack, notebook, lena-blog, resume\n  Special: open latest opens my newest notebook post\n\n  An exact name wins. If a name matches more than one link, open lists them.',
  about:    'Who I am, in a few lines. The same as cat about.txt.',
  whoami:   'Print the current user identity.',
  theme:    'Toggle or set the color theme.\n\n  theme          toggle between dark and light\n  theme dark     switch to dark mode\n  theme light    switch to light mode\n  theme default  follow your device again (aliases: system, auto)\n\n  The site remembers an explicit choice. Without one, or after theme default, it follows your device.',
  shortcuts: 'Turn the site\'s single-key shortcuts on or off. Handy if voice control or a stray key sets them off.\n\n  /        jump to the terminal\n  1 to 6   jump to a section on the home page\n\n  shortcuts       show whether they are on\n  shortcuts off   turn them off\n  shortcuts on    turn them back on\n\n  The site remembers your choice in this browser.',
  weather:  'Fetch current weather for Seattle via wttr.in.\n\n  Displays temperature (°F/°C), wind, and humidity.',
  sudo:     'Execute a command as superuser.\n\n  Try sudo hire-me',
  matrix:   'Enter the Matrix. Green rain falls.\n\n  Press Esc or tap anywhere to exit.\n  Alias: hack',
  coffee:   'Brew a virtual cup of coffee.\n\n  Alias: brew',
  cocktail: 'Conjure your next drink on sorcery.lol.\n\n  Usage:\n    cocktail                 show guide\n    cocktail random          surprise me\n    cocktail <shelf> <phial> choose your own\n\n  Shelves (how much you want to spend):\n    tavern      budget\n    merchant    mid-range\n    alchemist   premium\n    archmage    top-shelf\n\n  Phials (how you feel):\n    brooding        dark & smoky\n    celebratory     bubbly & bright\n    contemplative   smooth & mellow\n    amorous         sweet & romantic\n    courageous      bold & strong\n    weary           easy & comforting\n\n  Aliases: drink, sorcery',
  flip:     'Flip a fair coin. Heads or tails.\n\n  Alias: coin',
  '8ball':  'Ask the Magic 8-Ball a yes/no question.\n\n  Usage: 8ball <question>',
  random:   'Get a random fortune cookie message.\n\n  Alias: fortune',
  echo:     'Print text. Variables expand: echo $USER, echo $PWD, echo $?\n\n  Usage: echo <text>',
  date:     'Print the current date and time.',
  pwd:      'Print the current working directory. It follows cd.',
  repo:     'Open the mubbie.dev GitHub repository in a new tab.',
  steal:    'Take the code behind this site and use it, for free. Keep my name in the license.\n\n  My photos, drawings, writing, signature and résumé aren\'t part of it.\n  Opens the guide at mubbie.dev/steal, which has what to run, what to swap and\n  what to leave behind, and small parts you can copy one at a time.\n\n  For the code itself: repo',
  clear:    'Clear the screen. Your saved commands stay, and history -c deletes them.\n\n  Aliases: c, cls\n  Shortcut: Ctrl+L',
  claude:   'The AI that helped build this site.',
  credits:  'Who inspired this site, and where its maps come from.',
  disclaimer: 'Whose opinions these are.',
  history:  'Show recent commands. History is kept across visits in this browser.\n\n  history        list recent commands\n  history -c     delete saved commands\n\n  Expansion:\n    !!             rerun the last command (try sudo !!)\n    !n             rerun command number n\n    !prefix        rerun the latest command starting with prefix\n\n  Keys: up/down walk history, Ctrl+R searches it.',
  receipt:  'Prints your visit: the pages you opened, how long you stayed and what it cost.\n\n  It\'s counted in this tab only. Nothing is sent, and closing the tab forgets it.\n  Save it keeps a picture of the receipt on your device.',
  neofetch: 'Print system info as a tree.',
  ping:     'Send a ping. Receive a pong.',
  man:      'Show the manual page for a command.\n\n  Usage: man <command>',
  uptime:   'Show how long since the page was loaded.',
  curl:     'Fetch and display content from the web.\n\n  curl xkcd          today\'s xkcd comic\n  curl xkcd random   a random xkcd comic',
  hangout:  'Roll a random Seattle Hangouters activity.\n\n  Run it again for another one. To join: open hangouters\n  Alias: hang',
  popcorn:  'What\'s poppin\'\n\n  Pops popcorn across the terminal.',
  confetti: 'Throw confetti over the whole page.\n\n  It goes well at the end of a line: read latest && confetti',
  grep:     'Search. On its own it searches the whole site; in a pipe it filters lines.\n\n  grep <term>                 search projects, writing, tools, races, bucket list, …\n  … | grep [-i -v -c -n] <x>  keep lines containing x\n\n  In a pipe, grep uses smart case: lowercase matches any case, and a capital letter makes it exact.\n  Example: ls races | grep half | wc -l',
  tree:     'Print the site as a directory tree, from here or a given path.\n\n  Usage: tree [path]',
  env:      'Print environment variables. Set your own for this visit with export.\n\n  Try echo $USER, echo $PWD, echo $EDITOR\n  Alias: printenv',
  which:    'Show where a command lives, or what an alias points to.\n\n  Usage: which <command>\n  Alias: type',
  cowsay:   'A cow says your text. Reads from a pipe too.\n\n  Try cowsay hello, random | cowsay, whoami | cowsay',
  head:     'First lines of input (default 10).\n\n  Usage: … | head [-n N | -N]\n  Example: ls races | head -3',
  tail:     'Last lines of input (default 10).\n\n  Usage: … | tail [-n N | -N]',
  wc:       'Count lines, words, and characters.\n\n  Usage: … | wc [-l] [-w] [-c]\n  Example: ls races/cycling | wc -l',
  sort:     'Sort lines.\n\n  Usage: … | sort [-r] [-n] [-u]',
  uniq:     'Collapse repeated adjacent lines.\n\n  Usage: … | uniq [-c]',
  export:   'Set a variable for this visit.\n\n  Usage: export NAME=value, then echo $NAME',
  sky:      'Show the Seattle waterfront at another time of day. It follows Seattle time and weather on its own.\n\n  sky sunrise    (alias: dawn)\n  sky day        (alias: midday, noon)\n  sky sunset     (alias: dusk)\n  sky night\n  sky live       back to Seattle time (also: sky)\n\n  It goes back to Seattle time after 20 seconds. Tapping the skyline moves on to the next time of day.',
  layers:   'Pull the Seattle waterfront apart into its six painted layers, using the light and weather of right now.\n\n  Keys:\n    1 to 6      focus one layer (0 shows all)\n    Up / Down   step through the layers\n    Left / Right turn the stack (r resets)\n    S           stack them, or pull them apart\n    T           run the day on\n    Esc         stack back together and close',
  officecat: 'What officecat does. To get it, open officecat',
  sl:       'You meant ls. Here is a train anyway. Press Ctrl+C to stop it.',
  vim:      'Open vim. Getting out is your problem. Hint: :q\n\n  Alias: vi',
  emacs:    'Open Emacs. With no file you get *scratch*; with a file you get it read-only.\n\n  Keys (Meta is Alt, or Esc then the key):\n    C-x C-c        leave\n    C-x C-s        save (the filesystem is read-only, though)\n    M-x doctor     the built-in psychotherapist (RET twice to talk)\n    M-x butterfly  as seen in xkcd #378\n    C-a C-e C-n C-p C-f C-b C-k C-d   move and edit\n    C-g            quit whatever you started\n\n  On a phone, the chords are buttons at the bottom.',
  nano:     'A text editor. Opinions available on request.',
  true:     'Do nothing, successfully. Handy with && and ||.',
  make:     'Make a personal site of your own.\n\n  make site   links to the maker at mubbie.dev/make and the guide at\n              mubbie.dev/steal, and copies a prompt for your AI agent\n\n  The maker needs no code. The prompt has your agent interview you first, then\n  mock up a few directions before it builds anything.',
  git:      'What changed on this site, newest first.\n\n  git log            the last 10 changes\n  git log -3         only the last 3\n  git status\n\n  In a pipe it gives everything it has: git log | grep ride\n  The whole history: repo',
  guestbook: 'Read notes visitors left, or leave your own.\n\n  guestbook          read approved notes\n  guestbook sign     write one (opens the editor; C-c C-c or the send button)\n  emacs guestbook    the same, the Emacs way\n\n  I review every note before it appears. No links, emails, or phone numbers.',
  false:    'Do nothing, unsuccessfully. Try false || echo recovered',
  ssh:      'Attempt to connect to a remote host.\n\n  Spoiler: you\'re already here.',
  project:  'What one of my projects does, with its links.\n\n  Usage: project <name>\n  Projects: lena, gx, officecat, portctl, chaos-pong\n  To go straight there: open <name>',
  read:     'The title, date and length of my newest post, with a link.\n\n  Usage: read latest\n  To open it right away: open latest',
  race:     'The next race on my calendar: when, where and how far.\n\n  Usage: race next\n  The whole season: cd races',
  favorite: 'One of my favorite things, picked at random.\n\n  favorite          from any shelf\n  favorite <shelf>  books, movies, tv, documentaries, games, albums, podcasts, videos, articles, apps, websites, things\n\n  Alias: fav',
  places:   'Spin the compass on /places and see where it stops.\n\n  Usage: places spin',
  lena:     'Lena keeps schools learning on a weak connection. The link goes to what I built.\n\n  Lena\'s own site: open lena',
  rm:       'Nice try.',
  exit:     'Close the terminal. Ctrl+D does the same.',
  quit:     'See: man exit',
};

// ─── Derived exports ───

// help lists the commands in three groups, in this order
const HELP_GROUPS = [
  ['getting around', ['help', 'ls', 'cd', 'cat', 'open', 'tree', 'grep', 'pwd', 'history', 'man', 'which', 'env', 'echo', 'date', 'uptime', 'theme', 'shortcuts', 'clear']],
  ['about me', ['about', 'whoami', 'project', 'read', 'race', 'favorite', 'places', 'lena', 'guestbook', 'sudo', 'repo', 'steal', 'git', 'make', 'credits', 'disclaimer', 'claude']],
  ['for fun', ['weather', 'sky', 'layers', 'hangout', 'matrix', 'cocktail', 'cowsay', 'curl', 'popcorn', 'confetti', 'receipt', 'neofetch', 'ping', 'ssh', 'emacs']],
];
// What `help` says first. The rest are in `help all`, and Tab knows every one
const SHORT = [
  ['about me', ['about', 'project', 'read', 'race', 'favorite', 'places', 'lena', 'sudo', 'guestbook']],
  ['for fun', ['weather', 'sky', 'layers', 'hangout', 'cocktail', 'popcorn', 'emacs', 'receipt']],
  ['getting around', ['ls', 'cd', 'cat', 'open', 'theme', 'clear']],
];
const byName = Object.fromEntries(COMMAND_DEFS.map((c) => [c.name, c]));
const table = (groups) => groups.flatMap(([heading, names]) => [
  { h: heading },
  ...names.map((n) => ({ c: byName[n].usage || n, d: byName[n].help })),
]);
export const HELP_ITEMS = table(HELP_GROUPS);
export const HELP_SHORT = [...table(SHORT), { c: 'help all', d: `all ${HELP_ITEMS.filter((it) => it.c).length} commands` }];

export const ALL_COMMANDS = COMMAND_DEFS.flatMap((c) => [c.name, ...(c.aliases || [])]);

export const ALIASES = {};
COMMAND_DEFS.forEach((c) => (c.aliases || []).forEach((a) => { ALIASES[a] = c.name; }));
