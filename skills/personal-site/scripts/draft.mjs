#!/usr/bin/env node
// Made from https://github.com/mubbie/mubbie.dev by npm run skill. MIT license.
// It reads the me.md and photos you name, writes to the folder you name, and uses no network.

// scripts/skill/draft.js
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join as join2, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// public/js/maker/questions.js
var SHRUG = /^(nothing|none|n\/?a|idk|not much|no|-+|nothing really)\.?$/i;
var shrug = (text) => SHRUG.test(text.trim());

// public/js/maker/tongues.js
var TONGUES = {
  es: {
    iam: "Soy {name}",
    made: "Cosas que he hecho",
    work: "Trabajos",
    writing: "Textos",
    loves: "Cosas que me encantan",
    stops: "Cómo llegué aquí",
    jobs: "Dónde he trabajado",
    school: "Estudios",
    lately: "Últimamente",
    find: "Dónde encontrarme",
    time: "{time} en {city}",
    dear: "Hola, {to}:",
    updated: "Actualizado el {date}",
    no: "Digo que no a",
    copy: "Copiar correo",
    copied: "Copiado",
    light: "Claro u oscuro",
    ps: "P. D.",
    replay: "Repetir la firma",
    turn: "Girar el emblema",
    enlarge: "Ampliar la foto",
    close: "Cerrar",
    day: "Un día fuera",
    before: "Antes",
    did: "Lo que hice",
    after: "Después",
    all: "Todo",
    byYear: "Por año",
    byKind: "Por tipo",
    gazette: "La Gaceta",
    classified: "Anuncios clasificados",
    guide: "Guía de campo",
    plate: "Lámina",
    inspect: "Ver de cerca",
    weave: "Tejer otro patrón",
    departures: "Salidas",
    service: "Servicio",
    status: "Estado",
    now: "Ahora",
    command: "Escribe un comando",
    run: "Ejecutar",
    sideA: "Cara A",
    sideB: "Cara B",
    pull: "Sacar el disco",
    print: "Imprimir",
    qdays: "¿Qué haces todo el día?",
    qown: "¿Y cuando el día es tuyo?",
    qask: "¿Y si a alguien le gusta esta página?"
  },
  fr: {
    iam: "Moi, c’est {name}",
    made: "Choses que j’ai faites",
    work: "Projets",
    writing: "Textes",
    loves: "Ce que j’aime",
    stops: "Mon parcours",
    jobs: "Où j’ai travaillé",
    school: "Études",
    lately: "Ces temps-ci",
    find: "Où me trouver",
    time: "Il est {time} à {city}",
    dear: "Bonjour {to},",
    updated: "Mis à jour le {date}",
    no: "Je dis non à",
    copy: "Copier l’e-mail",
    copied: "Copié",
    light: "Clair ou sombre",
    ps: "P.-S.",
    replay: "Revoir la signature",
    turn: "Tourner l’emblème",
    enlarge: "Agrandir la photo",
    close: "Fermer",
    day: "Une journée dehors",
    before: "Avant",
    did: "Ce que j’ai fait",
    after: "Après",
    all: "Tout",
    byYear: "Par année",
    byKind: "Par type",
    gazette: "La Gazette",
    classified: "Petites annonces",
    guide: "Guide de terrain",
    plate: "Planche",
    inspect: "Voir de près",
    weave: "Tisser un autre motif",
    departures: "Départs",
    service: "Service",
    status: "État",
    now: "Maintenant",
    command: "Tape une commande",
    run: "Lancer",
    sideA: "Face A",
    sideB: "Face B",
    pull: "Sortir le disque",
    print: "Imprimer",
    qdays: "Tu fais quoi de tes journées ?",
    qown: "Et quand la journée est à toi ?",
    qask: "Et si quelqu’un aime cette page ?"
  },
  pt: {
    iam: "Sou {name}",
    made: "Coisas que fiz",
    work: "Trabalhos",
    writing: "Textos",
    loves: "Coisas que adoro",
    stops: "Como cheguei aqui",
    jobs: "Onde trabalhei",
    school: "Estudos",
    lately: "Ultimamente",
    find: "Onde me encontrar",
    time: "{time} em {city}",
    dear: "Olá, {to},",
    updated: "Atualizado em {date}",
    no: "Digo não a",
    copy: "Copiar e-mail",
    copied: "Copiado",
    light: "Claro ou escuro",
    ps: "P.S.",
    replay: "Rever a assinatura",
    turn: "Girar o emblema",
    enlarge: "Ampliar a foto",
    close: "Fechar",
    day: "Um dia lá fora",
    before: "Antes",
    did: "O que eu fiz",
    after: "Depois",
    all: "Tudo",
    byYear: "Por ano",
    byKind: "Por tipo",
    gazette: "A Gazeta",
    classified: "Classificados",
    guide: "Guia de campo",
    plate: "Prancha",
    inspect: "Ver de perto",
    weave: "Tecer outro padrão",
    departures: "Partidas",
    service: "Serviço",
    status: "Estado",
    now: "Agora",
    command: "Digite um comando",
    run: "Executar",
    sideA: "Lado A",
    sideB: "Lado B",
    pull: "Tirar o disco",
    print: "Imprimir",
    qdays: "O que você faz o dia todo?",
    qown: "E quando o dia é seu?",
    qask: "E se alguém gostar desta página?"
  },
  de: {
    iam: "Ich bin {name}",
    made: "Was ich gemacht habe",
    work: "Arbeiten",
    writing: "Texte",
    loves: "Was ich liebe",
    stops: "Wie ich hierherkam",
    jobs: "Wo ich gearbeitet habe",
    school: "Ausbildung",
    lately: "In letzter Zeit",
    find: "Hier findest du mich",
    time: "Es ist {time} in {city}",
    dear: "Hallo {to},",
    updated: "Aktualisiert am {date}",
    no: "Wozu ich Nein sage",
    copy: "E-Mail kopieren",
    copied: "Kopiert",
    light: "Hell oder dunkel",
    ps: "PS",
    replay: "Unterschrift noch einmal",
    turn: "Emblem drehen",
    enlarge: "Foto vergrößern",
    close: "Schließen",
    day: "Ein Tag draußen",
    before: "Vorher",
    did: "Was ich getan habe",
    after: "Nachher",
    all: "Alles",
    byYear: "Nach Jahr",
    byKind: "Nach Art",
    gazette: "Tagblatt",
    classified: "Kleinanzeigen",
    guide: "Naturführer",
    plate: "Tafel",
    inspect: "Genauer ansehen",
    weave: "Ein anderes Muster weben",
    departures: "Abfahrt",
    service: "Verbindung",
    status: "Status",
    now: "Jetzt",
    command: "Befehl eingeben",
    run: "Ausführen",
    sideA: "Seite A",
    sideB: "Seite B",
    pull: "Platte herausziehen",
    print: "Drucken",
    qdays: "Was machst du den ganzen Tag?",
    qown: "Und wenn der Tag dir gehört?",
    qask: "Und wenn jemandem diese Seite gefällt?"
  },
  it: {
    iam: "Sono {name}",
    made: "Cose che ho fatto",
    work: "Lavori",
    writing: "Scritti",
    loves: "Cose che amo",
    stops: "La mia strada fin qui",
    jobs: "Dove ho lavorato",
    school: "Studi",
    lately: "Ultimamente",
    find: "Dove trovarmi",
    time: "{time} a {city}",
    dear: "Ciao {to},",
    updated: "Ultimo aggiornamento {date}",
    no: "Dico di no a",
    copy: "Copia e-mail",
    copied: "Copiato",
    light: "Chiaro o scuro",
    ps: "P.S.",
    replay: "Rivedi la firma",
    turn: "Gira l’emblema",
    enlarge: "Ingrandisci la foto",
    close: "Chiudi",
    day: "Una giornata fuori",
    before: "Prima",
    did: "Cosa ho fatto",
    after: "Dopo",
    all: "Tutto",
    byYear: "Per anno",
    byKind: "Per tipo",
    gazette: "La Gazzetta",
    classified: "Annunci",
    guide: "Guida da campo",
    plate: "Tavola",
    inspect: "Guarda da vicino",
    weave: "Tessi un altro motivo",
    departures: "Partenze",
    service: "Servizio",
    status: "Stato",
    now: "Adesso",
    command: "Scrivi un comando",
    run: "Esegui",
    sideA: "Lato A",
    sideB: "Lato B",
    pull: "Estrai il disco",
    print: "Stampa",
    qdays: "Cosa fai tutto il giorno?",
    qown: "E quando la giornata è tua?",
    qask: "E se a qualcuno piace questa pagina?"
  }
};

// public/js/maker/answers.js
var NAMES = {
  "github.com": "GitHub",
  "linkedin.com": "LinkedIn",
  "instagram.com": "Instagram",
  "x.com": "X",
  "twitter.com": "X",
  "strava.com": "Strava",
  "youtube.com": "YouTube",
  "tiktok.com": "TikTok",
  "threads.net": "Threads",
  "threads.com": "Threads",
  "bsky.app": "Bluesky",
  "goodreads.com": "Goodreads",
  "letterboxd.com": "Letterboxd",
  "open.spotify.com": "Spotify",
  "soundcloud.com": "SoundCloud",
  "behance.net": "Behance",
  "dribbble.com": "Dribbble",
  "medium.com": "Medium",
  "scholar.google.com": "Google Scholar",
  "orcid.org": "ORCID",
  "facebook.com": "Facebook",
  "pinterest.com": "Pinterest",
  "etsy.com": "Etsy",
  "twitch.tv": "Twitch",
  "gitlab.com": "GitLab",
  "codepen.io": "CodePen",
  "figma.com": "Figma",
  "cal.com": "Book a time",
  "calendly.com": "Book a time",
  "wa.me": "WhatsApp"
};
function toLink(text) {
  const given = String(text ?? "").trim();
  if (/^(mailto:)?[^\s@/:?&<>"]+@[^\s@/:?&<>"]+\.[\p{L}]{2,}$/iu.test(given)) {
    const mail = given.replace(/^mailto:/i, "");
    return { href: `mailto:${mail}`, name: mail, kind: "mail" };
  }
  const phone = given.replace(/^tel:/i, "");
  if (/^\+?[\d\s().-]{7,20}$/.test(phone) && phone.replace(/\D/g, "").length >= 7) return { href: `tel:${phone.replace(/[^\d+]/g, "")}`, name: phone, kind: "phone" };
  if (!given || /\s|^@/.test(given) || /^[^/]*\.(md|txt|pdf|zip|docx?|jpe?g|png)$/i.test(given) || /^[^/]*[a-z]\.[A-Z][a-z]+$/.test(given)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(given) ? given : `https://${given}`);
    if (!/^https?:$/.test(url.protocol) || !new RegExp("\\.\\p{L}[\\p{L}\\d-]+$", "iu").test(url.hostname) || url.hostname.includes("..") || url.username || url.password) return null;
    const host = url.hostname.replace(/^www\./, ""), typed = given.replace(/^https?:\/\//i, "").split(/[/?#]/)[0];
    return { href: url.href, name: NAMES[host] ?? (/\.substack\.com$/.test(host) ? "Substack" : /\.bandcamp\.com$/.test(host) ? "Bandcamp" : host.includes("xn--") ? typed : host), kind: "web" };
  } catch {
    return null;
  }
}
var apart = (links) => links.map((l) => {
  if (links.filter((o) => o.name === l.name && o.href !== l.href).length === 0) return l;
  let end = new URL(l.href).pathname.replace(/\/$/, "").split("/").pop();
  try {
    end = decodeURIComponent(end);
  } catch {
  }
  return end ? { ...l, name: `${l.name}, ${end}` } : l;
});
var str = (v, most = 400) => typeof v === "string" ? [...v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/g, "")].slice(0, most).join("").trim() : "";
var one = (v, most) => str(v, most).replace(/\s+/g, " ");
var paragraphs = (v) => str(v, 12e3).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
var lines = (v, most = 100) => str(v, 12e3).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, most);
var picture = (v) => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(v) ? v : "";
var strokes = (v) => typeof v === "string" && v.length < 6e4 && /^M[\d\s.,MLQC-]+$/.test(v) ? v : "";
var ROWS = {
  made: ["name", "about", "year", "link", "photo", "alt"],
  work: ["name", "about", "did", "after", "year", "link", "photo", "alt"],
  writing: ["name", "text", "date", "link"],
  loves: ["name", "why", "year", "link"],
  photos: ["photo", "alt", "caption"],
  stops: ["name", "what", "year"],
  jobs: ["name", "where", "years", "better"],
  deck: ["answer", "label"]
};
var row = (kind, r) => Object.fromEntries(ROWS[kind].map((k) => [k === "link" ? "href" : k, k === "link" ? toLink(r.link)?.href ?? "" : k === "photo" ? picture(r.photo) : k === "text" ? paragraphs(r.text) : one(r[k], 600)]));
var rows = (kind, all) => (Array.isArray(all) ? all : []).slice(0, 100).filter((r) => r && typeof r === "object").map((r) => row(kind, r)).filter((r) => (r[ROWS[kind][0]] || r.photo || r.text?.length) && !shrug(r.name ?? ""));
var thing = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
var words = (v) => typeof v === "string" ? v.slice(0, 2e4) : typeof v === "number" ? String(v) : "";
function clean(raw2) {
  const a2 = {};
  for (const [k, v] of Object.entries(thing(raw2))) {
    const keep2 = k === "photo" ? picture(v) : k === "signature" ? strokes(v) : k === "words" ? Object.fromEntries(Object.keys(WORDS).filter((w) => words(thing(v)[w])).map((w) => [w, words(v[w])])) : ROWS[k] ? (Array.isArray(v) ? v : []).slice(0, 100).map((r) => Object.fromEntries([...ROWS[k], ...k === "deck" ? ["of"] : []].map((f) => [f, f === "photo" ? picture(thing(r)[f]) : words(thing(r)[f])]).filter(([, x]) => x))) : /^[a-z]{2,12}$/i.test(k) ? words(v) : "";
    if (Object.keys(keep2).length) a2[k] = keep2;
  }
  return a2;
}
var cleanPick = (raw2) => Object.fromEntries(["template", "palette", "type", "shape", "space", "paper", "accent"].map((k) => [k, thing(raw2)[k]]).filter(([, v]) => typeof v === "string" && /^#?[\w-]{1,24}$/.test(v)));
var realDay = (d) => {
  try {
    return (/* @__PURE__ */ new Date(`${d}T00:00:00Z`)).toISOString().slice(0, 10) === d;
  } catch {
    return false;
  }
};
var zoneOk = (zone) => {
  try {
    return !!zone && !!new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    return false;
  }
};
var RTL = /^(ar|arc|ckb|dv|fa|he|iw|ks|ku-arab|ps|sd|ug|ur|yi)\b/i;
var langOk = (lang) => {
  try {
    return Intl.getCanonicalLocales(lang)[0] ?? "en";
  } catch {
    return "en";
  }
};
var WORDS = {
  iam: "I’m {name}",
  made: "Things I’ve made",
  work: "Work",
  writing: "Writing",
  loves: "Things I love",
  stops: "How I got here",
  jobs: "Where I’ve worked",
  school: "School",
  ps: "P.S.",
  replay: "Replay signature",
  turn: "Turn the emblem",
  enlarge: "Enlarge photo",
  close: "Close",
  day: "A day outside",
  lately: "Lately",
  find: "Find me",
  time: "It’s {time} in {city}",
  dear: "Dear {to},",
  updated: "Updated {date}",
  no: "Saying no to",
  copy: "Copy email",
  copied: "Copied",
  light: "Light or dark",
  before: "Before",
  did: "What I did",
  after: "After",
  all: "All",
  byYear: "By year",
  byKind: "By kind",
  departures: "Departures",
  service: "Service",
  status: "Status",
  now: "Now",
  command: "Type a command",
  run: "Run",
  gazette: "The Gazette",
  classified: "Classifieds",
  guide: "Field guide",
  plate: "Plate",
  inspect: "Look closer",
  weave: "Weave another pattern",
  sideA: "Side A",
  sideB: "Side B",
  pull: "Slide out record",
  print: "Print",
  qdays: "What do you do all day?",
  qown: "And when the day is yours?",
  qask: "And if someone likes this page?"
};
var EMBLEMS = ["wheel", "flower", "record", "orbit", "orange", "aperture"];
function person(a2 = {}) {
  a2 = a2 && typeof a2 === "object" ? a2 : {};
  const lang = langOk(a2.lang || "en"), links = lines(a2.links).map(toLink).filter(Boolean);
  return {
    lang,
    dir: RTL.test(lang) ? "rtl" : "ltr",
    name: one(a2.name, 200),
    full: one(a2.full, 200) || one(a2.name, 200),
    hellos: [...new Set(lines(a2.hellos, 30).map((h) => one(h, 80)))],
    days: one(a2.days, 600),
    own: one(a2.own, 600),
    ask: shrug(one(a2.ask, 600)) ? "" : one(a2.ask, 600),
    line: one(a2.line, 120),
    emblem: EMBLEMS.includes(a2.emblem) ? a2.emblem : "",
    photo: picture(a2.photo),
    alt: one(a2.alt),
    signature: strokes(a2.signature),
    to: one(a2.to, 120),
    letter: paragraphs(a2.letter),
    bye: one(a2.bye, 120),
    ps: one(a2.ps, 600),
    ...Object.fromEntries(Object.keys(ROWS).map((k) => [k, rows(k, a2[k])])),
    lately: lines(a2.lately),
    no: lines(a2.no),
    school: lines(a2.school),
    updated: realDay(a2.updated) ? a2.updated : "",
    secret: one(a2.secret, 40),
    says: one(a2.says, 400),
    links: apart(links),
    mail: links.find((l) => l.kind === "mail")?.name ?? "",
    city: one(a2.city, 80),
    zone: zoneOk(a2.zone) ? a2.zone : "",
    view: one(a2.view, 20) || "hills",
    words: Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, one(a2.words?.[k], 80) || TONGUES[lang.split("-")[0]]?.[k] || v]))
  };
}

// public/js/maker/html.js
var SAFE = /* @__PURE__ */ Symbol("safe");
var esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var raw = (text) => ({ [SAFE]: String(text) });
var put = (v) => v == null || v === false || v === "" ? "" : Array.isArray(v) ? v.map(put).join("") : v[SAFE] ?? esc(v);
var html = (parts, ...values) => raw(parts.reduce((out, part2, i) => out + put(values[i - 1]) + part2));
var VOID = /^<(area|br|col|hr|img|input|link|meta|source|wbr|path|circle|rect|line|polyline|polygon|ellipse|use)\b|\/>$/;
function tidy(markup, depth = 0) {
  const out = [];
  let keep2 = false;
  for (const line of put(markup).split("\n")) {
    if (keep2) {
      out.push(line);
      keep2 = !line.includes("</pre>");
      continue;
    }
    const text = line.trim();
    if (!text) continue;
    const tags = text.match(/<!--.*?-->|<\/?[a-z][^>]*>/gi) ?? [];
    const step = tags.reduce((n2, t) => n2 + (t.startsWith("</") ? -1 : t.startsWith("<!--") || VOID.test(t) ? 0 : 1), 0);
    const first = text.startsWith("</") ? 1 : 0;
    out.push("  ".repeat(Math.max(0, depth - first)) + text);
    depth = Math.max(0, depth + step);
    keep2 = text.includes("<pre") && !text.includes("</pre>");
  }
  return out.join("\n");
}

// public/js/maker/styles.js
var PALETTES = {
  postmark: { name: "Postmark", light: ["#f3f5f8", "#14213a", "#4b586f", "#bcc6d4", "#c2182b"], dark: ["#121a29", "#f1f4f9", "#b2bdce", "#37445a", "#ff8088"] },
  tomato: { name: "Tomato", light: ["#ff5138", "#180f0b", "#3a1a10", "#d13923", "#260f08"], dark: ["#1d1715", "#fff2e4", "#e1b7a7", "#50352f", "#ff674c"] },
  lichen: { name: "Lichen", light: ["#eaf0df", "#152f23", "#425945", "#b5c5ab", "#245c32"], dark: ["#10251f", "#f0f4db", "#b8c8af", "#3c5647", "#c2ed6b"] },
  bindery: { name: "Bindery", light: ["#17392e", "#f4f1e4", "#b9cabb", "#3f6153", "#ffb35c"], dark: ["#0f241d", "#f4f1e4", "#adc0b2", "#335145", "#ffb35c"] },
  glacier: { name: "Glacier", light: ["#e4f2fb", "#112038", "#435871", "#b2c8da", "#0749a3"], dark: ["#0d2138", "#eaf6ff", "#a6c6dc", "#2c4967", "#83d5ff"] },
  carbon: { name: "Carbon", light: ["#fafaf9", "#161615", "#575755", "#c9c9c6", "#292928"], dark: ["#171716", "#f5f5f2", "#bdbdb5", "#474744", "#ffffff"] },
  marmalade: { name: "Marmalade", light: ["#ffb02e", "#2a1500", "#573200", "#cf8512", "#7a1d00"], dark: ["#2a1708", "#ffedcf", "#e0b27a", "#66401d", "#ffb02e"] },
  rosewood: { name: "Rosewood", light: ["#ffc2cf", "#3a0b18", "#702f42", "#e394a6", "#8c0f35"], dark: ["#370d1b", "#ffe3e9", "#e5a8b6", "#6f3044", "#ff9db3"] },
  pool: { name: "Pool", light: ["#ccf4ec", "#062e33", "#275959", "#88cec1", "#00535d"], dark: ["#042729", "#e2fff9", "#a3d2ca", "#2e5859", "#57ecda"] },
  blueprint: { name: "Blueprint", light: ["#1c40d6", "#ffffff", "#d3dcff", "#5e78e6", "#ffec5c"], dark: ["#0a1c74", "#f3f5ff", "#bccbff", "#3f55b4", "#ffec5c"] },
  pollen: { name: "Pollen", light: ["#ffe450", "#211f13", "#594b1b", "#cfaf20", "#6f280e"], dark: ["#242212", "#fff8d0", "#d3c792", "#585531", "#ffe450"] },
  studio: { name: "Studio", light: ["#ffffff", "#111518", "#505b61", "#c4cbd0", "#b1210d"], dark: ["#111416", "#f7f8f9", "#b6bec4", "#374147", "#ff7e62"] }
};
var face = (set, name, stack, ...files) => ({ set, stack: name ? `"${name}", ${stack}` : stack, name, files });
var SERIF = face(0.95, "Source Serif 4", 'Georgia, "Times New Roman", serif', ["source-serif-4-500.woff2", "500"], ["source-serif-4-500-italic.woff2", "500", "italic"]);
var PLEX = face(0.98, "IBM Plex Sans", "system-ui, sans-serif", ["plex-sans-400-600.woff2", "400 600"]);
var MONO = face(1.5, "IBM Plex Mono", "ui-monospace, Consolas, monospace", ["plex-mono-400.woff2", "400"], ["plex-mono-500.woff2", "500"]);
var SCRIPT = face(0.7, "Caveat", '"Segoe Print", cursive', ["caveat-500.woff2", "500"]);
var GEORGIA = face(1, "", 'Georgia, "Times New Roman", serif');
var ROMAN = face(0.84, "", '"Times New Roman", Times, serif');
var BOOK = face(0.95, "", '"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif');
var GROTESK = face(1, "", '"Helvetica Neue", Helvetica, Arial, sans-serif');
var SYSTEM = face(1.02, "", "system-ui, sans-serif");
var TYPES = {
  dispatch: { name: "Dispatch", display: [SERIF, 38, 72, 500, 1.05, -0.036], text: [SERIF, 20, 22, 500, 1.48, -0.012], small: [PLEX, 15, 16, 500, 1.4, 0] },
  broadside: { name: "Broadside", display: [GROTESK, 60, 162, 700, 0.93, -0.057], text: [GROTESK, 21, 32, 500, 1.1, -0.034], small: [GROTESK, 16, 18, 500, 1.35, -0.01] },
  almanac: { name: "Almanac", display: [BOOK, 40, 80, 400, 1.04, -0.042], text: [GEORGIA, 18, 21, 400, 1.56, -6e-3], small: [SYSTEM, 15, 16, 500, 1.4, 0] },
  survey: { name: "Survey", display: [GROTESK, 48, 96, 700, 1, -0.06], text: [SERIF, 19, 23, 500, 1.42, -0.012], small: [GROTESK, 15, 16, 500, 1.4, 0] },
  daily: { name: "Daily", display: [PLEX, 36, 64, 600, 1.08, -0.04], text: [SYSTEM, 17, 19, 400, 1.55, 0], small: [PLEX, 15, 16, 500, 1.4, 0] },
  ledger: { name: "Ledger", display: [MONO, 32, 56, 500, 1.1, -0.05], text: [PLEX, 17, 18, 400, 1.5, 2e-3], small: [MONO, 15, 15, 400, 1.5, 0] },
  folio: { name: "Folio", display: [ROMAN, 46, 92, 400, 1, -0.045], text: [GROTESK, 18, 20, 400, 1.5, -0.01], small: [GROTESK, 15, 16, 500, 1.4, 0] },
  margins: { name: "Margins", display: [SCRIPT, 46, 84, 500, 1, 0], text: [GEORGIA, 18, 20, 400, 1.56, 0], small: [GEORGIA, 16, 17, 400, 1.45, 0] },
  signal: { name: "Signal", display: [SYSTEM, 40, 76, 700, 1.02, -0.046], text: [MONO, 16, 17, 400, 1.6, -0.012], small: [SYSTEM, 15, 16, 500, 1.4, 0] }
};
var SHAPES = { soft: { name: "Soft", corner: "0.5rem", rule: "1px" }, cut: { name: "Cut", corner: "0", rule: "1px" }, block: { name: "Block", corner: "0", rule: "3px" } };
var SPACES = { tight: { name: "Tight", row: 0.5, gap: 1.75, gutter: 1 }, regular: { name: "Regular", row: 0.875, gap: 3, gutter: 1.25 }, open: { name: "Open", row: 1.25, gap: 4.5, gutter: 1.5 } };
var dot = (size2, r, strength) => `radial-gradient(circle, color-mix(in srgb, var(--ink) ${strength}%, transparent) ${r}px, transparent ${r + 0.4}px) 0 0 / ${size2}rem ${size2}rem`;
var PAPERS = {
  plain: { name: "Plain" },
  fleck: { name: "Fleck", css: [dot(3.1, 0.6, 14), dot(4.3, 0.5, 12), dot(5.7, 0.7, 10)].join(", ") },
  dots: { name: "Dots", css: dot(1.5, 0.8, 16) }
};
var PLAIN = { palette: "studio", type: "daily", shape: "soft", space: "regular", paper: "plain" };
var ALL = { palette: PALETTES, type: TYPES, shape: SHAPES, space: SPACES, paper: PAPERS };
var HEX = /^#[\da-f]{6}$/i;
var styleOf = (s = {}, base = PLAIN) => ({
  ...Object.fromEntries(Object.entries(ALL).map(([k, all]) => [k, [s[k], base[k], PLAIN[k]].find((id) => Object.hasOwn(all, id ?? ""))])),
  accent: HEX.test(s.accent ?? "") ? s.accent.toLowerCase() : ""
});
var rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
var light = (hex) => rgb(hex).map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n2, v, i) => n2 + v * [0.2126, 0.7152, 0.0722][i], 0);
var contrast = (a2, b) => {
  const [x, y] = [light(a2), light(b)].sort((m, n2) => n2 - m);
  return (x + 0.05) / (y + 0.05);
};
var mix = (a2, b, t) => "#" + rgb(a2).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
var readable = (color, paper, ink) => {
  let t = 0;
  while (t < 1 && contrast(mix(color, ink, t), paper) < 4.6) t += 0.05;
  return mix(color, ink, Math.min(1, t));
};
var colorsOf = (style) => {
  const p = PALETTES[style.palette], own = (set) => style.accent ? [...set.slice(0, 4), readable(style.accent, set[0], set[1])] : set;
  return { light: own(p.light), dark: own(p.dark) };
};
var printed = (style) => {
  const [paper, ink, , , accent] = colorsOf(style).light, dark = light(ink) < light(paper) ? ink : paper;
  return ["#ffffff", dark, mix(dark, "#ffffff", 0.25), mix(dark, "#ffffff", 0.7), readable(accent, "#ffffff", dark)];
};
var round = (n2) => +n2.toFixed(4);
var size = ([, min, max]) => min === max ? `${round(min / 16)}rem` : `clamp(${round(min / 16)}rem, ${round((min - (max - min) / 3) / 16)}rem + ${round((max - min) / 9.6)}vw, ${round(max / 16)}rem)`;
var facesOf = (style) => [...new Set(["display", "text", "small"].map((k) => TYPES[style.type][k][0]))].filter((f) => f.name);
function tokens(style, fontAt = (file) => `fonts/${file}`) {
  const c = colorsOf(style), t = TYPES[style.type], shape = SHAPES[style.shape], space = SPACES[style.space], paper = PAPERS[style.paper].css;
  const fonts2 = facesOf(style).flatMap((f) => f.files.map(([file, weight, slant = "normal"]) => `@font-face { font-family: "${f.name}"; src: url(${fontAt(file)}) format("woff2"); font-weight: ${weight}; font-style: ${slant}; font-display: swap; }`));
  const letters2 = ["display", "text", "small"].flatMap((k) => [`  --${k}: ${t[k][0].stack};`, `  --${k}-size: ${size(t[k])};`, `  --${k}-weight: ${t[k][3]};`, `  --${k}-lead: ${t[k][4]};`, `  --${k}-track: ${t[k][5]}em;`]).concat(`  --display-set: ${t.display[0].set};`);
  return `${fonts2.length ? `${fonts2.join("\n")}

` : ""}:root {
  color-scheme: light dark;

  /* Your colors, as light-dark(on light screens, on dark ones) */
${["paper", "ink", "soft", "line", "accent"].map((name, i) => `  --${name}: light-dark(${c.light[i]}, ${c.dark[i]});`).join("\n")}

  /* Your letters. Display is for the big words, small for dates and labels */
${letters2.join("\n")}

  /* Corners, lines, and how much room everything gets */
  --corner: ${shape.corner};
  --rule: ${shape.rule};
  --row: ${space.row}rem;
  --gap: ${space.gap}rem;
  --gutter: ${space.gutter}rem;
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
@media print {
  :root, :root[data-theme] {
${["paper", "ink", "soft", "line", "accent"].map((name, i) => `    --${name}: ${printed(style)[i]};`).join("\n")}
  }
}
${paper ? `body { background: ${paper}; }
` : ""}`;
}

// public/js/maker/parts.js
var cls = (name) => name && raw(` class="${esc(name)}"`);
var hello = (me) => {
  if (!me.hellos.length) return "";
  return me.hellos.length > 1 ? html`<button class="hello" type="button" data-ways="${JSON.stringify(me.hellos)}">${me.hellos[0]}</button>` : html`<span class="hello">${me.hellos[0]}</span>`;
};
var photo = (me, name = "me") => me.photo && html`<img${cls(name)} src="${me.photo}" alt="${me.alt || me.full}">`;
var intro = (me) => [me.days, me.own].filter(Boolean).map((line) => html`<p>${line}</p>\n`);
var prose = (paragraphs2) => paragraphs2.map((p) => html`<p>${raw(esc(p).replaceAll("\n", "<br>"))}</p>\n`);
var clock = (me) => {
  if (!me.city) return "";
  const [before, after = ""] = me.words.time.replace("{city}", () => me.city).split("{time}");
  return html`<p class="clock">${before}${me.words.time.includes("{time}") && html`<time data-clock="${me.zone}">now</time>`}${after}</p>`;
};
var find = (me, name = "find") => me.links.length > 0 && html`<nav${cls(name)} aria-label="${me.words.find}">
${me.links.map((l) => html`<a href="${l.href}"${l.kind === "web" && raw(' rel="me"')}>${l.name}</a>\n`)}</nav>`;
var named = (r) => r.href ? html`<a href="${r.href}">${r.name}</a>` : r.name;
var shot = (r) => r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`;
var list = (items2, name) => items2.length > 0 && html`<ul${cls(name)}>\n${items2.map((l) => html`<li>${l}</li>\n`)}</ul>`;
var deck = (me) => me.deck.length > 0 && html`<dl class="deck">\n${me.deck.map((d) => html`<div>\n<dt>${d.label}</dt>\n<dd>${d.answer}</dd>\n</div>\n`)}</dl>`;
var section = (title, inside, name) => inside && html`<section${cls(name)}>
<h2>${title}</h2>
${inside}
</section>`;
var em = (c) => /[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.4 : new RegExp("\\p{Lu}", "u").test(c) ? 0.72 : 0.6;
var wide = (name) => Math.max(...name.split(/\s+/).map((word2) => [...word2].reduce((sum, c) => sum + em(c), 0))).toFixed(2);

// public/js/maker/templates/card.js
var em2 = (c) => /[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : new RegExp("\\p{Lu}", "u").test(c) ? 0.72 : 0.6;
var wide2 = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n2, c) => n2 + em2(c), 0))).toFixed(2);
var hashOf = (s) => [...s.toLowerCase()].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
function initials(me) {
  const parts = me.full.trim().split(/\s+/).filter(Boolean);
  const seg = new Intl.Segmenter(me.lang);
  const first = (w) => [...seg.segment(w)][0]?.segment ?? "";
  const a2 = first(parts[0] || me.name), b = parts.length > 1 ? first(parts.at(-1)) : "";
  return `${a2}${b}`;
}
function seal(me, big = false) {
  const mark = initials(me);
  const kind = hashOf(me.full || me.name) % 4;
  const frame = [
    '<polygon points="30,6 90,6 114,30 114,90 90,114 30,114 6,90 6,30" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="34,14 86,14 106,34 106,86 86,106 34,106 14,86 14,34" fill="none" stroke="currentColor" stroke-width="1"/>',
    '<rect x="8" y="8" width="104" height="104" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="16" y="16" width="88" height="88" fill="none" stroke="currentColor" stroke-width="1"/><path d="M60,2 V12 M60,108 V118 M2,60 H12 M108,60 H118" stroke="currentColor" stroke-width="1.5"/>',
    '<circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="60" cy="60" r="45" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="60" cy="11" r="2.2" fill="currentColor"/><circle cx="60" cy="109" r="2.2" fill="currentColor"/>',
    '<polygon points="60,5 115,60 60,115 5,60" fill="none" stroke="currentColor" stroke-width="2.5"/><polygon points="60,16 104,60 60,104 16,60" fill="none" stroke="currentColor" stroke-width="1"/>'
  ][kind];
  return html`<span class="seal${big ? " big" : ""}" aria-hidden="true">
<svg viewBox="0 0 120 120" aria-hidden="true">${raw(frame)}</svg>
<span class="monogram">${mark}</span>
</span>`;
}
var turnIcon = raw('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"/><path d="M14 7l5 5-5 5"/><path d="M5 7v10"/></svg>');
var card_default = {
  id: "card",
  name: "Card",
  says: "A heavy duplex calling card that turns over when pressed.",
  asks: ["links"],
  style: { palette: "bindery", type: "folio", shape: "cut", space: "regular", paper: "plain" },
  live: ["card"],
  page: (me) => {
    const hasFoot = !!(me.ask || me.links.length > 0);
    return html`
<main>
<div class="stage">
<div class="card">
<article class="face front${!hasFoot ? " solo" : ""}">
<header>
${seal(me)}
<div class="top-end">
${clock(me)}
<button class="flip" type="button" data-flip aria-label="${me.words.sideB}" aria-pressed="false" hidden>${turnIcon}</button>
</div>
</header>
<div class="center">
<h1${me.name.length > 16 && raw(' class="long"')} style="--wide: ${wide2(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="lines">
${intro(me)}
</div>`}
</div>
${hasFoot && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
<div class="reach">
${find(me)}
${me.mail && html`<button class="copy" type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</div>
</footer>`}
</article>
<article class="face back">
<div class="back-top">
${me.city ? html`<span class="back-city">${me.city}</span>` : html`<span></span>`}
<button class="flip" type="button" data-flip aria-label="${me.words.sideA}" aria-pressed="true" hidden>${turnIcon}</button>
</div>
<div class="back-mark">
${seal(me, true)}
<p class="back-name">${me.full}</p>
${me.own && html`<p class="back-own">${me.own}</p>`}
</div>
${(me.mail || me.links.length > 0) && html`<div class="back-foot">
${me.mail && html`<a class="back-mail" href="mailto:${me.mail}">${me.mail}</a>`}
${me.mail && html`<button class="copy" type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</div>`}
</article>
</div>
</div>
</main>`;
  },
  css: `
/* Heavy 600gsm cotton duplex calling card: isometric flat painted edge thickness, foil crest, turns over on press */
main {
  min-block-size: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center;
  padding: min(clamp(1rem, 3.5vw, 2.75rem), 4vw);
  background-color: color-mix(in srgb, var(--paper) 82%, var(--ink));
  background-image: inherit;
  container-type: inline-size;
}
.stage {
  inline-size: min(100%, 68rem); min-inline-size: 0;
  perspective: 110rem;
}
.card {
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; min-inline-size: 0;
  transform-style: preserve-3d;
  transition: transform .62s cubic-bezier(.22, .85, .26, 1);
}
.card[data-ready] { gap: 0; }
.card[data-ready].turned { transform: rotateY(180deg); }

.face {
  display: flex; flex-direction: column; justify-content: space-between;
  min-inline-size: 0; max-inline-size: 100%;
  min-block-size: min(78svh, 42rem);
  padding: min(clamp(1.25rem, 4.5cqi, 3.5rem), 6vw);
  border-radius: var(--corner);
  border: max(var(--rule), 1.5px) solid var(--accent);
  background: var(--paper); color: var(--ink);
  /* Thick gilded cotton bevel on both bottom and right edges + flat desk shadow, zero blur */
  box-shadow:
    inset 0 0 0 7px var(--paper),
    inset 0 0 0 8px color-mix(in srgb, var(--accent) 36%, var(--paper)),
    1px 1px 0 var(--paper),
    2px 2px 0 var(--accent),
    3px 3px 0 var(--accent),
    4px 4px 0 var(--accent),
    5px 5px 0 var(--accent),
    6px 6px 0 color-mix(in srgb, var(--ink) 55%, var(--paper)),
    18px 22px 0 color-mix(in srgb, var(--ink) 24%, var(--paper));
  container-type: inline-size;
  overflow-wrap: anywhere;
}
.card[data-ready] .face { grid-area: 1 / 1; backface-visibility: hidden; -webkit-backface-visibility: hidden; cursor: pointer; }
.card[data-ready] .back { transform: rotateY(180deg); }

/* Front face */
header { display: flex; align-items: start; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
.top-end { display: flex; align-items: center; gap: .65rem; margin-inline-start: auto; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); font-variant-numeric: tabular-nums; }
.flip {
  display: grid; place-items: center;
  min-inline-size: 2.75rem; min-block-size: 2.75rem;
  color: var(--accent); border-radius: var(--corner);
}
.flip svg { inline-size: 1.35rem; block-size: 1.35rem; }
:dir(rtl) .flip svg { scale: -1 1; }
@media (hover: hover) { .flip:hover { background: var(--accent); color: var(--paper); } }

.seal {
  position: relative; display: grid; place-items: center;
  inline-size: min(100%, clamp(3.5rem, 9cqi, 6.25rem)); aspect-ratio: 1;
  color: var(--accent); flex: none;
}
.seal svg { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; }
.monogram { font: var(--display-weight) clamp(1.2rem, 2.7cqi, 2rem)/1 var(--display); letter-spacing: .04em; }

.center { margin-block: clamp(1.75rem, 5cqi, 3rem) auto; display: grid; gap: clamp(1rem, 2.5cqi, 1.65rem); }
.front.solo .center { margin-block: auto; }
h1 {
  font-size: clamp(3.5rem, min(78cqi / var(--wide), 26svh), 10.5rem);
  line-height: .9; letter-spacing: -.042em;
}
h1.long { font-size: clamp(1.9rem, min(62cqi / var(--wide), 12svh), 4rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.24; letter-spacing: 0; }
.lines { display: grid; gap: .6rem; max-inline-size: 40rem; }
.lines p { font-size: clamp(1.18rem, 2.3cqi, 1.65rem); line-height: 1.34; }
.lines p + p { font-size: clamp(1.05rem, 1.5cqi, 1.2rem); color: var(--soft); }

footer {
  margin-block-start: clamp(2rem, 5cqi, 3.25rem);
  padding-block-start: clamp(1rem, 2.5cqi, 1.5rem);
  border-block-start: var(--rule) solid var(--line);
  display: grid; gap: .85rem;
}
.ask { font-size: clamp(1.1rem, 1.9cqi, 1.35rem); line-height: 1.35; max-inline-size: 42ch; }
.reach { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1.5rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; color: var(--accent); }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }

.copy:not([hidden]) {
  display: inline-flex; align-items: center; min-block-size: 2.75rem; gap: .45rem;
  color: var(--accent); font-weight: 600;
}
.copy svg { inline-size: 1.15rem; flex: none; }
.copy:not(.copied) path + path, .copied path:first-child { display: none; }
.copied svg { animation: press .16s ease-out; }
@keyframes press { from { scale: 1.5; opacity: 0; } }

/* Back face: solid duplex colored reverse stock with foil ink (guaranteed contrast in all 12 palettes) */
.back {
  background: var(--accent); color: var(--paper); border-color: var(--paper);
  box-shadow:
    inset 0 0 0 7px var(--accent),
    inset 0 0 0 8px color-mix(in srgb, var(--paper) 42%, var(--accent)),
    1px 1px 0 var(--accent),
    2px 2px 0 var(--paper),
    3px 3px 0 var(--paper),
    4px 4px 0 var(--paper),
    5px 5px 0 var(--paper),
    6px 6px 0 color-mix(in srgb, var(--ink) 55%, var(--paper)),
    18px 22px 0 color-mix(in srgb, var(--ink) 24%, var(--paper));
}
.back a { color: var(--paper); text-decoration-color: var(--paper); }
.back .flip { color: var(--paper); }
.back .flip svg { scale: -1 1; }
:dir(rtl) .back .flip svg { scale: 1 1; }
@media (hover: hover) { .back .flip:hover { background: var(--paper); color: var(--accent); } }
.back .copy:not([hidden]) { color: var(--paper); }
.back :focus-visible { outline-color: var(--paper); }
.back-top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); }
.back-mark { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; gap: 1.25rem; margin-block: auto; padding-block: 1.5rem; min-inline-size: 0; }
.seal.big { inline-size: min(70cqi, clamp(5rem, 23cqi, 13.5rem)); aspect-ratio: 1; color: var(--paper); }
.seal.big .monogram { font-size: clamp(1.75rem, 6.8cqi, 4.4rem); }
.back-name { font: var(--display-weight) clamp(1.25rem, 3.5cqi, 2.75rem)/1.05 var(--display); letter-spacing: -.02em; max-inline-size: 100%; }
.back-own { max-inline-size: 36ch; font-size: clamp(1.05rem, 1.7cqi, 1.3rem); line-height: 1.4; }
.back-foot {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1.5rem;
  padding-block-start: 1rem; border-block-start: var(--rule) solid color-mix(in srgb, var(--paper) 35%, var(--accent));
  font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small);
}
.back-mail { display: inline-flex; align-items: center; min-block-size: 2.75rem; }

@container (max-width: 34rem) {
  .face { min-block-size: min(82svh, 38rem); box-shadow: inset 0 0 0 5px var(--paper), inset 0 0 0 6px color-mix(in srgb, var(--accent) 36%, var(--paper)), 1px 1px 0 var(--paper), 2px 2px 0 var(--accent), 3px 3px 0 var(--accent), 4px 4px 0 var(--accent), 9px 11px 0 color-mix(in srgb, var(--ink) 22%, var(--paper)); }
  .back { box-shadow: inset 0 0 0 5px var(--accent), inset 0 0 0 6px color-mix(in srgb, var(--paper) 42%, var(--accent)), 1px 1px 0 var(--accent), 2px 2px 0 var(--paper), 3px 3px 0 var(--paper), 4px 4px 0 var(--paper), 9px 11px 0 color-mix(in srgb, var(--ink) 22%, var(--paper)); }
}
@container (max-width: 18rem) {
  h1, h1.long { font-size: 1.85rem; }
}
@media print {
  main { min-block-size: auto; background: none; padding: 0; }
  .card[data-ready] { gap: 1.5rem; transform: none !important; }
  .card[data-ready] .face { grid-area: auto; backface-visibility: visible; transform: none !important; }
  .face { min-block-size: auto; box-shadow: none; break-inside: avoid; }
  .back { background: var(--paper); color: var(--ink); border-color: var(--ink); }
  .back .seal, .back a { color: var(--ink); }
  .flip, .copy:not([hidden]) { display: none; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/departures.js
var flaps = (name) => Math.max(3, ...name.trim().split(/\s+/).map((w) => [...w].length));
function row2(item, i) {
  const label = item.name || item.alt || item.year || String(i + 1);
  const line = html`${item.year && (item.name || item.alt) && html`<span class="year split">${item.year}</span>
`}<span class="dest split">${label}</span>`;
  if (item.about || item.photo) return html`<details>
<summary>${line}</summary>
<div class="drawer">
${shot(item)}
${item.about && html`<p>${item.about}</p>`}
${item.href && html`<a href="${item.href}">${item.href.replace(/^https?:\/\//, "")}</a>`}
</div>
</details>`;
  return item.href ? html`<a class="row-link" href="${item.href}">${line}</a>` : html`<p class="row-plain">${line}</p>`;
}
var track = (title, items2, name) => items2.length > 0 && html`<section class="${name}">
<h2>${title}</h2>
<ol>
${items2.map((item, i) => html`<li>
${row2(item, i)}
</li>
`)}
</ol>
</section>`;
var departures_default = {
  id: "departures",
  name: "Departures",
  says: "Your name and news flip into place on a station board.",
  asks: ["lately", "made"],
  style: { palette: "pollen", type: "broadside", shape: "cut", space: "tight", paper: "plain" },
  live: ["departures"],
  page: (me) => {
    const solo = !me.lately.length && !me.made.length && !me.ask && !me.links.length;
    return html`
<main>
<header>
<div class="brand">
<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
<path fill-rule="evenodd" d="M5 6Q5 1 16 1T27 6V21Q27 25 23 25L28 31H24L22 29H10L8 31H4L9 25Q5 25 5 21ZM11 4V6H21V4ZM8 8V16H24V8ZM12 25L11 27H21L20 25ZM9 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0M19.4 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0"/>
</svg>
<span class="board-title">${me.words.departures}</span>
</div>
${clock(me)}
</header>
<div class="board${solo ? " solo" : ""}">
<div class="hero">
<h1 class="split${me.name.length > 14 ? " long" : ""}" style="--flaps: ${flaps(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="notice">
${intro(me)}
</div>`}
</div>
${track(me.words.lately, me.lately.map((name) => ({ name })), "lately")}
${track(me.words.made, me.made, "made")}
${(me.ask || me.links.length > 0) && html`<div class="closing">
${me.ask && html`<p class="ask">${me.ask}</p>`}
${track(me.words.find, me.links, "find")}
</div>`}
</div>
</main>`;
  },
  css: `
/* Full-window Solari board: matte housing, flat two-tone flaps, real hinge pins, pixel-aligned tracks */
body { min-block-size: 100svh; }
main {
  --case: light-dark(var(--ink), var(--paper));
  --type: light-dark(var(--paper), var(--ink));
  --signal: light-dark(var(--paper), var(--accent));
  --slot: color-mix(in srgb, var(--case) 76%, var(--type));
  --flap-top: color-mix(in srgb, var(--case) 89%, var(--type));
  --flap-bot: color-mix(in srgb, var(--case) 94%, var(--type));
  --pin: color-mix(in srgb, var(--case) 58%, var(--type));
  min-block-size: 100svh; display: grid; grid-template-rows: auto 1fr;
  background: var(--case); color: var(--type); overflow-wrap: anywhere; container-type: inline-size;
}
header {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem 1.5rem;
  background: var(--signal); color: var(--case);
  padding: clamp(.85rem, 2cqi, 1.35rem) clamp(1rem, 4cqi, 3.5rem);
  border-block-end: 4px solid var(--case);
}
.brand { display: flex; align-items: center; gap: .75rem; }
header svg { inline-size: 1.75rem; flex: none; }
.board-title { font: var(--display-weight) clamp(1.1rem, 2cqi, 1.45rem)/1.1 var(--display); letter-spacing: -.02em; }
.clock { font: var(--small-weight) clamp(.95rem, 1.4cqi, 1.1rem)/1.2 var(--small); font-variant-numeric: tabular-nums; }

.board {
  display: flex; flex-direction: column;
  inline-size: min(100%, 84rem); margin-inline: auto;
  padding: clamp(1.5rem, 4.5cqi, 4rem) clamp(1rem, 4cqi, 3.5rem) clamp(2.5rem, 6cqi, 5rem);
}
.board.solo { justify-content: center; }
.hero {
  display: grid; gap: clamp(1.5rem, 3.5cqi, 2.75rem);
  padding-block-end: clamp(2rem, 5cqi, 3.75rem);
  border-block-end: 3px solid var(--slot);
}
.board.solo .hero { border-block-end: 0; padding-block-end: 0; }
/* Hero flaps fill the full board width on both desktop and phone without awkward mid-word wraps */
h1 {
  font-size: clamp(2.25rem, min(80cqi / var(--flaps), 42svh), 17rem);
  line-height: 1.16; letter-spacing: 0; text-wrap: wrap;
}
h1.long { font-size: clamp(1.6rem, min(68cqi / var(--flaps), 12svh), 4.25rem); }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { font-size: clamp(3rem, 13cqi, 9.5rem); line-height: 1.25; }
.notice { display: grid; gap: .75rem; max-inline-size: 46rem; }
.notice p { font-size: clamp(1.2rem, 2.3cqi, 1.75rem); line-height: 1.3; }
.notice p + p { font-size: clamp(1.05rem, 1.6cqi, 1.25rem); color: color-mix(in srgb, var(--type) 86%, var(--case)); }

section { margin-block-start: clamp(2rem, 4.5cqi, 3.5rem); }
h2 {
  font: var(--display-weight) clamp(1rem, 1.5cqi, 1.15rem)/1.2 var(--display);
  letter-spacing: -.01em; color: var(--signal);
  padding-block-end: .65rem; border-block-end: 2px solid var(--slot);
}
ol { margin-block-start: 1rem; }
li { break-inside: avoid; }
/* Higher specificity than BASE .find a so Find me rows align to the exact same 4-column grid */
.board .row-plain, .board .row-link, .board summary {
  display: flex; align-items: center; gap: .35rem 1em;
  min-block-size: 2.75rem; padding-block: .3rem;
  font-size: clamp(1.1875rem, 2.9cqi, 2.375rem); line-height: 1.25;
}
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
.board summary::after, .board .row-link::after { content: "+"; margin-inline-start: auto; color: var(--signal); font-weight: 700; }
details[open] summary::after { content: "−"; }
.board .row-link::after { content: "↗"; }
.board a { text-decoration: none; color: inherit; }
.board .row-link { inline-size: 100%; }
@media (hover: hover) { .board .row-link:hover, .board summary:hover { background: var(--flap-top); } }
.board :focus-visible { outline: 2px solid var(--signal); outline-offset: -2px; }

.drawer { padding-block: .5rem 1.75rem; max-inline-size: min(100%, 48rem); display: grid; gap: 1rem; }
.drawer img { inline-size: min(100%, 30rem); }
.drawer p { font-size: clamp(1.05rem, 1.5cqi, 1.2rem); line-height: 1.48; }
.drawer a { display: inline-flex; min-block-size: 2.75rem; align-items: center; color: var(--signal); text-decoration: underline; text-underline-offset: .25em; }

/* Flat two-tone mechanical flaps with hinge seam, side hinge pins, and flat stack thickness */
.split { font-family: var(--display); font-weight: var(--display-weight); letter-spacing: 0; }
.year { flex: none; color: var(--signal); font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }
.word { display: inline-block; max-inline-size: 100%; }
.tile {
  display: inline-block; position: relative; vertical-align: middle;
  min-inline-size: 1.04em; max-inline-size: 100%; text-align: center;
  line-height: 1.22; padding-inline: .1em; margin: .04em .04em; border-radius: .08em;
  background: var(--flap-bot);
  box-shadow: inset 0 1px 0 var(--slot), 0 .06em 0 var(--case), 0 .085em 0 var(--slot);
}
.dest { word-spacing: .3em; }
li .tile { min-inline-size: .92em; margin: .05em .025em; }
.whole .tile { padding-inline: .28em; }
h1 .tile { min-inline-size: 1.02em; padding-inline: .06em; margin: .035em .04em; box-shadow: inset 0 2px 0 var(--slot), 0 .05em 0 var(--case), 0 .075em 0 var(--slot); }
.tile::after {
  content: ""; position: absolute; inset-inline: 0; inset-block: 0 50%;
  background: var(--flap-top); border-radius: .08em .08em 0 0; pointer-events: none; z-index: 0;
}
.tile::before {
  content: ""; position: absolute; inset-inline: 0; inset-block-start: 50%; block-size: 1px;
  background: var(--case); border-inline: 2px solid var(--pin); pointer-events: none; z-index: 2;
}
.tile > .glyph { position: relative; z-index: 1; }
h1 .tile::before { block-size: clamp(2px, .035em, 5px); inset-block-start: calc(50% - clamp(1px, .018em, 2.5px)); border-inline-width: clamp(3px, .06em, 8px); }

/* Closing announcement and boarding links */
.closing { margin-block-start: auto; padding-block-start: clamp(2.5rem, 6cqi, 5rem); }
.ask { font: var(--display-weight) clamp(1.35rem, 3cqi, 2.4rem)/1.18 var(--display); letter-spacing: -.02em; max-inline-size: 32ch; color: var(--signal); }
.closing section { margin-block-start: clamp(1.5rem, 3.5cqi, 2.5rem); }
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Upper leaf folds down on its hinge while the lower face lands cleanly beneath, never blanking out */
.flip .tile::after {
  content: attr(data-face); display: grid; place-items: center;
  inset-block: 0; clip-path: inset(0 0 50%);
  background: var(--flap-top); transform-origin: center center; z-index: 3;
  animation: lift .14s ease-in var(--wait) forwards;
}
.flip .leaf, .flip .leaf::after { position: absolute; inset: 0; border-radius: inherit; clip-path: inset(50% 0 0); background: var(--flap-bot); z-index: 3; }
.flip .leaf { animation: uncover .28s step-end var(--wait) forwards; }
.flip .leaf::after { content: attr(data-face); display: grid; place-items: center; animation: drop .14s ease-out calc(var(--wait) + .14s) both; }
@keyframes uncover { to { visibility: hidden; } }
@keyframes lift { to { transform: perspective(6em) rotateX(-90deg); } }
@keyframes drop { from { transform: perspective(6em) rotateX(90deg); } }

@container (max-width: 39rem) {
  .board .row-plain, .board .row-link, .board summary { flex-wrap: wrap; padding-inline-end: 1.5rem; position: relative; padding-block: .6rem; }
  .board .row-link::after, .board summary::after { position: absolute; inset-inline-end: 0; }
  .year { inline-size: 100%; font-size: .8em; }
}
@container (max-width: 17rem) {
  h1, h1.long { font-size: 1.7rem; }
}
@media print, (forced-colors: active) {
  body, main { min-block-size: auto; display: block; background: none; color: var(--ink); }
  header, h2, .year, .ask, .board a, .drawer a, .notice p, .notice p + p { color: var(--ink); background: none; }
  header, .hero, h2 { border-color: color-mix(in srgb, var(--ink) 30%, transparent); }
  .tile, h1 .tile, li .tile, .word { display: inline; margin: 0; padding: 0; vertical-align: baseline; background: none; box-shadow: none; }
  .tile::before, .tile::after, .leaf { display: none; }
}
@media print {
  header, .board { padding-inline: 0; }
  h1 { font-size: 3.5rem; }
  .board summary::after, .board .row-link::after { display: none; }
  .drawer img { max-inline-size: 10rem; }
  .board .find .row-link[href^="http"]::after { display: block; content: attr(href); color: var(--ink); font-size: .85em; text-align: start; }
}`
};

// public/js/maker/templates/field.js
function specimen(name) {
  let seed = 11;
  for (const c of name) seed = seed * 97 + c.codePointAt(0) >>> 0;
  const pick2 = (n2) => (seed = seed * 48271 % 2147483647) % n2;
  const repeat = (n2, fn) => Array.from({ length: n2 }, (_, i) => fn(i));
  const kind = pick2(3);
  const petals = [5 + pick2(4), 6 + pick2(5), 15 + pick2(7)][kind];
  const breadth = 17 + pick2(21);
  const bend = pick2(91) - 45;
  const green = "color-mix(in srgb,var(--accent) 64%,var(--paper))";
  const pale = "color-mix(in srgb,var(--accent) 21%,var(--paper))";
  function leaf(x2, y, angle, size2) {
    const w = breadth + pick2(15);
    return html`<g transform="translate(${x2} ${y}) rotate(${angle}) scale(${size2})">
      <path d="M0 0Q${-w * 1.8} -69 5 -154Q${w * 1.6} -49 0 0" fill="${green}"/>
      <path d="M0 0Q-12 -65 5 -154Q${w * 1.6} -49 0 0" fill="var(--accent)"/>
      <g fill="none" stroke="var(--paper)" stroke-width="1.25">
        <path d="M0 0Q-12 -65 5 -154"/>
        ${repeat(10, (i) => {
      const y2 = -10 - i * 12;
      const r = Math.sin((i + 1) * 0.25);
      return html`<path d="M-4 ${y2}q${-w * r * 0.45} -7 ${-w * r * 0.68} -21M-4 ${y2}q${w * r * 0.43} -4 ${w * r * 0.72} -22"/>`;
    })}
      </g>
    </g>`;
  }
  function bloom(x2, y, scale) {
    const width = 134 / petals;
    const petal = [
      `M0 0C${-width} -30 ${-2 * width} -97 0 -87C${2 * width} -97 ${width} -30 0 0`,
      `M0 0C${-width * 1.5} -30 ${-width * 1.4} -58 0 -90C${width * 1.4} -58 ${width * 1.5} -30 0 0`,
      `M0 0C${-width * 0.5} -30 ${-width * 1.9} -86 0 -89C${width * 1.9} -86 ${width * 0.5} -30 0 0`
    ][kind];
    return html`<g transform="translate(${x2} ${y}) scale(${scale}) rotate(${pick2(60)})">
      ${repeat(petals, (i) => html`<g transform="rotate(${360 * i / petals}) scale(1 ${0.89 + pick2(23) / 100})">
        <path d="${petal}" fill="${pale}"/>
        ${repeat(kind === 2 ? 0 : 5, (j) => html`<path d="M0 -10Q${(j - 2) * width * 0.6} -44 ${(j - 2) * width * 0.29} ${-62 - pick2(17)}" stroke-width="1" fill="none"/>`)}
      </g>`)}
      <circle r="23" fill="var(--ink)"/>
      ${repeat(28, (i) => html`<circle transform="rotate(${i * 137.5})" cy="${Math.sqrt(i) * 3.9}" r="2.1" fill="var(--paper)" stroke="none"/>`)}
    </g>`;
  }
  const x = 250 + bend;
  return html`<svg viewBox="0 0 500 690" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-linecap="round" stroke-width="1.7">
    <g stroke="var(--accent)" stroke-width="5">
      <path d="M249 596Q${x} 475 242 340Q${x} 226 ${x} 121"/>
      <path d="M${246 + bend * 0.32} 393Q358 310 382 213M${243 + bend * 0.12} 326Q161 315 102 243" stroke-width="3.5"/>
    </g>
    ${repeat(15, (i) => html`<path d="M249 588q${pick2(60) - 30} 32 ${pick2(100) - 50} ${45 + pick2(48)}" stroke-width="${0.7 + pick2(16) / 10}"/>`)}
    ${repeat(7, (i) => {
    const t = (44 + i * 46) / 256;
    const root = t < 1 ? 249 * (1 - t) ** 2 + 2 * x * t * (1 - t) + 242 * t * t : x + (242 - x) * ((552 - i * 46 - 121) / 219) ** 2;
    return leaf(root, 552 - i * 46, (i % 2 ? 1 : -1) * (38 + pick2(48)), 1.12 - i * 0.055);
  })}
    ${leaf(353 + bend * 0.04, 279, 62, 0.77)}
    ${leaf(174, 300, -78, 0.74)}
    ${leaf(x + (242 - x) * 0.28, 237, 30, 0.69)}
    ${bloom(102, 243, 0.77)}
    ${bloom(382, 213, 0.91)}
    ${bloom(x, 121, 1.17)}
  </svg>`;
}
var field_default = {
  id: "field",
  name: "Field",
  says: "Your name grows a flower of its own, over plates of what you’ve made.",
  asks: ["made"],
  style: { palette: "lichen", type: "almanac", shape: "cut", space: "open", paper: "plain" },
  live: ["field"],
  page: (me) => html`<main class="field">
    <figure>
      <button type="button" aria-label="${me.words.inspect}" aria-pressed="false">${specimen(me.name)}</button>
      <figcaption>
        ${me.words.guide && html`<span>${me.words.guide}</span>`}
        <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
        ${intro(me)}
      </figcaption>
    </figure>
    ${!!me.made.length && html`<ol class="made">
      ${me.made.map((row3, i) => html`<li>
        <span>${me.words.plate} ${i + 1}</span>
        ${row3.photo && html`<img src="${row3.photo}" alt="${row3.alt}" loading="lazy">`}
        <h2>${named(row3)}</h2>
        ${row3.about && html`<p>${row3.about}</p>`}
        ${row3.year && html`<time>${row3.year}</time>`}
      </li>`)}
    </ol>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css: `
  .field{padding:var(--gap) var(--gutter);overflow-wrap:anywhere}
  .field figure{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:var(--row);margin:0}
  .field button{display:block;overflow:clip;cursor:zoom-in;inline-size:100%}
  .field svg{display:block;inline-size:100%;max-block-size:94svh;transform-origin:50% 18%;transition:scale .65s}
  .field button[aria-pressed=true]{cursor:zoom-out}
  .field [aria-pressed=true] svg{scale:2.15}
  .field h1{font-size:clamp(2.25rem,88vw / (var(--wide) * var(--display-set)),15rem);line-height:1;margin:.12em 0 .24em}
  .field span,.field time{font:var(--small-weight) max(1rem,var(--small-size))/1.4 var(--small);color:var(--accent)}
  .field p{font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .field figcaption p{font-size:clamp(1.1875rem,1.75vw,1.75rem);max-inline-size:22em}
  .field p{max-inline-size:26em;margin:0}
  .field p+p{margin-block-start:1em}
  .field ol{margin:calc(2 * var(--gap)) 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(19rem,100%),1fr));gap:var(--gap)}
  .field li{unicode-bidi:normal}
  .field img{display:block;inline-size:100%;margin-block-start:var(--row)}
  .field h2{font:var(--display-weight) clamp(2rem,3.4vw,4rem)/1.05 var(--display);margin:.4em 0}
  .field time{display:block;margin-block-start:.75rem}
  .field a{display:inline-flex;min-block-size:2.75rem;align-items:center;max-inline-size:100%}
  .field footer{margin-block-start:var(--gap);padding-block:var(--gap);max-inline-size:48rem;margin-inline-start:auto}
  .field footer p{font-size:clamp(2rem,3.4vw,4rem);line-height:1.12}
  .field .find{display:flex;gap:0 1.25rem;flex-wrap:wrap;margin-block-start:var(--row)}
  @media(min-width:46rem){.field figure{grid-template-columns:55% minmax(0,1fr)}.field h1{font-size:clamp(3rem,38vw / (var(--wide) * var(--display-set)),15rem)}}
  @media(prefers-reduced-motion:reduce){.field svg{transition:none}}
  @media print{.field svg{scale:1!important;max-block-size:30rem}.field li{break-inside:avoid}}
  `
};

// public/js/maker/templates/gazette.js
var dice = (name) => {
  let n2 = [...name].reduce((sum, c) => sum * 31 + c.codePointAt(0) >>> 0, 7);
  return () => (n2 = n2 * 1664525 + 1013904223 >>> 0) / 2 ** 32;
};
var LAND = { hills: [52, 0], mountains: [88, 1], city: [56, 2], sea: [3, 0], fields: [18, 0], desert: [46, 1] };
function engraving(me) {
  const roll = dice(me.name), [tall, kind] = LAND[me.view] ?? LAND.hills, sun = 600 + (roll() - 0.5) * 420, r = 40 + roll() * 16, rays = 20 + Math.floor(roll() * 5) * 2;
  const range = (k) => {
    const base = 96 + k * 24, high = tall * (1 - k * 0.28), [a2, b, c, d] = [roll() * 6, roll() * 6, 420 + roll() * 380, 150 + roll() * 150];
    let y = 0, until = 0, d0 = "";
    for (let x = 0; x <= 1200; x += kind === 2 ? 1 : 15) {
      if (kind === 2) {
        if (x < until) continue;
        until = x + 12 + roll() * 46;
        y = base - high * roll() ** 1.6;
        d0 += `${d0 ? "V" : "M0 "}${y.toFixed()}H${Math.min(1200, until).toFixed()}`;
        continue;
      }
      const wave = kind === 1 ? (1 - Math.abs(Math.sin(x / c * 3 + a2))) * (0.55 + 0.45 * Math.sin(x / d + b)) : 0.5 + 0.3 * Math.sin(x / c * 6.3 + a2) + 0.2 * Math.sin(x / d * 6.3 + b);
      d0 += `${x ? "L" : "M"}${x} ${(base - high * wave).toFixed()}`;
    }
    return html`<pattern id="cut-${k}" width="${7 - k * 1.5}" height="${7 - k * 1.5}" patternUnits="userSpaceOnUse" patternTransform="rotate(${[0, -32, 38][k]})"><path d="M0 1H7" stroke-width="${1 + k * 0.55}"/></pattern>
<path d="${d0}V170H0Z" fill="var(--paper)" stroke="none"/>
<path d="${d0}V170H0Z" fill="url(#cut-${k})" stroke-width="2.5"/>
`;
  };
  return html`<svg viewBox="0 0 1200 164" preserveAspectRatio="xMidYMax slice" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
${Array.from({ length: 9 }, (_, i) => html`<path d="M0 ${10 + i * 9}H1200" stroke-dasharray="${[0, 1, 2, 3].map(() => (30 + roll() * 240).toFixed()).join(" ")}"/>\n`)}
<circle cx="${sun.toFixed()}" cy="92" r="${(r + 40).toFixed()}" fill="var(--paper)" stroke="none"/>
${Array.from({ length: rays + 1 }, (_, i) => html`<path transform="translate(${sun.toFixed()} 92) rotate(${(-90 + i * 180 / rays).toFixed(1)})" d="M0 -${(r + 7).toFixed()}V-${(r + (i % 2 ? 20 : 34)).toFixed()}" stroke-width="${i % 2 ? 1.2 : 2.2}"/>\n`)}
<circle cx="${sun.toFixed()}" cy="92" r="${r.toFixed()}" stroke-width="2.5"/>
${Array.from({ length: 2 + Math.floor(roll() * 4) }, () => {
    const [x, y] = [sun + (roll() < 0.5 ? -1 : 1) * (90 + roll() * 200), 18 + roll() * 34];
    return html`<path d="M${x.toFixed()} ${y.toFixed()}q5 -7 10 0q5 -7 10 0" stroke-width="2"/>\n`;
  })}
${[0, 1, 2].map(range)}</svg>`;
}
var gazette_default = {
  id: "gazette",
  name: "Gazette",
  says: "Your name tops the front page and your day makes the headline.",
  asks: ["lately", "photo", "deck", "view"],
  style: { palette: "carbon", type: "folio", shape: "cut", space: "regular", paper: "plain" },
  page(me) {
    const lead = me.days || me.own, size2 = lead.length > 190 ? "longest" : lead.length > 95 ? "long" : "";
    return html`
<main>
<header>
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${engraving(me)}
<div class="dateline">
<p>${me.words.gazette}</p>
${clock(me)}
</div>
</header>
<div class="fold">
${lead && html`<p class="headline ${size2}">${lead}</p>`}
${me.days && me.own && html`<p class="second">${me.own}</p>`}
${me.photo && html`<figure>
${photo(me)}
${me.alt && html`<figcaption>${me.alt}</figcaption>`}
</figure>`}
${section(me.words.lately, list(me.lately), "briefs")}
${deck(me)}
${(me.ask || me.links.length > 0) && html`<footer>
<h2>${me.words.classified}</h2>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</main>`;
  },
  css: `
/* The paper runs from one edge of the window to the other. Sizes in cqi follow its width, and --room is
   the space between one story and the next */
main { --room: clamp(1.1rem, 2.4cqi, 2.4rem); max-inline-size: 110rem; margin-inline: auto; padding: clamp(.75rem, 2cqi, 2rem) clamp(1rem, 2.6vw, 2.75rem) var(--gap); container-type: inline-size; }
/* The nameplate is as wide as the paper lets it be, up to a third of the paper's width in height.
   Only a real bold is used. A face that has none keeps the weight it has */
h1 { font-size: clamp(2rem, min(95cqi / (var(--wide) * var(--display-set)), max(32cqi, 12rem)), 34rem); line-height: .86; font-weight: 700; font-synthesis: none; letter-spacing: -.03em; text-align: center; text-wrap: wrap; hyphens: auto; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.3; letter-spacing: 0; }
svg { display: block; inline-size: 100%; block-size: clamp(5rem, 12cqi, 11rem); margin-block-start: clamp(.25rem, 1.2cqi, 1rem); border-block-end: .3rem solid; }
.dateline { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 2rem; padding-block: .55rem; border-block-end: var(--rule) solid; }
.dateline, figcaption, dt, footer h2 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* Below the nameplate the paper opens once, the way a folded one does */
.fold { display: grid; gap: var(--room) 0; padding-block-start: calc(var(--room) * 1.2); transform-origin: center top; animation: unfold .5s cubic-bezier(.18,.68,.28,1); }
.fold > * { grid-column: 1 / -1; min-inline-size: 0; margin: 0; }
@keyframes unfold { from { transform: perspective(90rem) rotateX(-23deg); opacity: .4; } }

/* The headline is their day, set across every column, with the second line of the story under it */
.headline { font: var(--display-weight) clamp(2.5rem, 8.4cqi, 11rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.headline.long { font-size: clamp(2.1rem, 5.6cqi, 7.5rem); line-height: 1.02; }
.headline.longest { font-size: clamp(1.6rem, 3.3cqi, 4.5rem); line-height: 1.1; }
.headline:only-child { font-size: clamp(3rem, 10.4cqi, 13rem); }
.headline:lang(ar), .headline:lang(fa), .headline:lang(ur), .headline:lang(he) { line-height: 1.3; letter-spacing: 0; }
.second { max-inline-size: 34em; margin-block-start: calc(var(--room) * -.4); font-size: clamp(1.3rem, 2.5cqi, 2.4rem); line-height: 1.2; }

/* The short stories: what they're into lately, and each answer from the deck under its question */
.briefs, .deck { padding-block-start: var(--room); border-block-start: var(--rule) solid; }
.briefs h2, dd { margin: 0; font: var(--display-weight) clamp(1.5rem, 2.5cqi, 2.4rem)/1.08 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.briefs li { padding-block-start: .9rem; line-height: 1.3; }
.deck dt { margin-block-end: .4rem; color: var(--soft); }
.deck > :first-child dd { font-size: clamp(1.9rem, 4.4cqi, 4.25rem); line-height: 1; }
/* A short dash between one and the next */
.briefs li + li::before, .deck > div + div::before { content: ""; display: block; inline-size: 1.75rem; margin-block: .9rem; border-block-start: var(--rule) solid; }
.briefs li + li { padding-block-start: 0; }
.me { inline-size: 100%; filter: grayscale(1) contrast(1.1); }
figcaption { margin-block-start: .5rem; color: var(--soft); }

/* The last word is an advertisement, the way the back of a paper is */
footer { padding: clamp(1.25rem, 3.2cqi, 3rem); background: var(--ink); color: var(--paper); text-align: center; }
.ask { max-inline-size: 24em; margin: .5rem auto; font: var(--display-weight) clamp(1.75rem, 4.6cqi, 4.5rem)/1.04 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 1.75rem; }
.find a { max-inline-size: 100%; text-decoration-color: currentColor; }
footer :focus-visible { outline-color: var(--paper); }
@media (hover: hover) { footer a:hover { color: var(--paper); text-decoration-thickness: .25em; } }

/* On a wide paper the stories stand in columns with a rule between */
@container (min-width: 46rem) {
  /* With a picture: the picture takes the wide column and the short stories the narrow one beside it */
  .fold:has(figure) { grid-template-columns: minmax(0, 2.5fr) minmax(0, 1fr); grid-template-rows: repeat(4, auto) 1fr; }
  .fold > figure { grid-column: 1; grid-row: span 3; padding-block-start: var(--room); border-block-start: var(--rule) solid; }
  figure:has(~ :is(.briefs, .deck)) { padding-inline-end: var(--room); border-inline-end: var(--rule) solid; }
  .fold:has(figure) > :is(.briefs, .deck) { grid-column: 2; padding-inline-start: var(--room); }
  .fold:has(figure) > .briefs + .deck { padding-block-start: 0; border: 0; }
  .fold:has(figure) > .briefs + .deck::before { content: ""; display: block; inline-size: 1.75rem; margin-block-end: var(--room); border-block-start: var(--rule) solid; }
  .fold:has(figure) .deck > :first-child dd { font-size: clamp(1.9rem, 3.4cqi, 3.4rem); }
  /* Without one: the briefs run in columns of their own, and the answers stand side by side */
  .fold:not(:has(figure)) .briefs ul { columns: 3 15rem; column-gap: calc(var(--room) * 2); column-rule: var(--rule) solid; }
  .fold:not(:has(figure)) .briefs li { break-inside: avoid; padding-block: .5rem; }
  .fold:not(:has(figure)) :is(.briefs li, .deck > div)::before { content: none; }
  .fold:not(:has(figure)) .deck { display: flex; }
  .fold:not(:has(figure)) .deck > div { flex: 1; min-inline-size: 0; padding-inline: var(--room); }
  .fold:not(:has(figure)) .deck > div + div { border-inline-start: var(--rule) solid; }
  .fold:not(:has(figure)) .deck > :first-child { flex: 2; padding-inline-start: 0; }
}
@media print {
  main { padding: 0; }
  .fold { animation: none; }
  footer { background: none; color: inherit; border: .2rem solid; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/directory.js
var year = (s) => s.match(/\d{4}/g)?.at(-1) ?? "";
function gather(me) {
  const rows2 = [];
  const add = (kind, r, when2, note) => rows2.push({
    kind,
    label: me.words[kind],
    name: r.name || r.alt || me.words[kind],
    href: r.href,
    note,
    when: when2,
    year: year(when2),
    photo: r.photo,
    alt: r.alt
  });
  for (const r of me.work) add("work", r, r.year, [r.about, r.did, r.after].filter(Boolean).join(" "));
  for (const r of me.made) add("made", r, r.year, r.about);
  for (const r of me.writing) add("writing", r, year(r.date), r.text[0]);
  for (const r of me.jobs) add("jobs", { name: [r.name, r.where].filter(Boolean).join(", ") }, r.years, r.better);
  return rows2.sort((a2, b) => b.year - a2.year);
}
var directory_default = {
  id: "index",
  name: "Index",
  says: "Your work and writing run like a timetable, sorted by year or kind.",
  asks: ["work", "made", "writing", "jobs", "photo", "deck"],
  style: { palette: "tomato", type: "broadside", shape: "cut", space: "tight", paper: "plain" },
  live: ["index"],
  page(me) {
    const rows2 = gather(me), kinds = [...new Set(rows2.map((r) => r.kind))];
    const filters = ["all", ...kinds];
    return html`
<main>
<header>
${clock(me)}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div class="bio">
${intro(me)}
</div>`}
${photo(me)}
</header>
${kinds.length > 1 && html`<div class="tools" hidden>
<div class="filters">
${filters.map((k) => html`<button type="button" data-filter="${k}" aria-pressed="${k === "all"}">${me.words[k]}</button>\n`)}
</div>
<select aria-label="${me.words.byKind}">
${filters.map((k) => html`<option value="${k}">${me.words[k]}</option>\n`)}
</select>
<div class="sort">
<button type="button" data-sort="year" aria-pressed="true">${me.words.byYear}</button>
<button type="button" data-sort="kind" aria-pressed="false">${me.words.byKind}</button>
</div>
</div>`}
${rows2.length > 0 && html`<ol>
${rows2.map((r, i) => html`<li${r.year === rows2[i - 1]?.year && html` class="same"`} data-order="${i}" data-kind="${r.kind}" data-year="${r.year}" style="view-transition-name: row-${i}">
<span class="year">${r.year}</span>
<h2>${named(r)}</h2>
${r.note && html`<p class="note">${r.note}</p>`}
<p class="kind">${r.label}${r.when !== r.year && html` <span>${r.when}</span>`}</p>
${r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`}
</li>
`)}
</ol>`}
${(me.deck.length > 0 || me.ask || me.links.length > 0) && html`<footer>
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
/* A timetable: one enormous name, then small exact rows that all keep to the same columns.
   --cols is those columns: the year, the name, what it was, and what kind of thing it is */
main { --fine: max(var(--small-size), 1.0625rem); max-inline-size: 100rem; margin-inline: auto; padding: clamp(.75rem, 2vw, 1.5rem) var(--gutter) clamp(3rem, 8vw, 6rem); container-type: inline-size; overflow-wrap: anywhere; font: var(--small-weight) var(--fine)/1.3 var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; }
header, li, .deck div { --cols: 3.6rem minmax(0, 1fr); display: grid; grid-template-columns: var(--cols); column-gap: clamp(.75rem, 2cqi, 2rem); }

header { padding-block-end: clamp(1.25rem, 3cqi, 2.5rem); border-block-end: .3rem solid var(--ink); }
header > * { grid-column: 1 / -1; }
/* With nothing to list yet, there's nothing for a rule to hold up */
header:only-child { border: 0; }
.clock { text-align: end; color: var(--soft); }
/* The name is as wide as the page, held back so the list still starts on the first screen */
h1 { margin-block: .08em .18em; margin-inline-start: max(-.05em, -.5rem); font-size: clamp(3rem, min(97cqi / (var(--wide) * var(--display-set)), 44vh), 40rem); line-height: .8; }
h1:is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { font-size: clamp(3rem, min(62cqi / var(--wide), 30vh), 40rem); line-height: 1.25; letter-spacing: 0; }
.bio { font: var(--text-weight) clamp(1.35rem, 1rem + 1.5cqi, 2.1rem)/1.12 var(--text); letter-spacing: var(--text-track); text-wrap: balance; }
.bio p + p { margin-block-start: .5em; color: var(--soft); }
.me { margin-block-start: 1.25rem; }

/* What to show and in what order. The one in use is printed in reverse, like the tab of a file */
.tools:not([hidden]), .sort, .filters { display: flex; flex-wrap: wrap; align-items: center; }
.filters { flex: 1; }
.tools button { min-block-size: 2.75rem; min-inline-size: 2.75rem; padding-inline: .7rem; color: var(--soft); }
.tools button:hover { color: var(--ink); }
.tools button[aria-pressed=true] { background: var(--ink); color: var(--paper); }
select { display: none; }

/* A year is printed once, the way a timetable prints the hour, and a rule is drawn only where the year changes */
li { position: relative; align-items: baseline; padding-block: .32rem; }
li[hidden] { display: none; }
li:not([hidden], .same) { margin-block-start: .5rem; padding-block-start: .45rem; border-block-start: max(var(--rule), 2px) solid var(--ink); }
/* Straight under the header's heavy rule, the first row needs none of its own */
header + ol > li:first-child { margin-block-start: 0; border: 0; }
li > * { grid-column: 2; }
.year { grid-column: 1; grid-row: 1 / span 3; font: var(--display-weight) 1.5rem/1 var(--display); letter-spacing: -.04em; }
.same .year { opacity: 0; }
h2 { font: var(--display-weight) 1em/1.3 var(--display); letter-spacing: var(--small-track); }
h2 a { text-decoration-thickness: .09em; text-underline-offset: .16em; }
/* The whole row is the link */
h2 a::after { content: ""; position: absolute; inset: 0; }
.note, .kind { color: var(--soft); }
/* An index points at things, so a long note is cut off after four lines */
.note { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; }
.kind span { display: block; }
li img { inline-size: 6rem; margin-block: .4rem; }

footer { margin-block-start: clamp(2.5rem, 7cqi, 6rem); padding-block-start: .6rem; border-block-start: .3rem solid var(--ink); }
/* With no rows between them, the header's rule is enough */
header + footer { margin-block-start: 0; padding-block-start: clamp(1.25rem, 3cqi, 2.5rem); border: 0; }
/* Their answers keep to the same columns as the rows above */
.deck { margin: 0 0 clamp(2rem, 5cqi, 4rem); }
.deck div { padding-block: .32rem; }
.deck :is(dt, dd) { grid-column: 2; margin: 0; }
dt { color: var(--soft); }
dd { font-family: var(--display); font-weight: var(--display-weight); }
.ask { max-inline-size: 18em; font: var(--display-weight) clamp(1.9rem, 1rem + 4.2cqi, 5rem)/.95 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-block-start: 1rem; }

/* With room, a row is one line across: year, name, what it was, kind, and its picture at the end */
@container (min-width: 52rem) {
  header, li, .deck div { --cols: 6.5rem minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, .62fr); }
  main:has(li img) :is(header, li, .deck div) { --cols: 6.5rem minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, .62fr) 4.5rem; }
  .bio { grid-column: 1 / 3; }
  .me { grid-column: 3 / -1; grid-row: 3; margin: 0; justify-self: end; inline-size: auto; max-block-size: 17rem; }
  .bio:has(+ .me) { align-self: end; }
  li > * { grid-row: 1; }
  .year { font-size: 1.9rem; }
  .note { grid-column: 3; }
  .kind { grid-column: 4; }
  li img { grid-column: 5; align-self: start; inline-size: 100%; margin: 0; }
  .deck dd { grid-column: 2 / 4; }
  .deck dt { grid-column: 4 / -1; grid-row: 1; }
}
@container (max-width: 51.99rem) {
  .filters { display: none; }
  select { display: block; flex: 1; min-inline-size: 0; min-block-size: 2.75rem; field-sizing: content; font: inherit; border: 0; color: var(--ink); background: var(--paper); }
}
/* The rows slide to their new places when the list is sorted */
::view-transition-group(*) { animation-duration: .32s; animation-timing-function: cubic-bezier(.3, .8, .2, 1); }
@media print {
  .tools:not([hidden]) { display: none; }
  li[hidden] { display: grid; }
  .note { display: block; }
  li { break-inside: avoid; }
  ol > li:first-child { margin-block-start: 0; border: 0; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/interview.js
var cls2 = (name) => name && html` class="${name}"`;
var length = (text) => [...text].length > 170 ? "longest" : [...text].length > 85 ? "long" : "";
var asked = (question, answer, name, holds = -1) => answer && html`<div${cls2(name)}${holds > -1 && html` data-holds="${holds}"`}>
<dt><bdi>${question}</bdi></dt>
<dd>${answer}</dd>
</div>
`;
var pulled = (lift) => {
  const inside = html`<span class="about">${lift[0].label}</span> <span class="said">${lift[0].answer}</span>`;
  return lift.length > 1 ? html`<button class="pull" type="button" data-pulls="${JSON.stringify(lift.map((d) => [d.answer, d.label]))}">${inside}</button>` : html`<p class="pull">${inside}</p>`;
};
var interview_default = {
  id: "interview",
  name: "Interview",
  says: "Your answers run as an interview, with the questions left in.",
  asks: ["deck", "made", "lately", "photo", "hellos"],
  style: { palette: "pool", type: "folio", shape: "cut", space: "regular", paper: "plain" },
  live: ["interview"],
  page: (me) => {
    const deck2 = me.deck.filter((d) => d.answer && d.label);
    const lift = deck2.filter((d) => [...d.answer].length <= 60);
    const [first, second] = me.days ? [[me.words.qdays, me.days], [me.words.qown, me.own]] : [[me.words.qown, me.own], []];
    return html`
<main>
<header>
<div>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
</div>
${clock(me)}
</header>
${first[1] && html`<dl class="opening ${length(first[1])}">
${asked(...first)}</dl>`}
${(me.photo || second[1] || me.made.length > 0 || me.lately.length > 0) && html`<div class="spread">
${me.photo && html`<figure>
${photo(me)}
</figure>`}
<dl>
${asked(...second)}${asked(me.words.made, me.made.length > 0 && html`<ul>
${me.made.map((t) => html`<li>${t.href ? html`<a href="${t.href}">${t.name || t.alt || me.words.made}</a>` : t.name || t.alt || me.words.made}${t.about && html` <span>${t.about}</span>`}</li>\n`)}</ul>`)}${asked(me.words.lately, me.lately.length > 0 && html`<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>`)}</dl>
</div>`}
${lift.length > 0 && pulled(lift)}
${(deck2.length > (lift.length ? 1 : 0) || me.ask || me.links.length > 0) && html`<div class="spread">
<dl>
${deck2.filter((d) => d !== lift[0]).map((d) => asked(d.label, d.answer, "", lift.indexOf(d)))}${asked(me.words.qask, me.ask, "last")}</dl>
${find(me)}
</div>`}
</main>`;
  },
  css: `
/* A magazine spread. The words keep to a column on the far side of the page, a picture takes the near
   side, and the two largest answers run across both. --edge is the room at the sides */
main { --edge: clamp(1.25rem, 5vw, 5rem); --gutter: clamp(2rem, 6cqi, 6rem); max-inline-size: 100rem; margin-inline: auto; padding: clamp(1.25rem, 3.5vw, 3rem) var(--edge) clamp(3rem, 8vw, 7rem); container-type: inline-size; }
header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .5rem 2rem; }
h1 { font-size: clamp(2rem, 4.2cqi, 3.75rem); line-height: 1; }
.hi, .clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
/* A name with nothing after it yet is the whole page */
header:only-child { display: block; }
header:only-child h1 { font-size: clamp(3rem, min(92cqi / (var(--wide) * var(--display-set)), 44cqi), 32rem); line-height: .9; }

dl, dd, figure { margin: 0; }
/* Two voices at one size. The questions are in the plain letters and the accent color, the answers in the display letters and ink */
dt, dd, .about { font: var(--display-weight) clamp(1.5rem, 2.7cqi, 2.4rem)/1.14 var(--display); letter-spacing: calc(var(--display-track) / 2); }
dt, .about { color: var(--accent); font: var(--text-weight) clamp(1.26rem, 2.27cqi, 2rem)/1.2 var(--text); letter-spacing: var(--text-track); }
dt { margin-block-end: .3em; }
/* The opening answer, enormous, in their own quotation marks. The first mark hangs outside the edge of the words */
.opening { margin-block-start: clamp(2.5rem, 9cqi, 8rem); }
.opening dd, .said { font: var(--display-weight) clamp(3rem, 9.8cqi, 12.5rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; quotes: auto; text-indent: -.42em; padding-inline-start: .42em; margin-inline-start: -.42em; }
.opening dd::before, .said::before { content: open-quote; }
.opening dd::after, .said::after { content: close-quote; }
.opening.long dd { font-size: clamp(2.1rem, 6cqi, 8rem); line-height: 1.02; }
.opening.longest dd { font-size: clamp(1.6rem, 3.6cqi, 5rem); line-height: 1.1; }
:is(.opening dd, .said, h1):is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { line-height: 1.35; letter-spacing: 0; }

/* The rest of the talk, each question over its answer */
.spread { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); column-gap: var(--gutter); align-items: start; margin-block-start: clamp(3rem, 9cqi, 8rem); }
.spread > * { grid-column: 2; }
.spread > figure { grid-column: 1; grid-row: 1 / span 2; position: sticky; inset-block-start: 1.5rem; }
/* The picture runs off the near edge of the page */
.me { inline-size: calc(100% + var(--edge)); max-inline-size: none; margin-inline-start: calc(-1 * var(--edge)); }
.spread div + div { margin-block-start: clamp(2rem, 4cqi, 3.5rem); }
dd li + li { margin-block-start: .6rem; }
dd li span { display: block; margin-block-start: .15rem; color: var(--soft); font: var(--text-weight) var(--text-size)/var(--text-lead) var(--text); letter-spacing: var(--text-track); }
dd a { text-decoration-thickness: .06em; }
.last dd { font-size: clamp(2rem, 5cqi, 4.75rem); line-height: 1.02; letter-spacing: var(--display-track); text-wrap: balance; }
/* Where to find them comes straight after the last answer, in the same voice */
.find { display: flex; flex-wrap: wrap; gap: 0 2rem; margin-block-start: clamp(1rem, 2cqi, 1.75rem); font: var(--display-weight) clamp(1.3rem, 2.2cqi, 1.9rem)/1.2 var(--display); letter-spacing: calc(var(--display-track) / 2); }

/* The line lifted out, across the whole spread */
.pull { display: block; inline-size: 100%; margin-block-start: clamp(3rem, 9cqi, 8rem); color: var(--accent); text-align: start; }
.about, .said { display: block; }
.about { margin-block-end: .3em; color: var(--ink); }
.said { font-size: clamp(2.4rem, 8cqi, 10.5rem); overflow-wrap: anywhere; }
.pull span { transition: opacity .2s, translate .2s; }
/* The script fades one line out before it swaps in the next */
.pull.leaving span { opacity: 0; translate: 0 .5rem; }

/* On a narrow page everything takes the full width, and the picture runs off both edges */
@container (max-width: 44rem) {
  .spread { display: block; }
  .spread > figure { position: static; margin-block-end: 2.5rem; }
  .me { inline-size: calc(100% + 2 * var(--edge)); }
}
@media print {
  main { padding: 0; }
  /* Nothing hangs past the edge of a sheet of paper */
  .opening dd, .said { margin-inline-start: 0; }
  .spread > figure { position: static; }
  .spread div { break-inside: avoid; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; font-size: 1rem; }
  .find a { display: block; min-block-size: 0; }
}`
};

// public/js/maker/templates/letter.js
function postage(name) {
  let n2 = 19;
  for (const c of name) n2 = n2 * 31 + c.codePointAt(0) >>> 0;
  const next = (max) => (n2 = n2 * 16807 % 2147483647) % max;
  const repeat = (count, draw2) => Array.from({ length: count }, (_, i) => draw2(i));
  const sun = 62 + next(140);
  const ridge = (y) => `M0 ${y} ` + repeat(15, (i) => `L${20 * i} ${y - next(42)}`).join(" ") + " V332 H0Z";
  return html`<svg viewBox="0 0 600 470" aria-hidden="true">
    <g class="stamp" transform="translate(272 65) rotate(8 139 166)" fill="var(--accent)">
      <path d="M0 0H278V332H0Z"/>
      <path d="M0 0H278V332H0Z" fill="none" stroke="var(--paper)" stroke-width="10" stroke-linecap="round" stroke-dasharray=".1 13.8"/>
      <svg x="15" y="15" width="248" height="302" viewBox="0 0 248 302" overflow="hidden">
        <path fill="var(--paper)" d="M0 0H248V302H0Z"/>
        ${repeat(39, (i) => html`<path d="M0 ${i * 6}h248" stroke="var(--accent)" stroke-width="${3.8 - i * 0.08}"/>`)}
        <circle cx="${sun}" cy="92" r="${43 + next(27)}" stroke="var(--paper)" stroke-width="6"/>
        ${[237, 258, 282].map((y) => html`<path d="${ridge(y)}" stroke="var(--paper)" stroke-width="4"/>`)}
        <g transform="rotate(${next(34) - 17} 124 142)" fill="var(--ink)" stroke="var(--paper)" stroke-linejoin="round" stroke-width="3">
          <path d="M20 204Q62 159 85 124Q62 70 11 28Q82 44 120 108Q135 103 148 116L169 123L147 129Q144 136 137 141Q188 127 245 68Q229 139 149 157Q103 163 41 239L74 174Z"/>
          <path d="M49 57L94 108M67 62L105 108M169 145L221 107M188 132L223 98M76 164L110 138" fill="none" stroke-width="2"/>
          <circle cx="139" cy="121" r="2"/>
        </g>
      </svg>
    </g>
    <g class="cancel" transform="translate(225 294) rotate(-12)" fill="none" stroke="var(--ink)" stroke-width="4">
      ${repeat(5, (i) => html`<path d="M-218 ${i * 18 - 36}q27 -15 54 0t54 0t54 0t54 0t54 0t54 0t54 0"/>`)}
      <circle r="97"/>
      <circle r="87" stroke-width="2"/>
      <path d="M-32 -56h64M-32 56h64"/>
      ${[-66, 66].map((y) => html`<path transform="translate(0 ${y})" fill="var(--ink)" stroke="none" d="M0 -16L4 -4L16 0L4 4L0 16L-4 4L-16 0L-4 -4Z"/>`)}
    </g>
  </svg>`;
}
var letter_default = {
  id: "letter",
  name: "Letter",
  says: "The whole page is a letter to one reader, signed by you.",
  asks: ["letter", "to", "bye", "signature", "ps"],
  style: {
    palette: "postmark",
    type: "margins",
    shape: "cut",
    space: "open",
    paper: "plain"
  },
  live: ["letter"],
  page(me) {
    const extra = (line) => line && !me.letter.includes(line);
    const body = [...[me.days, me.own].filter(extra), ...me.letter, ...[me.ask].filter(extra)];
    return html`<main class="letter">
    <figure>
      ${postage(me.name)}
    </figure>
    <article${me.letter.length === 0 && raw(' class="short"')}>
      ${me.to && html`<p class="dear">${me.words.dear.replace("{to}", () => me.to)}</p>`}
      ${prose(body)}
      ${me.bye && html`<p class="bye">${me.bye}</p>`}
      <h1 style="--wide: ${wide(me.name)}">
        <button class="signature" type="button" aria-label="${me.name}. ${me.words.replay}">
          ${me.signature && html`<svg viewBox="0 0 144 64" aria-hidden="true">
            ${me.signature.split(/(?=M)/).filter(Boolean).map((d) => html`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`)}
          </svg>`}
          <span>${me.name}</span>
        </button>
      </h1>
      ${me.ps && html`<p>${me.words.ps} ${me.ps}</p>`}
      ${find(me)}
    </article>
  </main>`;
  },
  css: `
  .letter{
    display:grid;
    align-items:center;
    min-block-size:96svh;
    padding:var(--gutter);
    overflow-wrap:anywhere;
  }
  .letter figure{margin:0;align-self:center}
  .letter figure>svg,.letter button svg{
    display:block;
    inline-size:100%;
    overflow:visible;
  }
  .letter article{
    min-inline-size:0;
    max-inline-size:min(31em,100%);
    font-size:clamp(1.125rem,var(--text-size),1.375rem);
    line-height:1.5;
  }
  .letter .short{font-size:clamp(1.375rem,2.1vw,2.125rem);line-height:1.4}
  .letter p{margin:0 0 var(--row)}
  .letter .dear{
    font:var(--display-weight) clamp(2rem,3.3vw,4rem)/1.3 var(--display);
    margin-block-end:var(--gap);
  }
  .letter .bye{margin-block:var(--gap) 0}
  .letter h1{
    margin:0;
    font-size:clamp(2.5rem,min(86vw / (var(--wide) * var(--display-set)),30vw),12rem);
    line-height:1.22;
  }
  .letter button{
    display:block;
    max-inline-size:100%;
    min-inline-size:2.75rem;
    text-align:start;
    overflow-wrap:anywhere;
    letter-spacing:inherit;
  }
  .letter button svg{
    inline-size:min(100%,21rem);
    color:var(--accent);
  }
  .letter span{display:block}
  .letter svg+span{
    font:var(--text-size)/1.4 var(--text);
    letter-spacing:normal;
  }
  .letter h1+p,.letter .find{margin-block-start:var(--gap)}
  .letter .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
    font-size:1.125rem;
  }
  .letter .find a{max-inline-size:100%}
  @media(min-width:48rem){
    .letter{grid-template-columns:42% 55%;justify-content:space-between}
    .letter figure{
      grid-area:1/2;
      position:sticky;
      inset-block-start:8svh;
      align-self:start;
    }
    .letter article{grid-area:1/1}
    .letter h1{font-size:clamp(2.5rem,min(38vw / (var(--wide) * var(--display-set)),15vw),13rem)}
  }
  @media(max-width:47.99rem){
    .letter{align-content:center;gap:var(--row)}
    .letter figure{
      margin-inline:calc(-.65 * var(--gutter));
      padding-block:18vw 16vw;
    }
    .letter .stamp{
      transform:translate(151px,-12px) scale(1.44) rotate(8deg);
      transform-origin:139px 166px;
    }
    .letter .cancel{
      transform:translate(278px,407px) rotate(-12deg) scale(1.22);
    }
  }
  @media print{
    .letter{display:block;min-block-size:0}
    .letter figure{
      position:static;
      inline-size:42%;
      margin-inline-start:auto;
    }
  }
  `
};

// public/js/maker/templates/loom.js
function cloth(name) {
  const letters2 = Array.from(name, (c) => c.codePointAt(0));
  const seed = letters2.reduce((n2, c) => n2 * 31 + c >>> 0, 17);
  const repeat = (n2, fn) => Array.from({ length: n2 }, (_, i) => fn(i));
  const colors = ["var(--accent)", "var(--paper)", "var(--ink)", "var(--paper)"];
  function draft(k) {
    const step = 2 + (seed + k) % 4;
    const width = 7 + (seed + 3 * k) % 7;
    const paths = ["", "", ""];
    for (let y = 0; y < 19; y++) {
      let start = 0;
      let previous;
      for (let x = 0; x <= 35; x++) {
        const d = Math.abs(width - x % (2 * width));
        const thread = letters2[(x + y + k) % letters2.length];
        const band = Math.floor((d + y + k * Math.abs(d - y)) / step);
        const color = y < 2 ? y : y === 4 || (y + d) % width === 0 ? 2 : thread % 5 === y % 5 && d % 3 === 0 ? 0 : (band + seed % 3) % 4;
        if (color !== previous || x === 35) {
          if (x > 0 && previous % 2 === 0) {
            paths[previous] += `M${start * 10} ${y * 10}H${x * 10}v10H${start * 10}Z`;
          }
          start = x;
          previous = color;
        }
      }
    }
    return html`<path fill="var(--paper)" d="M0 0H350V190H0Z"/>
      ${[0, 2].map((i) => html`<path fill="${colors[i]}" d="${paths[i]}"/>`)}`;
  }
  return html`<svg viewBox="-30 -37 760 499" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-26 -19H726" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/>
    ${repeat(20, (i) => html`<path d="M${i * 35 + 5} 1v-21q0 -10 10 -10h5q10 0 10 10v21" fill="${colors[(seed + i) % 3]}" stroke="var(--ink)" stroke-width="2"/>`)}
    <defs>
      <pattern id="yarn" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 1h3M3 4h3" stroke="var(--ink)" stroke-opacity=".36" stroke-width="1.5"/>
        <path d="M1 3v3M4 0v3" stroke="var(--paper)" stroke-opacity=".5"/>
      </pattern>
      ${repeat(3, (i) => html`<g id="draft${i}">${draft(i)}</g>`)}
    </defs>
    ${repeat(3, (i) => html`<g class="weft" opacity="${i === 0 ? 1 : 0}">
      <use href="#draft${i}"/>
      <use href="#draft${i}" transform="translate(700 0) scale(-1 1)"/>
      <use href="#draft${i}" transform="translate(0 380) scale(1 -1)"/>
      <use href="#draft${i}" transform="translate(700 380) scale(-1 -1)"/>
    </g>`)}
    <path d="M0 0H700V380H0Z" fill="url(#yarn)"/>
    ${repeat(35, (i) => {
    const len = 36 + (letters2[i % letters2.length] + i * 7) % 29;
    return html`<g transform="translate(${10 + i * 20} 380)" stroke="${colors[i % 3 ? 2 : 0]}" fill="none">
        <path d="M-7 0L0 13L7 0M0 10v${len}M0 14l-6 ${len}M0 14l6 ${len}" stroke-width="3"/>
        <path d="M-4 14h8" stroke-width="5"/>
      </g>`;
  })}
  </svg>`;
}
var loom_default = {
  id: "loom",
  name: "Loom",
  says: "The letters of your name set the pattern of a woven hanging.",
  asks: [],
  style: {
    palette: "blueprint",
    type: "daily",
    shape: "cut",
    space: "open",
    paper: "plain"
  },
  live: ["loom"],
  page: (me) => html`<main class="loom">
    <figure>
      <button type="button" aria-label="${me.words.weave}">
        ${cloth(me.name)}
      </button>
    </figure>
    <article>
      <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
      ${intro(me)}
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </article>
  </main>`,
  css: `
  .loom{
    padding:var(--gap) var(--gutter);
    overflow-wrap:anywhere;
  }
  .loom figure{
    margin:0 auto;
    max-inline-size:min(72rem,105svh);
  }
  .loom button,.loom svg{
    display:block;
    inline-size:100%;
  }
  .loom svg{aspect-ratio:760/499}
  .loom article{
    display:grid;
    gap:var(--row);
    margin-block-start:var(--row);
    grid-template-columns:minmax(0,1fr);
  }
  .loom h1{
    margin:0;
    font-size:clamp(2.25rem,88vw / (var(--wide) * var(--display-set)),14rem);
    line-height:1;
  }
  .loom p{
    max-inline-size:27em;
    margin:0;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .loom .ask{
    font:var(--display-weight) clamp(1.625rem,3vw,3rem)/1.18 var(--display);
    margin-block-start:var(--gap);
    color:var(--accent);
  }
  .loom .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
  }
  .loom a{max-inline-size:100%}
  @media(min-width:46rem){
    .loom article{
      grid-template-columns:1fr 1fr;
      align-items:start;
      column-gap:var(--gap);
    }
    .loom h1{grid-row:1/6;font-size:clamp(3rem,46vw / (var(--wide) * var(--display-set)),15rem)}
    .loom article>:not(h1){grid-column:2}
  }
  @media(max-width:35rem){
    .loom figure{margin-inline:calc(var(--gutter)*-.7)}
    .loom svg{aspect-ratio:1/1.16}
  }
  `
};

// public/js/maker/templates/notebook.js
var dated = (me, date) => {
  const when2 = /^\d{4}-\d\d-\d\d$/.test(date) ? /* @__PURE__ */ new Date(`${date}T12:00:00Z`) : NaN;
  if (isNaN(when2)) return date && html`<p class="note">${date}</p>`;
  return html`<p class="note"><time datetime="${date}">${when2.toLocaleDateString(me.lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></p>`;
};
var address = (href) => {
  let said = href;
  try {
    said = decodeURI(href);
  } catch {
  }
  return said.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
};
var cls3 = (name) => name && html` class="${name}"`;
var entry = (me, w, i) => html`<article id="piece-${me.writing.length - i}">
${dated(me, w.date)}
${w.text.length > 0 && w.name ? html`<details${i === 0 && html` open`}>
<summary><h2>${w.name}</h2></summary>
${prose(w.text)}
${w.href && html`<p class="from"><a href="${w.href}">${address(w.href)}</a></p>`}
</details>` : html`<div>
${w.name && html`<h2>${w.href ? html`<a href="${w.href}">${w.name}</a>` : w.name}</h2>`}
${prose(w.text)}
</div>`}
</article>
`;
var notebook_default = {
  id: "notebook",
  name: "Notebook",
  says: "Your writing opens on the page, dated, with a ribbon to keep your place.",
  asks: ["writing", "hellos", "lately", "deck", "photo"],
  style: { palette: "rosewood", type: "almanac", shape: "cut", space: "regular", paper: "plain" },
  live: ["notebook"],
  // Things made are left out here. In a notebook the writing is what was made
  page: (me) => html`
<main>
<header style="--wide: ${wide(me.name)}">
${me.hellos.length > 0 && html`<p class="note">${hello(me)}</p>`}
<div>
<h1>${me.name}</h1>
${me.days && html`<p class="opening">${me.days}</p>`}
${me.own && html`<p${cls3(!me.days && "opening")}>${me.own}</p>`}
</div>
</header>
${me.writing.length > 0 && html`<section aria-label="${me.words.writing}">
${me.writing.map((w, i) => entry(me, w, i))}</section>`}
${me.lately.length > 0 && html`<section class="aside">
<h2 class="note">${me.words.lately}</h2>
<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>
</section>`}
${me.deck.length > 0 && html`<dl>
${me.deck.map((d) => html`<div class="aside">\n<dt class="note">${d.label}</dt>\n<dd>${d.answer}</dd>\n</div>\n`)}</dl>`}
${(me.photo || me.ask || me.links.length > 0 || me.city) && html`<footer>
${photo(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`,
  css: `
/* A page for reading. The words keep to one column, with a margin beside it for dates and other small notes.
   --margin is how wide the margin is, and --between is the room between it and the words, where the ribbon lies */
main { --margin: 0rem; --between: 0rem; --read: max(var(--text-size), 1.25rem); position: relative; box-sizing: content-box; max-inline-size: calc(var(--margin) + var(--between) + 34 * var(--read)); min-block-size: 100vh; min-block-size: 100dvh; margin-inline: auto; padding-inline: 2.75rem min(var(--gutter), 5vw); font-size: var(--read); line-height: max(var(--text-lead), 1.55); font-variant-numeric: oldstyle-nums; }
/* The ribbon. It hangs from the top of the page until the script lays it down to a piece of writing, by setting --place */
main::after { content: ""; position: absolute; inset-block-start: 0; inset-inline-start: calc(max(2.75rem, var(--margin) + var(--between) / 2 + min(var(--gutter), 5vw)) - 1.9rem); inline-size: 1.05rem; block-size: calc(var(--place, 5.5rem) + 3.1rem); background: var(--accent); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - .55rem), 0 100%); transition: block-size .7s cubic-bezier(.2, .9, .25, 1); }

/* Every part of the page is laid out the same way: small notes in the margin, words in the column */
header, article, .aside, footer { display: grid; grid-template-columns: var(--margin) minmax(0, 1fr); column-gap: var(--between); }
header > *, article > *, .aside > *, footer > * { grid-column: 2; min-inline-size: 0; }
.note, .clock, .from { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: normal; }

header { --most: clamp(3.5rem, 1.6rem + 8vw, 7.75rem); --name: max(1.75rem, min(var(--most), min(100vw - 4.25rem, 34 * var(--read)) / (var(--wide) * var(--display-set)))); padding-block: clamp(4.5rem, 13vw, 8.5rem) clamp(2.5rem, 7vw, 4.5rem); }
h1 { margin-inline-start: -.04em; font-size: var(--name); line-height: .96; overflow-wrap: break-word; hyphens: auto; }
/* A notebook with nothing written in it yet is still a first page: the name and the sentence sit low on it */
header:only-child { --most: clamp(4.5rem, 1.5rem + 14vw, 12rem); box-sizing: border-box; min-block-size: 100vh; min-block-size: 100dvh; align-content: end; padding-block-end: clamp(4rem, 16vh, 9rem); }
header p:not(.note) { margin-block-start: .9rem; }
/* Their first sentence opens the notebook the way a chapter opens, with its first letter three lines tall */
.opening { margin-block-start: 1.75rem; font-size: 1.5em; line-height: 1.34; text-wrap: pretty; }
/* A short sentence is given the height of its letter, so the next one starts under it and not beside it */
.opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { min-block-size: 4.02em; }
.opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he))::first-letter { -webkit-initial-letter: 3; initial-letter: 3; margin-inline-end: .1em; color: var(--accent); font-family: var(--display); font-weight: var(--display-weight); }
/* Where the browser can't size a first letter by lines, it's floated at about the same height */
@supports not ((initial-letter: 3) or (-webkit-initial-letter: 3)) { .opening:not(:lang(ar), :lang(fa), :lang(ur), :lang(he))::first-letter { float: inline-start; padding-inline-end: .1em; font-size: 4.3em; line-height: .78; } }

article { padding-block: 1.1rem; }
/* The title is what you press, and it's larger while its piece is open. The cross beside it turns into a bar */
h2:not(.note) { font: var(--display-weight) clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem)/1.12 var(--display); letter-spacing: var(--display-track); transition: font-size .3s; }
[open] h2 { font-size: clamp(2.1rem, 1.3rem + 3.4vw, 3.6rem); line-height: 1.04; }
h2 a { text-decoration-thickness: .06em; }
summary { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; min-block-size: 2.75rem; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ""; flex: none; inline-size: 1rem; block-size: 1rem; color: var(--accent); background: linear-gradient(currentColor 0 0) center / 100% .125rem no-repeat, linear-gradient(currentColor 0 0) center / .125rem 100% no-repeat; transition: rotate .3s; }
[open] > summary { margin-block: 1rem 1.5rem; }
[open] > summary::after { rotate: 180deg; background-size: 100% .125rem, .125rem 0; }
/* Set the way a book is: the first paragraph starts at the edge, and each one after it starts a little way in */
article p:not(.note, .from) { text-wrap: pretty; hyphens: auto; }
article p:not(.note, .from) + p:not(.from) { text-indent: 1.6em; }
article div p { margin-block-start: .5rem; text-indent: 0; }
.from { margin-block-start: 1rem; }
.from a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
/* Where the browser can, a piece opens smoothly */
@supports (interpolate-size: allow-keywords) {
  main { interpolate-size: allow-keywords; }
  details::details-content { block-size: 0; overflow: clip; transition: block-size .4s, content-visibility .4s allow-discrete; }
  details[open]::details-content { block-size: auto; }
}

/* After the writing: what they're into, their answers, a picture, and the last word */
section + section, dl { margin-block: clamp(2.5rem, 7vw, 4.5rem) 0; }
dd { margin: 0; }
.aside + .aside { margin-block-start: 1.5rem; }
.aside :is(li, dd) { font: var(--display-weight) 1.35em/1.25 var(--display); letter-spacing: calc(var(--display-track) / 2); }
.aside li + li { margin-block-start: .35rem; }
footer { padding-block: clamp(2.5rem, 7vw, 4.5rem) clamp(3rem, 9vw, 6rem); }
.me { inline-size: 100%; margin-block-end: clamp(2rem, 5vw, 3rem); }
.ask { font: var(--display-weight) clamp(1.75rem, 1.2rem + 2.4vw, 2.75rem)/1.1 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: .75rem; }
.clock { margin-block-start: .5rem; }

/* On a narrow page the notes sit over what they belong to. With room they move out into the margin,
   and a date stays in view while its piece is read */
@media (max-width: 53.99rem) { .note { margin-block-end: .25rem; } }
@media (min-width: 54rem) {
  main { --margin: 11rem; --between: 4.5rem; padding-inline-start: min(var(--gutter), 5vw); }
  .note { grid-column: 1; grid-row: 1 / span 9; align-self: start; padding-block-start: .5em; text-align: end; }
  article > .note { position: sticky; inset-block-start: 1rem; padding-block-start: .85rem; }
  article:has([open]) > .note { padding-block-start: 2.6rem; }
  header > .note { padding-block-start: calc(var(--name) * .6); }
  /* The picture takes the margin as well as the column */
  .me { grid-column: 1 / -1; }
}
@media print {
  main { min-block-size: 0; }
  main::after, summary::after { display: none; }
  /* The script opens every piece for the printer, and they must be open at once, not on their way */
  details::details-content { transition: none; }
  article { break-inside: avoid-page; }
  .from a::after { content: none; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`
};

// public/js/maker/templates/now.js
var when = (me) => {
  const day = /* @__PURE__ */ new Date(`${me.updated}T12:00:00Z`);
  return me.updated && !isNaN(day) ? day : null;
};
var say = (me, parts) => when(me).toLocaleDateString(me.lang, { ...parts, timeZone: "UTC" });
var updated = (me) => {
  const [before, after = ""] = me.words.updated.split("{date}");
  return html`<p>${before}<time datetime="${me.updated}">${say(me, { day: "numeric", month: "long", year: "numeric" })}</time>${after}</p>`;
};
var days = (me) => {
  const day = when(me).getUTCDate(), last = new Date(Date.UTC(when(me).getUTCFullYear(), when(me).getUTCMonth() + 1, 0)).getUTCDate();
  return html`<svg class="days" viewBox="0 0 ${last * 10 - 7} 20" preserveAspectRatio="none" aria-hidden="true">
${Array.from({ length: last }, (_, i) => html`<rect${i + 1 === day && html` class="today"`} x="${i * 10}" width="3" height="${i + 1 === day ? 20 : i + 1 < day ? 14 : 5}"/>\n`)}</svg>`;
};
var now_default = {
  id: "now",
  name: "Now",
  says: "A dated page says what you’re up to and what you’re saying no to.",
  asks: ["lately", "no", "updated", "hellos"],
  style: { palette: "pollen", type: "survey", shape: "cut", space: "regular", paper: "plain" },
  live: ["now"],
  // Things made, photos and the deck are left out. This page is only about this month
  page: (me) => html`
<main>
<header>
<div class="top">
<h1 style="--wide: ${wide(me.name)}">${hello(me)} ${me.name}</h1>
${clock(me)}
</div>
${when(me) && html`<p class="month" style="--wide: ${wide(say(me, { month: "long" }))}">
${days(me)}
<time datetime="${me.updated.slice(0, 7)}">${say(me, { month: "long" })}</time>
</p>
${updated(me)}`}
</header>
${(me.days || me.own) && html`<div class="intro">
${me.days && html`<p>${me.days}</p>`}
${me.own && html`<p>${me.own}</p>`}
</div>`}
${(me.lately.length > 0 || me.no.length > 0) && html`<div class="lists">
${section(me.words.lately, list(me.lately))}
${section(me.words.no, me.no.length > 0 && html`<ul>
${me.no.map((n2) => html`<li><span>${n2}</span></li>\n`)}</ul>`, "no")}
</div>`}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 96rem); margin-inline: auto; padding-block: clamp(1rem, 2.5vw, 2rem) clamp(3rem, 8vw, 6rem); container-type: inline-size; }
/* --big is the size at which one word fills the page from side to side, held back so it never fills the window top to bottom */
.month, h1 { --big: clamp(2.5rem, min(var(--fit, 97cqi) / (var(--wide) * var(--display-set)), 62vh), 40rem); font-family: var(--display); font-weight: var(--display-weight); letter-spacing: var(--display-track); overflow-wrap: anywhere; }
/* Joined-up scripts run wider and taller than the guess, so they're given more room */
:is(.month, h1):is(:lang(ar), :lang(fa), :lang(ur), :lang(he)) { --fit: 62cqi; letter-spacing: 0; line-height: 1.25; }

/* The top line: who this is, and what time it is where they are */
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 2rem; }
h1 { flex: 100%; margin-inline-start: max(-.04em, -.5rem); font-size: var(--big); line-height: .86; }
/* Without a date the name is the picture, with the greeting as a small line over it and the clock under it */
.hello { display: block; margin-block-end: 1.2rem; font: var(--small-weight) clamp(1.15rem, 1rem + .6vw, 1.5rem)/1.3 var(--small); letter-spacing: var(--small-track); }
.top .clock { margin-block-start: clamp(.75rem, 2cqi, 1.5rem); }
.clock, header > p:last-child { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* With a date, the month is the picture and the name steps back to the top line */
header:has(.month) h1 { flex: 1; margin: 0; font: var(--small-weight) clamp(1.15rem, 1rem + .6vw, 1.5rem)/1.3 var(--small); letter-spacing: var(--small-track); }
header:has(.month) .hello { display: inline; margin-inline-end: .2em; color: var(--soft); font: inherit; }
header:has(.month) .clock { margin: 0; }
.month { display: table; margin-block-start: clamp(.75rem, 2cqi, 1.75rem); padding-block-end: .13em; color: var(--accent); font-size: var(--big); line-height: .8; }
.month time { display: block; margin-inline-start: max(-.05em, -.5rem); }
/* The days hang over the month like the marks on a ruler, exactly as wide as the word under them */
.days { display: block; inline-size: 0; min-inline-size: 100%; block-size: .2em; margin-block-end: .1em; fill: var(--ink); }
.days .today { fill: var(--accent); }
[dir="rtl"] .days { scale: -1 1; }

/* What they do, at a size that holds its own under the month */
.intro { max-inline-size: 24em; margin-block-start: clamp(2.5rem, 7cqi, 6rem); font-size: clamp(1.5rem, 1rem + 2.3cqi, 2.9rem); line-height: 1.16; letter-spacing: -.012em; text-wrap: balance; }
.intro p + p { max-inline-size: 30em; margin-block-start: 1em; font-size: max(.5em, var(--text-size)); line-height: var(--text-lead); letter-spacing: 0; }

/* Two lists side by side: yes on one side, no on the other */
.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: var(--gap) clamp(2rem, 6cqi, 6rem); margin-block-start: clamp(3rem, 8cqi, 7rem); }
h2 { margin-block-end: .9rem; color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.lists li { font: var(--display-weight) clamp(1.6rem, 1.05rem + 2cqi, 2.75rem)/1.08 var(--display); letter-spacing: calc(var(--display-track) * .7); text-wrap: balance; }
.lists li + li { margin-block-start: .42em; }
/* What they're saying no to is crossed out. The line is drawn as a background so the script can draw it across */
.no li { color: var(--soft); }
.no span { background: linear-gradient(var(--accent) 0 0) no-repeat 0 54% / 100% max(.09em, 3px); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.no li:not(.undrawn) span { transition: background-size .5s cubic-bezier(.6, 0, .3, 1); }
[dir="rtl"] .no span { background-position-x: 100%; }
.no .undrawn span { background-size: 0 max(.09em, 3px); }

footer { margin-block-start: clamp(3rem, 8cqi, 7rem); }
.ask { max-inline-size: 24em; font-size: clamp(1.5rem, 1rem + 2.3cqi, 2.9rem); line-height: 1.16; letter-spacing: -.012em; text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: .75rem; }

@media print {
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
  .no span { background: none; text-decoration: line-through; }
}`
};

// public/js/maker/templates/poster.js
var ring = (n2, draw2) => Array.from({ length: n2 }, (_, i) => html`<g transform="rotate(${360 * i / n2})">${draw2(i)}</g>\n`);
var hole = (r) => html`<circle r="${r}" fill="var(--paper)"/>`;
var draw = {
  wheel: (n2) => html`<circle r="174" stroke="currentColor" stroke-width="44" fill="none"/>
${ring(n2, () => html`<path d="M-14 -174H18L51 -4H-8Z"/>`)}
<circle r="62"/>
${hole(24)}`,
  flower: (n2, seed) => html`${ring(n2, () => html`<ellipse cy="-103" ry="95" rx="${Math.round(258 / n2)}"/>`)}
<circle r="75"/>
${hole(44 + seed % 22)}
<circle r="16"/>`,
  record: (n2, seed) => html`<circle r="197"/>
${Array.from({ length: 12 }, (_, i) => html`<circle r="${86 + 9 * i}" stroke="var(--paper)" stroke-dasharray="${60 + seed % 77} 42 90 194" stroke-width="3" fill="none"/>\n`)}
${hole(71)}
<circle r="12"/>`,
  orbit: (n2, seed) => html`${ring(5 + seed % 4, () => html`<ellipse cy="-53" rx="84" ry="136" stroke="currentColor" stroke-width="18" fill="none"/>`)}
<circle r="33"/>`,
  orange: (n2, seed) => html`<circle r="191"/>
${hole(170)}
${ring(8, () => html`<path d="M-49 -148Q0 -166 49 -148Q60 -144 53 -128L9 -22Q0 -7 -9 -22L-53 -128Q-60 -144 -49 -148"/>
<ellipse rx="5" ry="16" cy="${-52 - seed % 33}" fill="var(--paper)"/>`)}`,
  aperture: (n2, seed) => ring(6, () => html`<path d="M-163 -103A193 193 0 0 1 -5 -193L${38 + seed % 24} -69H-143Z"/>`)
};
var art = Object.fromEntries(Object.entries(draw).map(([id, one2]) => [id, html`<g fill="currentColor" stroke="none">${one2(9, 40)}</g>`]));
function emblem(me) {
  const seed = [...me.name].reduce((n2, c) => Math.imul(n2, 33) + c.codePointAt(0) >>> 0, 0);
  const [first] = new Intl.Segmenter(me.lang).segment(me.name);
  return html`<svg aria-hidden="true" viewBox="-202 -202 404 404" fill="currentColor">
${me.emblem ? html`<g transform="rotate(${seed % 30})">
${draw[me.emblem](7 + seed % 8, seed)}
</g>` : html`${ring(12 + seed % 15, () => html`<path d="M-22 -147L-12 -199H12L22 -147Z"/>`)}
<circle r="155"/>
<text dy=".345em" text-anchor="middle" font-size="218" font-family="var(--display)" font-weight="var(--display-weight)" fill="var(--paper)">${first?.segment}</text>`}
</svg>`;
}
var poster_default = {
  id: "poster",
  name: "Poster",
  says: "Your name on a poster, beside your initial or a symbol that spins.",
  asks: ["emblem", "line"],
  style: {
    palette: "tomato",
    type: "broadside",
    shape: "cut",
    space: "tight",
    paper: "plain"
  },
  live: ["poster"],
  page: (me) => html`<main class="poster">
    <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
    <figure>
      <button class="emblem" type="button" aria-label="${me.words.turn}">
        ${emblem(me)}
      </button>
    </figure>
    <div>
      ${me.line && html`<p class="tag">${me.line}</p>`}
      ${intro(me)}
    </div>
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css: `
  .poster{
    padding:calc(var(--gutter)*.65);
    display:grid;
    grid-template-columns:minmax(0,1fr);
    gap:var(--gap);
    align-content:space-between;
    min-block-size:100svh;
    overflow-wrap:anywhere;
  }
  .poster h1{
    font-size:clamp(3rem,90vw / (var(--wide) * var(--display-set)),32rem);
    letter-spacing:-.075em;
    line-height:.94;
    margin:0;
    margin-inline-start:max(-.045em,calc(var(--gutter) * -.35));
  }
  .poster:dir(rtl) h1{letter-spacing:normal;line-height:1.35;margin-inline:.12em}
  .poster figure,.poster p{margin:0}
  .poster button,.poster svg{
    display:block;
    inline-size:100%;
    color:var(--accent);
  }
  .poster div{
    align-self:end;
    max-inline-size:24em;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .poster div:not(:has(p)){display:none}
  .poster p+p{margin-block-start:.65em}
  .poster .tag{
    font:var(--display-weight) clamp(2rem,4vw,5rem)/1 var(--display);
    letter-spacing:var(--display-track);
  }
  .poster footer{
    grid-column:1/-1;
    display:flex;
    justify-content:space-between;
    flex-wrap:wrap;
    align-items:end;
    gap:var(--row);
    background:var(--ink);
    color:var(--paper);
    padding:var(--gap);
  }
  .poster footer p{
    max-inline-size:23em;
    font-size:clamp(1.5rem,3vw,3.5rem);
    line-height:1.1;
  }
  .poster .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
    max-inline-size:100%;
  }
  .poster a{
    max-inline-size:100%;
    text-decoration-color:currentColor;
  }
  @media(min-width:48rem){
    .poster{
      grid-template-columns:43% minmax(0,1fr);
      column-gap:1vw;
    }
    .poster figure{grid-area:1/2/3/3;align-self:center}
    .poster h1{font-size:clamp(3.5rem,min(42vw / (var(--wide) * var(--display-set)),52svh),30rem)}
  }
  @media print{
    .poster footer{background:none;color:var(--ink);padding:0}
  }
  `
};

// public/js/maker/templates/resume.js
var address2 = (href) => {
  let text = href;
  try {
    text = decodeURI(href);
  } catch {
  }
  return text.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
};
var spelled = (name, href) => /^https?:/.test(href) && address2(href) !== name ? html`<span class="called">${name}</span><span class="spelled">${address2(href)}</span>` : name;
var linked = (r, fallback) => {
  const title = r.name || r.alt || fallback;
  return r.href ? html`<a href="${r.href}">${title}</a> <span class="spelled">${address2(r.href)}</span>` : title;
};
var em3 = (c) => /[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : new RegExp("\\p{Lu}", "u").test(c) ? 0.72 : 0.6;
var wide3 = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n2, c) => n2 + em3(c), 0))).toFixed(2);
var lines2 = (me) => {
  const wraps = (text, w = 80) => Math.ceil([...text].length / w);
  return 6 + wraps(me.days) + wraps(me.own) + wraps(me.ask) + [me.jobs, me.school, me.made, me.deck].filter((all) => all.length).length * 2.5 + me.jobs.reduce((n2, j) => n2 + 1.7 + wraps(j.better), 0) + me.school.length * 1.2 + me.made.reduce((n2, t) => n2 + 1.4 + wraps(t.about), 0) + me.deck.reduce((n2, d) => n2 + 0.5 + wraps(d.answer), 0);
};
var fit = (me) => lines2(me) < 38 ? "roomy" : lines2(me) > 43 ? "tight" : "";
var part = (title, inside) => html`<section>
<h2>${title}</h2>
${inside}
</section>`;
var resume_default = {
  id: "resume",
  name: "Résumé",
  says: "Your jobs read quickly on a screen and print on a sheet.",
  asks: ["jobs", "school", "made", "deck", "line"],
  style: { palette: "carbon", type: "dispatch", shape: "cut", space: "tight", paper: "plain" },
  live: ["resume"],
  // No photo, hello, or clock: nothing fights the name, and on paper a clock would be wrong
  page: (me) => {
    const solo = !me.jobs.length && !me.school.length && !me.made.length && !me.deck.length;
    const classes = [fit(me), solo && "solo"].filter(Boolean).join(" ");
    return html`
<main${classes && raw(` class="${classes}"`)}>
<header>
<h1${me.full.length > 22 && raw(' class="long"')} style="--wide: ${wide3(me.full)}">${me.full}</h1>
${me.line && html`<p class="line">${me.line}</p>`}
<div class="bar">
${(me.city || me.links.length > 0) && html`<ul class="reach">
${me.city && html`<li>${me.city}</li>`}
${me.links.map((l) => html`<li><a href="${l.href}"${l.kind === "web" && raw(' rel="me"')}>${spelled(l.name, l.href)}</a></li>\n`)}</ul>`}
<button class="print" type="button" data-print hidden>${me.words.print}</button>
</div>
</header>
${me.days && html`<p class="days">${me.days}</p>`}
${me.jobs.length > 0 && part(me.words.jobs, html`<ol class="entries">
${me.jobs.map((j) => html`<li>
<div class="row-top">
<div class="title"><h3>${j.name}</h3>${j.where && html`<span class="where">${j.where}</span>`}</div>
${j.years && html`<p class="when">${j.years}</p>`}
</div>
${j.better && html`<p class="detail">${j.better}</p>`}
</li>
`)}</ol>`)}
${me.school.length > 0 && part(me.words.school, html`<ul class="plain">
${me.school.map((s) => html`<li>${s}</li>\n`)}</ul>`)}
${me.made.length > 0 && part(me.words.made, html`<ul class="entries">
${me.made.map((t) => html`<li>
<div class="row-top">
<div class="title"><h3>${linked(t, me.words.made)}</h3></div>
${t.year && html`<p class="when">${t.year}</p>`}
</div>
${t.about && html`<p class="detail">${t.about}</p>`}
</li>
`)}</ul>`)}
${(me.deck.length > 0 || me.own || me.ask) && html`<footer>
${me.deck.length > 0 && html`<dl class="notes">
${me.deck.map((d) => html`<div>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</div>
`)}</dl>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.ask && html`<p class="ask">${me.ask}</p>`}
</footer>`}
</main>`;
  },
  css: `
/* Bringhurst two-axis sheet: uncontested letterhead, section titles in the left margin, grouped by space */
main {
  --side: 12.5rem;
  container-type: inline-size;
  max-inline-size: 58rem; min-block-size: min(92svh, 66rem);
  margin: clamp(0rem, 4vw, 3rem) auto;
  padding: clamp(1.75rem, 6vw, 4.5rem) clamp(1.25rem, 6vw, 4.5rem);
  line-height: max(var(--text-lead), 1.44);
  transition: scale 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.25s, box-shadow 0.25s, color 0.25s;
}

header {
  display: grid; gap: .6rem;
  padding-block-end: 1.25rem;
  border-block-end: max(var(--rule), 2px) solid var(--ink);
}
h1 { font-size: clamp(2.5rem, min(72cqi / var(--wide), 5.5rem), 5.75rem); line-height: .96; letter-spacing: -.035em; }
h1.long { font-size: clamp(1.75rem, min(68cqi / var(--wide), 3.4rem), 3.5rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.22; letter-spacing: 0; }
.line { font-size: clamp(1.15rem, 2cqi, 1.45rem); color: var(--soft); line-height: 1.3; }

.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; margin-block-start: .35rem; }
.reach, .print, h2, .when, dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.reach { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; }
.reach li, .reach a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
.spelled { display: none; }
.print {
  margin-inline-start: auto; min-block-size: 2.75rem; padding-inline: .25rem;
  color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: .25em;
}

.days {
  margin-block: clamp(2rem, 5cqi, 3.25rem) 0;
  margin-inline-start: calc(var(--side) + clamp(1.5rem, 4cqi, 3rem));
  max-inline-size: 38ch; font-size: clamp(1.2rem, 2.2cqi, 1.55rem); line-height: 1.36;
}
main.solo .days { margin-inline-start: 0; font-size: clamp(1.35rem, 2.8cqi, 2rem); max-inline-size: 34ch; line-height: 1.3; }

/* Group major sections by generous vertical rhythm instead of gray hairlines between every block */
section {
  display: grid; grid-template-columns: var(--side) minmax(0, 1fr);
  gap: .75rem clamp(1.5rem, 4cqi, 3rem); align-items: start;
  margin-block-start: clamp(2.5rem, 6cqi, 4rem);
}
h2 { color: var(--accent); font-weight: 600; padding-block-start: .22em; }
.entries { display: grid; gap: clamp(1.35rem, 3.2cqi, 2.15rem); }
.plain { display: grid; gap: .55rem; }
.entries li, .plain li { break-inside: avoid; }
.row-top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .15rem 1.25rem; }
.title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 .65rem; }
h3 { font-weight: 600; font-size: 1.08em; }
h3 a { font-weight: inherit; text-decoration-thickness: 1px; }
.where { color: var(--soft); font-size: .96em; }
.when { color: var(--soft); font-variant-numeric: tabular-nums; white-space: nowrap; }
.detail { margin-block-start: .3rem; max-inline-size: 56ch; }

footer {
  margin-block-start: clamp(2.75rem, 6.5cqi, 4.25rem);
  padding-block-start: clamp(1.5rem, 3.5cqi, 2.25rem);
  border-block-start: var(--rule) solid var(--line);
  display: grid; gap: 1.25rem;
}
.notes { margin: 0; display: grid; gap: .85rem; }
.notes > div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); gap: .25rem clamp(1.5rem, 4cqi, 3rem); align-items: baseline; }
.notes dt { color: var(--soft); }
.notes dd { margin: 0; }
.own, .ask { margin-inline-start: calc(var(--side) + clamp(1.5rem, 4cqi, 3rem)); max-inline-size: 46ch; }
main.solo .own, main.solo .ask { margin-inline-start: 0; }
.own { color: var(--soft); }
.ask { font-weight: 600; font-size: 1.12em; }

@container (max-width: 42rem) {
  main { --side: 0rem; }
  .days, .own, .ask { margin-inline-start: 0; }
  section, .notes > div { grid-template-columns: minmax(0, 1fr); }
  .row-top { flex-direction: column; gap: .1rem; }
  .when { white-space: normal; }
  .print { margin-inline-start: 0; }
}
@container (max-width: 20rem) {
  h1, h1.long { font-size: 1.75rem; }
}

/* Flat crisp sheet lift before printing: white paper, zero blurry shadow */
main.sheet {
  color-scheme: light; scale: 0.95; background-color: var(--paper); color: var(--ink);
  box-shadow: 0 0 0 1px var(--line), 12px 12px 0 color-mix(in srgb, var(--ink) 18%, var(--paper));
}
main.sheet .print { visibility: hidden; }

@page { margin: 14mm 16mm; }
@media print {
  main { --side: 32mm; max-inline-size: none; min-block-size: 0; margin: 0; padding: 0; font-size: 10pt; line-height: 1.36; box-shadow: none; scale: 1; }
  main.roomy { font-size: 11pt; }
  main.tight { font-size: 9pt; }
  header { gap: .3em; padding-block-end: .6em; }
  h1, h1.long { font-size: 2.5em; }
  .line { font-size: 1.1em; }
  .bar { margin-block-start: .2em; }
  .reach, h2, .when, dt { font-size: .84em; }
  .reach { gap: 0 1.4em; }
  .reach li, .reach a { min-block-size: 0; }
  .print, .called { display: none; }
  .spelled { display: inline; }
  h3 .spelled { margin-inline-start: .45em; color: var(--soft); font-weight: 400; font-size: .86em; }
  a { text-decoration: none; }
  .days { margin-block: 1em 0; margin-inline-start: calc(var(--side) + 8mm); font-size: 1.12em; }
  main.solo .days { margin-inline-start: 0; }
  section { gap: .4em 8mm; margin-block-start: 1.25em; }
  h2 { break-after: avoid; }
  .entries { gap: .8em; }
  .row-top { flex-direction: row; }
  footer { margin-block-start: 1.2em; padding-block-start: .7em; gap: .65em; }
  .notes > div { gap: .2em 8mm; }
  .own, .ask { margin-inline-start: calc(var(--side) + 8mm); }
}`
};

// public/js/maker/templates/scrapbook.js
var cls4 = (name) => name && html` class="${name}"`;
var print = (p, name) => html`<figure${cls4(name)}>
${p.alt ? html`<details>
<summary><img src="${p.photo}" alt="${p.alt}"></summary>
<p class="back">${p.alt}</p>
</details>` : html`<div><img src="${p.photo}" alt="${p.name ?? ""}"></div>`}
${p.caption && html`<figcaption>${p.caption}</figcaption>`}
</figure>`;
var signed = (me) => html`<svg class="signed" viewBox="-2 -2 148 68" role="img" aria-label="${me.full}">
${me.signature.split(/(?=M)/).map((stroke) => html`<path d="${stroke}"/>\n`)}</svg>`;
var card = (title, inside, name = "card") => html`<li class="${name}">
<h2>${title}</h2>
${inside}
</li>`;
var mixed = (prints, words2) => {
  const all = [...prints];
  words2.forEach((w, i) => all.splice(Math.round((i + 1) * (prints.length + 1) / (words2.length + 1)) + i, 0, w));
  return all;
};
var scrapbook_default = {
  id: "scrapbook",
  name: "Scrapbook",
  says: "An album with your handwriting beside the photos and a few words on their backs.",
  asks: ["photos", "photo", "deck", "loves", "stops", "lately", "signature", "hellos"],
  style: { palette: "marmalade", type: "margins", shape: "cut", space: "regular", paper: "plain" },
  live: ["scrapbook"],
  // Things made are left out. Their photos can go in with the others
  page: (me) => {
    const slips = me.deck.map((d) => html`<li class="slip">
<dl>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</dl>
</li>`);
    const cards = [
      me.loves.length > 0 && card(me.words.loves, html`<ul>
${me.loves.map((l) => html`<li>
<h3>${named(l)}</h3>
${l.why && html`<p>${l.why}</p>`}
${l.year && html`<p class="year">${l.year}</p>`}
</li>
`)}</ul>`),
      me.stops.length > 0 && card(me.words.stops, html`<ol>
${me.stops.map((s) => html`<li>
${s.year && html`<p class="year">${s.year}</p>`}
<h3>${s.name}</h3>
${s.what && html`<p>${s.what}</p>`}
</li>
`)}</ol>`, "card stops"),
      me.lately.length > 0 && card(me.words.lately, list(me.lately))
    ].filter(Boolean);
    const words2 = Array.from({ length: Math.max(slips.length, cards.length) }, (_, i) => [slips[i], cards[i]]).flat().filter(Boolean);
    const bits = mixed(me.photos.filter((p) => p.photo).map((p) => html`<li class="print">
${print(p)}
</li>`), words2);
    return html`
<main>
<header>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
<div class="label">
${me.days && html`<p>${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.signature && signed(me)}
</div>
${me.photo && print({ photo: me.photo, alt: me.alt, name: me.full }, "me")}
</header>
${bits.length > 0 && html`<ul class="spread">
${bits.map((b) => html`${b}\n`)}</ul>`}
${(me.ask || me.links.length > 0 || me.city) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { max-inline-size: 90rem; margin-inline: auto; padding: clamp(1.25rem, 4vw, 4rem); container-type: inline-size; }

/* You write straight onto an album's page, so the words here have no box around them */
header { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; }
header:has(.me) { grid-template-columns: minmax(0, 1fr) minmax(0, 36cqi); column-gap: 4cqi; --room: 54cqi; }
h1 { font-size: clamp(3.5rem, var(--room, 84cqi) / (var(--wide) * var(--display-set)), 26rem); line-height: .85; letter-spacing: calc(var(--display-track) / 2); rotate: -3deg; transform-origin: 0 100%; margin-block: .08em .22em; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.4; --display-set: 1.1; }
.label > p { font-size: clamp(1.2rem, 1.9cqi, 1.6rem); line-height: 1.35; max-inline-size: 26em; }
.hi, figcaption, .ask, .slip dd { font-family: var(--display); font-weight: var(--display-weight); }
.hi { font-size: 2.1rem; }
.label .own { margin-block-start: .5rem; }
.signed { display: block; inline-size: min(14rem, 100%); margin-block-start: 1.25rem; fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.me { grid-column: 2; grid-row: 1 / span 3; rotate: 2.5deg; }

/* The spread. Everything sits in rows and fills them, which is the order underneath.
   The looseness is each one leaning and sitting a little high or low, set just below */
.spread { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: clamp(2.25rem, 5cqi, 4.5rem) clamp(1.5rem, 4cqi, 4rem); margin-block-start: clamp(3rem, 8cqi, 7rem); }
.spread > li { rotate: var(--lean, 0deg); translate: 0 var(--drop, 0rem); transition: rotate .3s; }
.spread > :nth-child(5n + 1) { --lean: -2.2deg; --drop: .75rem; }
.spread > :nth-child(5n + 2) { --lean: 1.4deg; --drop: -1rem; }
.spread > :nth-child(5n + 3) { --lean: -.7deg; --drop: 1.25rem; }
.spread > :nth-child(5n + 4) { --lean: 2deg; --drop: -.5rem; }
.spread > :nth-child(5n + 5) { --lean: -1.5deg; --drop: .5rem; }
.print { flex: 1 1 20rem; max-inline-size: 30rem; }
.print:nth-child(3n + 1) { flex-basis: 30rem; max-inline-size: 46rem; }

/* A photo is held by four paper corners. They're drawn over it, so its edges tuck in */
figure { position: relative; }
summary, figure > div { display: block; position: relative; list-style: none; cursor: pointer; }
figure > div { cursor: auto; }
summary::-webkit-details-marker { display: none; }
figure img { inline-size: 100%; box-shadow: 0 .1rem .5rem rgb(0 0 0 / .22); }
summary::after, figure > div::after { content: ""; position: absolute; inset: -.4rem; pointer-events: none; --in: var(--ink) 50%, transparent 50.5%; background: linear-gradient(135deg, var(--in)) 0 0, linear-gradient(225deg, var(--in)) 100% 0, linear-gradient(45deg, var(--in)) 0 100%, linear-gradient(315deg, var(--in)) 100% 100%; background-size: 2.1rem 2.1rem; background-repeat: no-repeat; }
figcaption { margin-block-start: 1rem; font-size: clamp(1.6rem, 2.3cqi, 2.1rem); line-height: 1.1; }
summary:focus-visible { outline: .2rem solid var(--accent); outline-offset: .75rem; }
/* The back of the photo covers its front. Presses go through to the photo, which is what turns it */
.back { position: absolute; inset: 0; z-index: 1; display: grid; place-content: safe center; overflow: auto; padding: 1.5rem; background: color-mix(in srgb, var(--paper) 90%, var(--ink)); font: var(--display-weight) 1.7em/1.15 var(--display); text-align: center; pointer-events: none; }
details { position: relative; }
/* Turning over: the photo swings edge on, and comes back round as its other side */
details[open] { animation: turn .6s; }
details[open] .back { animation: other-side .6s; }
/* Turning back is the same swing the other way. The script asks for it, since a details shuts in an instant */
.turning details[open] { animation-name: turn-back; }
.turning details[open] .back { animation-name: this-side; }
@keyframes turn { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(90deg); } 50.01% { transform: perspective(60rem) rotateY(-90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes turn-back { 0% { transform: perspective(60rem) rotateY(0); animation-timing-function: ease-in; } 50% { transform: perspective(60rem) rotateY(-90deg); } 50.01% { transform: perspective(60rem) rotateY(90deg); animation-timing-function: ease-out; } 100% { transform: perspective(60rem) rotateY(0); } }
@keyframes other-side { 0%, 50% { opacity: 0; } 50.01%, 100% { opacity: 1; } }
@keyframes this-side { 0%, 50% { opacity: 1; } 50.01%, 100% { opacity: 0; } }

/* A slip is a torn-off strip of your color. A card is a dark one, for the lists */
.slip { flex: 0 1 19rem; padding: 1.1rem 1.4rem 1.3rem; background: var(--accent); color: var(--paper); clip-path: polygon(0 0, 100% 0, 100% 100%, 96% 95%, 91% 100%, 86% 96%, 80% 100%, 74% 95%, 67% 100%, 60% 96%, 54% 100%, 47% 95%, 41% 99%, 34% 95%, 28% 100%, 21% 96%, 15% 100%, 9% 95%, 4% 99%, 0 96%); }
.slip dl, .slip dd { margin: 0; }
.slip dd { font-size: clamp(2rem, 3cqi, 2.6rem); line-height: 1; margin-block: .2rem .3rem; }
.spread > .card { flex: 1 1 22rem; max-inline-size: 34rem; padding: clamp(1.5rem, 3cqi, 2.5rem); background: var(--ink); color: var(--paper); --lean: 0deg; --drop: 0rem; }
h2 { margin-block-end: 1rem; font: var(--display-weight) 2.4rem/1 var(--display); letter-spacing: 0; }
.card li + li { margin-block-start: 1rem; }
.card h3 { font-weight: 600; font-size: 1.1em; }
.card a { display: inline-flex; align-items: center; min-block-size: 2.75rem; text-decoration-color: currentColor; }
.card a:hover { color: inherit; }
.stops li:has(.year) { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 1.25rem; }
.stops li > * { grid-column: 2; }
.year { unicode-bidi: normal; }
.stops .year { grid-column: 1; grid-row: 1 / span 3; }

footer { margin-block-start: clamp(4rem, 11cqi, 9rem); }
.ask { font-size: clamp(2.75rem, 7.4cqi, 7rem); line-height: .92; max-inline-size: 13em; rotate: -1.5deg; text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; margin-block-start: 2rem; font-size: 1.2em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
.clock { margin-block-start: 1rem; }

/* On a phone there's one to a row, so photos take turns sitting left and right */
@container (max-width: 38rem) {
  header:has(.me) { grid-template-columns: minmax(0, 1fr); --room: 84cqi; }
  .me { grid-column: 1; grid-row: auto; margin-block-start: 2.5rem; }
  .spread { row-gap: 3.5rem; }
  .spread > li { --drop: 0rem !important; }
  .spread > .print { flex: 0 1 92%; }
  .spread > .print:nth-child(odd) { margin-inline-end: auto; }
  .spread > .print:nth-child(even) { margin-inline-start: auto; }
}
@media (forced-colors: active) { .slip, .card { border: 1px solid; } }
@media print {
  main { padding: 0; font-size: 1rem; }
  h1 { font-size: 6rem; }
  .spread { gap: 1.5rem; margin-block-start: 2rem; }
  .spread > li { break-inside: avoid; }
  .print, .print:nth-child(3n + 1) { flex: 0 1 14rem; }
  .slip, .spread > .card { background: none; color: var(--ink); clip-path: none; padding: 0; }
  .slip dd, h2, figcaption { font-size: 1.4rem; }
  .ask { font-size: 2.5rem; }
  /* On paper the back of each photo is written under it */
  figure details::details-content { content-visibility: visible; }
  .back { position: static; display: block; padding: .5rem 0 0; background: none; text-align: start; font-size: 1.1rem; }
  /* One link to a line, so each address has room to be written out after its name */
  .find, .find a { display: block; min-block-size: 0; }
}`
};

// public/js/maker/templates/shelf.js
function volume(row3, edition = 0) {
  const blank = edition !== 0 && edition !== 3;
  let hash = blank ? edition : 7;
  for (const c of row3.name) hash = Math.imul(hash, 37) + c.codePointAt(0) >>> 0;
  const petals = 3 + hash % 6;
  const note = edition === 0;
  const wide6 = !blank && [...row3.name].length > 28;
  const face2 = html`<svg aria-hidden="true" viewBox="-40 -40 80 80" fill="currentColor">
    ${Array.from({ length: petals }, (_, i) => html`<g transform="rotate(${360 * i / petals})">
      <path d="${hash % 2 ? "M0 -37Q22 -20 0 -6Q-22 -20 0 -37" : "M0 -38L11 -15L0 -7L-11 -15Z"}"/>
    </g>`)}
    <circle r="4"/>
  </svg>`;
  const spine = html`<span class="binding">
    ${face2}
    ${blank ? [face2, face2] : html`<span>${row3.name}</span>`}
    <i aria-hidden="true"></i>
  </span>`;
  return html`<li class="book">
    <div class="volume cover${hash % 4} ${wide6 ? "wide" : ""} ${blank ? "blind" : ""}" style="--height:${20 + hash % 9}rem;--band:${2 + hash % 4}">
      ${note ? html`<button type="button">${spine}</button>` : spine}
    </div>
    ${note && html`<div class="note">
      <h2>${named(row3)}</h2>
      ${row3.year && html`<time>${row3.year}</time>`}
      ${row3.why && html`<p>${row3.why}</p>`}
    </div>`}
  </li>`;
}
var shelf_default = {
  id: "shelf",
  name: "Shelf",
  says: "Each thing you love is a book, with a note inside.",
  asks: ["loves"],
  style: {
    palette: "bindery",
    type: "folio",
    shape: "cut",
    space: "open",
    paper: "plain"
  },
  live: ["shelf"],
  page: (me) => html`<main class="shelf">
    <header>
      <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
      ${!!me.loves.length && html`<div>${intro(me)}</div>`}
    </header>
    <figure class="loves">
      ${!!me.loves.length && html`<figcaption>${me.words.loves}</figcaption>`}
      <ul>
        ${me.loves.length ? me.loves.map((row3) => volume(row3)) : [1, 2, 3, 4, 5].map((i) => volume({ name: me.name }, i))}
      </ul>
    </figure>
    ${!me.loves.length && html`<div class="flyleaf">${intro(me)}</div>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css: `
  .shelf{
    overflow-wrap:anywhere;
    padding-block:var(--gap);
  }
  .shelf header,.shelf footer{
    display:flex;
    align-items:end;
    flex-wrap:wrap;
    justify-content:space-between;
    gap:var(--row);
    padding-inline:var(--gutter);
  }
  .shelf h1{
    font-size:clamp(3rem,min(92vw / (var(--wide) * var(--display-set)),19vw),17rem);
    line-height:.95;
    margin:0;
  }
  .shelf header div{
    max-inline-size:24em;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .shelf p{margin:0}
  .shelf p+p{margin-block-start:.75em}
  .shelf figure{margin:var(--gap) 0 0}
  .shelf figcaption{
    margin-inline:var(--gutter);
    font:var(--small-size)/1.3 var(--small);
    color:var(--soft);
  }
  .shelf ul{
    display:flex;
    align-items:end;
    justify-content:center;
    flex-wrap:wrap;
    gap:2.5rem .16rem;
    margin:0;
    padding:2.5rem var(--gutter) 0;
  }
  /* The board they stand on. A note opens under it */
  .shelf ul::after{
    content:'';
    flex-basis:calc(100% + 2 * var(--gutter));
    margin:-2.5rem calc(var(--gutter) * -1) 0;
    border-block-end:1rem double var(--accent);
  }
  .book{display:contents}
  .volume{
    color:var(--paper);
    background:var(--ink);
    border-radius:.45rem .45rem 0 0;
    flex:1 0 auto;
    max-inline-size:min(100%,12rem);
    transition:translate .35s;
  }
  .cover1{background:var(--accent)}
  .cover2{
    color:var(--ink);
    background:var(--paper);
    border:.16rem solid;
  }
  .cover3{
    color:var(--accent);
    background:var(--paper);
    border:.16rem solid;
  }
  .volume button{
    display:block;
    inline-size:100%;
    color:inherit;
    min-inline-size:2.75rem;
  }
  .volume button:focus-visible{
    outline-color:currentColor;
    outline-offset:-.5rem;
  }
  .binding{
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:space-between;
    gap:1rem;
    padding:1rem .35rem;
    min-block-size:var(--height);
    border-inline:.3rem double;
  }
  .binding svg{inline-size:clamp(2rem,5vw,5rem)}
  .binding span{
    writing-mode:vertical-rl;
    text-orientation:sideways;
    max-block-size:22rem;
    overflow-wrap:anywhere;
    font:var(--display-weight) clamp(1.375rem,2.4vw,3rem)/1.07 var(--display);
  }
  .binding i{
    inline-size:100%;
    block-size:1.35rem;
    border-block:calc(.11rem * var(--band)) double;
  }
  .blind{flex-basis:10%;max-inline-size:10rem}
  .blind svg{inline-size:80%}
  .blind .binding{
    border-block:1rem double;
    padding-block:2rem;
  }
  .shelf ul:has(.blind) .volume:not(.blind,.wide) .binding span{
    font-size:clamp(2rem,6vw,5rem);
  }
  .flyleaf{
    margin:var(--gap) var(--gutter);
    max-inline-size:30em;
  }
  .wide{flex:1 0 100%;max-inline-size:none}
  .wide .binding{
    min-block-size:0;
    flex-direction:row;
    gap:.5rem;
  }
  .wide .binding span{
    writing-mode:horizontal-tb;
    max-block-size:none;
    flex:1;
  }
  .wide i{inline-size:8%}
  .wide .binding svg{inline-size:min(12%,4rem)}
  .shelf .note{
    order:1;
    flex-basis:100%;
    margin-block-start:-1rem;
    padding-block-end:var(--row);
    text-align:center;
  }
  .book:has(.wide) .note{order:0}
  .shelf h2,.shelf footer p{
    font:var(--display-weight) clamp(2rem,3.4vw,4rem)/1.12 var(--display);
    max-inline-size:21em;
  }
  .shelf h2{margin:auto}
  .shelf time{color:var(--accent)}
  .shelf .note p{
    max-inline-size:32em;
    margin:.75rem auto;
  }
  .shelf footer{margin-block-start:var(--gap)}
  .shelf .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
  }
  .shelf a{
    display:inline-flex;
    align-items:center;
    min-block-size:2.75rem;
    max-inline-size:100%;
  }
  @media(max-width:40rem){
    .shelf h1{font-size:clamp(3rem,min(88vw / (var(--wide) * var(--display-set)),36vw),12rem)}
  }
  @media screen{
    .shelf.ready .book:not(.out) .note{display:none}
    .book.out .volume{translate:0 -2rem}
  }
  @media(prefers-reduced-motion:reduce){
    .volume{transition:none}
  }
  /* On paper the books are open already, so each one is its note */
  @media print{
    .shelf ul{display:block}
    .shelf ul::after{display:none}
    .book{display:block;break-inside:avoid}
    .book:has(.note) .volume{display:none}
    .shelf .note{position:static;display:block;opacity:1;margin:0 0 1.5rem;padding:0;text-align:start;background:none;color:var(--ink)}
  }
  `
};

// public/js/maker/templates/sleeve.js
function album(name) {
  let seed = 5;
  for (const c of name) seed = seed * 41 + c.codePointAt(0) >>> 0;
  const count = 21 + seed % 12;
  const repeat = (n2, fn) => Array.from({ length: n2 }, (_, i) => fn(i));
  const tint = "color-mix(in srgb,var(--paper) 36%,var(--ink))";
  return html`<svg viewBox="0 0 800 520" aria-hidden="true">
    <g class="vinyl">
      <circle cx="260" cy="260" r="246" fill="var(--ink)"/>
      <g transform="translate(260 260)" stroke="${tint}" fill="none">
        ${repeat(43, (i) => html`<circle r="${102 + i * 3.25}" stroke-width="${i % 10 ? 1 : 2.6}"/>`)}
        <path d="M-165 -160L-85 -60M144 175L61 81" stroke="var(--paper)" stroke-width="48" opacity=".11"/>
        <circle r="93" fill="var(--accent)" stroke="var(--paper)" stroke-width="4"/>
        <path d="M-74 -25A78 78 0 0 1 74 -25Z" fill="var(--paper)" stroke="none"/>
        <circle r="9" fill="var(--paper)"/>
      </g>
    </g>
    <svg x="10" y="10" width="500" height="500" viewBox="0 0 500 500" overflow="hidden">
      <path d="M0 0H500V500H0Z" fill="var(--accent)"/>
      <g transform="rotate(${seed % 180} 250 250)">
        ${repeat(count, (i) => {
    const t = i / count;
    const x = 95 + 310 * t;
    const y = 250 + (65 + seed % 72) * Math.sin(t * Math.PI * (2 + seed % 3));
    return html`<ellipse cx="${x}" cy="${y}" rx="${50 + t * 62}" ry="${170 - 40 * t}" transform="rotate(${t * (100 + seed % 150)} ${x} ${y})" fill="var(--ink)" stroke="var(--paper)" stroke-width="5"/>`;
  })}
      </g>
      <path d="M0 0H500V500H0Z" stroke="var(--ink)" stroke-width="9" fill="none"/>
      <path d="M9 0V500" stroke="var(--paper)" stroke-width="2"/>
    </svg>
  </svg>`;
}
function side(label, rows2, kind) {
  if (!rows2.length) return "";
  return html`<section class="${kind}">
    ${label && html`<h2>${label}</h2>`}
    <ol>
      ${rows2.map((row3) => html`<li>
        <div>
          <strong>${named(row3)}</strong>
          ${row3.year && html`<time>${row3.year}</time>`}
        </div>
        ${(row3.about || row3.why) && html`<p>${row3.about || row3.why}</p>`}
      </li>`)}
    </ol>
  </section>`;
}
var sleeve_default = {
  id: "sleeve",
  name: "Sleeve",
  says: "A record in its jacket. What you’ve made and what you love are the tracks.",
  asks: ["made", "loves"],
  style: { palette: "pollen", type: "broadside", shape: "cut", space: "tight", paper: "plain" },
  live: ["sleeve"],
  page: (me) => html`<main class="sleeve">
    <header>
      <figure data-bleed>
        <button type="button" aria-pressed="false" aria-label="${me.words.pull}">${album(me.name)}</button>
      </figure>
      <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
      <div>${intro(me)}</div>
    </header>
    ${(!!me.made.length || !!me.loves.length) && html`<div class="tracks">
      ${side(me.words.sideA, me.made, "made")}
      ${side(me.made.length ? me.words.sideB : me.words.sideA, me.loves, "loves")}
    </div>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css: `
  .sleeve{overflow-wrap:anywhere;padding:var(--gutter);overflow:clip}
  .sleeve header{display:grid;align-items:end;gap:var(--row);grid-template-columns:minmax(0,1fr)}
  .sleeve figure{margin:0;transform:rotate(-5deg);align-self:center;transition:translate .65s}
  .sleeve button,.sleeve button>svg{inline-size:100%;display:block;overflow:visible}
  .sleeve .vinyl{translate:24% 0;transform-origin:32.5% 50%;transition:translate .65s,rotate .8s}
  .sleeve [aria-pressed=true] .vinyl{translate:53% 0;rotate:110deg}
  .sleeve h1{margin:0;font-size:clamp(2.25rem,90vw / (var(--wide) * var(--display-set)),18rem);line-height:.91;letter-spacing:-.075em}
  .sleeve:dir(rtl) h1{letter-spacing:normal;line-height:1.25}
  .sleeve p{margin:0;max-inline-size:29em;font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .sleeve header p{font-size:clamp(1.1875rem,1.75vw,1.75rem)}
  .sleeve p+p{margin-block-start:.75em}
  .tracks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(23rem,100%),1fr));gap:var(--gap);margin-block-start:calc(2 * var(--gap))}
  .tracks h2{display:inline-block;font:var(--display-weight) 2.25rem/1 var(--display);background:var(--ink);color:var(--paper);padding:.2em .45em;margin:0}
  .tracks ol{list-style:decimal;padding-inline-start:2.5rem;margin:0}
  .tracks li{margin-block-start:var(--row)}
  .tracks li::marker,.tracks time{font-size:1.125rem;color:var(--soft)}
  .tracks li div{display:flex;align-items:baseline;flex-wrap:wrap;justify-content:space-between;column-gap:1rem;font-size:clamp(1.5rem,2.4vw,2.5rem);line-height:1.16}
  .sleeve a{display:inline-flex;align-items:center;max-inline-size:100%;min-block-size:2.75rem}
  .sleeve footer{margin-block-start:calc(2 * var(--gap));display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:var(--row)}
  .sleeve footer p{font:var(--display-weight) clamp(2rem,4vw,5rem)/1 var(--display);max-inline-size:17em;letter-spacing:var(--display-track)}
  .sleeve .find{display:flex;flex-wrap:wrap;gap:0 1.25rem}
  @media(min-width:52rem){
    .sleeve header{grid-template-columns:60% minmax(0,1fr);min-block-size:71svh}
    .sleeve figure{grid-area:1/1/3/2;margin-inline-start:-4%}
    .sleeve h1{font-size:clamp(3rem,39vw / (var(--wide) * var(--display-set)),18rem)}
    .sleeve header div{align-self:start}
    .sleeve figure:has([aria-pressed=true]){translate:-17% 0}
    .sleeve:dir(rtl) figure:has([aria-pressed=true]){translate:17% 0}
    .sleeve:dir(rtl) figure{scale:-1 1}
  }
  @media(max-width:51.99rem){
    .sleeve figure{margin-block:17vw 12vw;margin-inline:0 -18vw}
    .sleeve figure:has([aria-pressed=true]){translate:-27% 0}
    .sleeve:dir(rtl) figure{scale:-1 1}
    .sleeve:dir(rtl) figure:has([aria-pressed=true]){translate:27% 0}
  }
  @media(prefers-reduced-motion:reduce){.sleeve figure,.sleeve .vinyl{transition:none}}
  @media print{.sleeve{overflow:visible}.sleeve figure{margin:0;transform:none}.sleeve .vinyl{translate:30% 0!important}.tracks h2{background:none;color:var(--ink)}.tracks li{break-inside:avoid}}
  `
};

// public/js/maker/templates/terminal.js
var GLYPHS = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0e11101010110e",
  D: "1c12111111121c",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0e11101711110f",
  H: "1111111f111111",
  I: "0e04040404040e",
  J: "0702020212120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11191513111111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "11111115151b11",
  X: "11110a040a1111",
  Y: "11110a04040404",
  Z: "1f01020408101f",
  0: "0e11131519110e",
  1: "040c040404040e",
  2: "0e11010608101f",
  3: "1e01010e01011e",
  4: "02060a121f0202",
  5: "1f101e0101110e",
  6: "0e10101e11110e",
  7: "1f010204080808",
  8: "0e11110e11110e",
  9: "0e11110f01010e",
  "-": "0000001f000000",
  ".": "00000000000c0c",
  "'": "04040800000000",
  "&": "0c12140815120d",
  " ": "00000000000000"
};
var hashOf2 = (s) => [...s.toLowerCase()].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
var em4 = (c) => /[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : new RegExp("\\p{Lu}", "u").test(c) ? 0.72 : 0.6;
var wide4 = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n2, c) => n2 + em4(c), 0))).toFixed(2);
function blockName(name) {
  const upper = name.toUpperCase().replace(/[’‘]/g, "'");
  const chars = [...upper];
  if (!chars.length || chars.length > 11 || chars.some((c) => !GLYPHS[c])) return "";
  const mode = hashOf2(name) % 4;
  const cols = chars.length * 6 - 1, rows2 = 7;
  const shapes = [];
  chars.forEach((ch, ci) => {
    const bits = GLYPHS[ch];
    for (let r = 0; r < rows2; r++) {
      const row3 = parseInt(bits.slice(r * 2, r * 2 + 2), 16);
      for (let c = 0; c < 5; c++) {
        const x = ci * 6 + c, y = r, on = row3 >> 4 - c & 1;
        if (!on) {
          if (mode === 2) shapes.push(`<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.11" fill="currentColor" opacity="0.18"/>`);
          continue;
        }
        const d = `data-col="${x}"`;
        if (mode === 0) {
          shapes.push(`<rect ${d} x="${x + 0.05}" y="${y + 0.08}" width="0.9" height="0.34" fill="currentColor"/>`);
          shapes.push(`<rect ${d} x="${x + 0.05}" y="${y + 0.54}" width="0.9" height="0.36" fill="${r === 0 || r === 6 ? "var(--accent)" : "currentColor"}"/>`);
        } else if (mode === 1) {
          shapes.push(`<rect ${d} x="${x + 0.22}" y="${y + 0.22}" width="0.78" height="0.78" fill="var(--accent)"/>`);
          shapes.push(`<rect ${d} x="${x}" y="${y}" width="0.82" height="0.82" fill="currentColor"/>`);
        } else if (mode === 2) {
          shapes.push(`<circle ${d} cx="${x + 0.5}" cy="${y + 0.5}" r="0.41" fill="${(r + c) % 5 === 0 ? "var(--accent)" : "currentColor"}"/>`);
        } else {
          shapes.push(`<rect ${d} x="${x + 0.06}" y="${y + 0.06}" width="0.38" height="0.88" fill="currentColor"/>`);
          shapes.push(`<rect ${d} x="${x + 0.54}" y="${y + 0.06}" width="0.38" height="0.88" fill="${c === 4 || r === 0 ? "var(--accent)" : "currentColor"}"/>`);
        }
      }
    }
  });
  return raw(`<svg class="banner" viewBox="0 0 ${cols} ${rows2}" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${shapes.join("")}</svg>`);
}
function signalMatrix(name) {
  let seed = hashOf2(name);
  const cells = [];
  for (let i = 0; i < 72; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    const x = i % 24, y = Math.floor(i / 24), v = seed >>> 28 & 3;
    if (v > 0) cells.push(`<rect data-col="${x}" x="${x * 1.4}" y="${y * 1.4}" width="1.05" height="1.05" fill="${v === 3 ? "var(--accent)" : "currentColor"}" opacity="${v === 1 ? "0.24" : "1"}"/>`);
  }
  return raw(`<svg class="matrix" viewBox="0 0 33.25 3.85" aria-hidden="true">${cells.join("")}</svg>`);
}
var terminal_default = {
  id: "terminal",
  name: "Terminal",
  says: "Visitors can type a command or tap it to read your answers.",
  asks: ["made", "lately", "deck", "secret", "says", "hellos"],
  style: { palette: "blueprint", type: "ledger", shape: "cut", space: "regular", paper: "plain" },
  live: ["terminal"],
  page(me) {
    const commands = [
      me.hellos.length && "hello",
      me.made.length && "made",
      me.lately.length && "lately",
      me.deck.length && "notes",
      me.links.length && "links",
      "help"
    ].filter(Boolean);
    const banner = blockName(me.name);
    return html`
<main data-secret="${me.secret}" data-says="${me.says}">
<header class="bar">
<p class="command" dir="ltr"><span>~ $</span> whoami${me.full !== me.name && html` <em>${me.full}</em>`}</p>
${clock(me)}
</header>
<div class="screen">
<div class="identity">
${!banner && signalMatrix(me.name)}
<h1${banner ? raw(' class="has-banner"') : raw(` class="${me.name.length > 16 ? "long" : "text-name"}" style="--wide: ${wide4(me.name)}"`)}>${banner ? html`<span class="sr-only">${me.name}</span>${banner}` : me.name}</h1>
${me.hellos.length > 0 && html`<p class="greeting" data-hellos="${JSON.stringify(me.hellos)}">${me.hellos[0]}</p>`}
${(me.days || me.own) && html`<div class="lead">
${intro(me)}
</div>`}
</div>
<div class="console" hidden>
<div class="commands" dir="ltr">
${commands.map((cmd) => html`<button type="button" data-run="${cmd}" aria-pressed="false">${cmd}</button>\n`)}
</div>
<form dir="ltr">
<label for="cmd" aria-hidden="true">~ $</label>
<input id="cmd" placeholder=" " aria-label="${me.words.command}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="120">
<button type="submit" aria-label="${me.words.run}">↵</button>
</form>
</div>
<div class="output" aria-live="polite">
<p class="echo" hidden></p>
<p class="answer" hidden></p>
<div class="addresses"></div>
${me.made.length > 0 && html`<section class="made" data-command="made">
<h2>${me.words.made}</h2>
<div class="grid">
${me.made.map((r) => html`<article>
${shot(r)}
<h3>${named({ ...r, name: r.name || r.alt || me.words.made })}${r.year && html` <small>${r.year}</small>`}</h3>
${r.about && html`<p>${r.about}</p>`}
</article>
`)}
</div>
</section>`}
${me.lately.length > 0 && html`<section data-command="lately">
<h2>${me.words.lately}</h2>
${list(me.lately, "lately")}
</section>`}
${me.deck.length > 0 && html`<div data-command="notes">
${deck(me)}
</div>`}
</div>
</div>
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
/* Full-screen display terminal: strong color, flush-aligned custom block-letter nameplate, hardware keys */
body { min-block-size: 100svh; }
main {
  min-block-size: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr auto;
  inline-size: min(100%, 82rem); margin-inline: auto;
  padding: min(clamp(1rem, 3vw, 2.25rem), 5vw) min(clamp(1rem, 4vw, 3.5rem), 5vw);
  overflow-wrap: anywhere; container-type: inline-size;
  font-size: clamp(1rem, 1.35cqi, 1.2rem); line-height: max(1.45, var(--text-lead));
}
.bar {
  display: flex; flex-wrap: wrap; gap: .5rem 1.5rem; justify-content: space-between; align-items: baseline; min-inline-size: 0;
  padding-block-end: 1rem; border-block-end: max(var(--rule), 2px) solid var(--line);
  font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small);
}
.command span, label, h2, .answer, .greeting { color: var(--accent); }
.command em { font-style: normal; color: var(--soft); margin-inline-start: .75em; }
.clock, small, .echo { color: var(--soft); font-variant-numeric: tabular-nums; }

.screen { padding-block: clamp(1.75rem, 5svh, 4rem) clamp(2rem, 5svh, 3.5rem); display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: clamp(1.75rem, 4svh, 3.25rem); min-inline-size: 0; }
.identity { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(1.25rem, 3svh, 2.25rem); min-inline-size: 0; }
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.has-banner { line-height: 0; }
.banner { display: block; inline-size: 100%; max-block-size: clamp(6rem, 34svh, 20rem); block-size: auto; color: var(--ink); }
.matrix { display: block; inline-size: min(100%, 26rem); block-size: auto; color: var(--ink); }
.text-name { font-size: clamp(2.75rem, min(84cqi / var(--wide), 24svh), 9.5rem); line-height: .96; letter-spacing: -.045em; }
.long { font-size: clamp(1.75rem, min(68cqi / var(--wide), 13svh), 4.25rem); line-height: 1.04; letter-spacing: -.03em; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { font-size: clamp(3rem, 13cqi, 9rem); line-height: 1.22; letter-spacing: 0; }

.lead { display: grid; gap: .75rem; max-inline-size: 46rem; }
.lead p { font-size: clamp(1.2rem, 2.4cqi, 1.85rem); line-height: 1.28; }
.lead p + p { font-size: clamp(1.05rem, 1.6cqi, 1.25rem); color: var(--soft); line-height: 1.45; }

.console { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.15rem; padding-block-start: .5rem; min-inline-size: 0; }
.commands { display: flex; flex-wrap: wrap; gap: .55rem; }
.commands button {
  min-inline-size: 2.75rem; max-inline-size: 100%; min-block-size: 2.75rem; padding-inline: min(1.05rem, 4cqi); text-align: center;
  background: color-mix(in srgb, var(--ink) 10%, var(--paper));
  border: 0; border-block-end: 3px solid var(--line); border-radius: var(--corner);
  font: var(--small-weight) var(--small-size)/1 var(--small); color: var(--ink);
}
@media (hover: hover) { .commands button:hover { background: color-mix(in srgb, var(--ink) 16%, var(--paper)); border-block-end-color: var(--accent); color: var(--accent); } }
.commands button[aria-pressed="true"] { background: var(--accent); border-block-end-color: var(--ink); color: var(--paper); font-weight: 600; }

form {
  position: relative; display: flex; gap: .75rem; align-items: center;
  border-block-end: max(var(--rule), 2px) solid var(--ink); padding-block: .25rem;
  font-size: clamp(1.05rem, 1.6cqi, 1.3rem);
}
form:focus-within { border-color: var(--accent); }
label { white-space: nowrap; font-weight: 600; }
input { background: transparent; border: 0; min-inline-size: 0; min-block-size: 2.75rem; color: inherit; font: inherit; padding: 0; flex: 1; caret-color: var(--accent); }
input:focus-visible { outline-offset: 0; }
form button { min-inline-size: 2.75rem; min-block-size: 2.75rem; text-align: center; color: var(--accent); font-size: 1.35em; }
form:has(input:placeholder-shown:not(:focus)) label::after {
  content: ""; position: absolute; inline-size: .6em; block-size: 1.15em;
  margin-inline-start: .75rem; inset-block-start: calc(50% - .575em);
  background: var(--accent); pointer-events: none;
}

.output { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; min-inline-size: 0; }
.echo { direction: ltr; font-size: var(--small-size); }
.answer { font-size: clamp(1.1rem, 1.9cqi, 1.45rem); line-height: 1.35; }
h2 { font: var(--display-weight) clamp(1.1rem, 1.7cqi, 1.35rem)/1.2 var(--display); margin-block-end: 1rem; }
.made .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 2rem clamp(1.25rem, 3cqi, 2.5rem); }
article { display: grid; gap: .6rem; align-content: start; }
article img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--corner); }
h3 { font-size: 1.15em; font-weight: 600; }
article a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
article p { color: var(--soft); }
.lately { display: grid; gap: .6rem; font-size: clamp(1.1rem, 1.8cqi, 1.35rem); }
.lately li::before { content: "+ "; color: var(--accent); font-weight: 700; }
.deck { margin: 0; display: grid; gap: 1rem; max-inline-size: 46rem; }
.deck > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: .5rem 1.5rem; }
.addresses { display: grid; gap: .25rem; }
.addresses a { display: inline-flex; min-block-size: 2.75rem; align-items: center; color: var(--accent); }

footer {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 1rem 3rem; min-inline-size: 0;
  padding-block-start: clamp(1.5rem, 3.5svh, 2.5rem);
  border-block-start: max(var(--rule), 2px) solid var(--line);
}
.ask { font: var(--display-weight) clamp(1.2rem, 2.3cqi, 1.85rem)/1.2 var(--display); max-inline-size: 32ch; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; color: var(--accent); }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }

@container (max-width: 30rem) {
  .deck > div { display: block; }
  form { gap: .45rem; }
  .commands { gap: .4rem; }
  .find { gap: 0 1rem; }
}
@media print {
  main { min-block-size: auto; display: block; inline-size: 100%; padding: 0; }
  .greeting { display: block; }
  .console, .echo, .answer, .addresses { display: none; }
  [data-command], .find a { display: block; }
  [data-command] { opacity: 1 !important; margin-block-start: 1.5rem; }
  .banner { max-block-size: 5rem; }
  footer { display: block; margin-block-start: 2rem; }
}`
};

// public/js/maker/templates/trail.js
function map(me) {
  let seed = 17;
  for (const c of me.name) seed = seed * 43 + c.codePointAt(0) >>> 0;
  const next = (max) => (seed = seed * 16807 % 2147483647) % max;
  const repeat = (n2, fn) => Array.from({ length: n2 }, (_, i) => fn(i));
  const a2 = next(240), b = next(320);
  const sin = Math.sin;
  function warp(x, y) {
    x += 43 * sin((y + a2) / 79) + 14 * sin((y + b) / 27);
    y += 54 * sin((x + b) / 94) + 11 * sin((x + a2) / 23);
    x += 26 * sin((y + b) / 52);
    return `${Math.round(x)} ${Math.round(y)}`;
  }
  const hills = repeat(4, (i) => {
    const cx = i * 330 - 40, cy = 100 + next(290);
    return repeat(14, (j) => {
      const r = 12 + 11 * j;
      const points2 = repeat(76, (k) => {
        const t = k * Math.PI / 38;
        return warp(cx + r * Math.cos(t), cy + r * 1.46 * sin(t));
      });
      return html`<path d="M${points2.join(" ")}Z" stroke-width="${j % 5 ? 1.3 : 3}"/>`;
    });
  });
  const stops = me.stops.length;
  const count = stops > 1 ? 1 + (stops - 1) * Math.ceil(5 / (stops - 1)) : 6;
  const points = repeat(count, (i) => [Math.round(85 + i * 830 / (count - 1)), Math.round(362 - 210 * i / (count - 1)) + next(156) - 78]);
  const legs = points.slice(1).map(([x, y], i) => {
    const [px, py] = points[i];
    const dx = x - px, mid = Math.round((py + y) / 2) + (i % 2 ? -54 : 54);
    return `M${px} ${py}C${px + dx * 0.35} ${py} ${px + dx * 0.15} ${mid} ${px + dx * 0.5} ${mid}S${x - dx * 0.42} ${y} ${x} ${y}`;
  });
  return html`<svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <g stroke="var(--line)" stroke-linejoin="round">
      ${hills}
      ${repeat(18, (i) => html`<path d="M${repeat(126, (j) => warp(9 * j - 64, i < 9 ? -99 + i * 12 : 500 + (i - 9) * 12)).join(" ")}"/>`)}
    </g>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="${legs.join("")}" stroke="var(--paper)" stroke-width="21"/>
      <path d="${legs.join("")}" stroke="var(--soft)" stroke-width="4" stroke-dasharray="3 11"/>
      ${legs.map((d) => html`<path class="leg" d="${d}" pathLength="1" stroke="var(--accent)" stroke-width="10" stroke-dasharray="1"/>`)}
    </g>
    ${points.map(([x, y], i) => {
    const pin = stops > 1 ? i % ((count - 1) / (stops - 1)) === 0 : i === count - 1 || !stops && !i;
    return pin && html`<g transform="translate(${x} ${y})">
        <g class="pin">
        <circle r="21" fill="var(--paper)" stroke="var(--ink)" stroke-width="7"/>
        <circle r="10" fill="var(--accent)"/>
        </g>
      </g>`;
  })}
    <g transform="translate(108 92)">
    <g class="compass" stroke="var(--ink)" stroke-width="3" fill="var(--paper)">
      <circle r="45"/>
      <circle r="36" stroke-dasharray="1 6"/>
      <path d="M0 -65L13 -12L55 0L13 12L0 65L-13 12L-55 0L-13 -12Z"/>
      <path d="M0 -65V65L13 12L0 0L-13 -12Z" fill="var(--ink)"/>
    </g>
    </g>
  </svg>`;
}
var trail_default = {
  id: "trail",
  name: "Trail",
  says: "A line across a map stops at each place you’ve lived.",
  asks: ["stops"],
  style: { palette: "glacier", type: "survey", shape: "cut", space: "open", paper: "plain" },
  live: ["trail"],
  page: (me) => html`<main class="trail">
    <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
    <figure data-bleed>
      ${map(me)}
      ${!!me.stops.length && html`<figcaption class="stops">
        ${me.words.stops && html`<h2>${me.words.stops}</h2>`}
        <ol>
          ${me.stops.map((row3, i) => html`<li>
            <button type="button" aria-pressed="${String(i === me.stops.length - 1)}">
              ${row3.year && html`<time>${row3.year}</time>`}
              ${row3.name}
            </button>
            ${row3.what && html`<p>${row3.what}</p>`}
          </li>`)}
        </ol>
      </figcaption>`}
    </figure>
    <article>
      ${intro(me)}
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </article>
  </main>`,
  css: `
  .trail{padding-block:var(--gap);overflow-wrap:anywhere}
  .trail h1{margin:0 var(--gutter);font-size:clamp(2.25rem,min(90vw / (var(--wide) * var(--display-set)),26vw),18rem);line-height:.93;letter-spacing:-.065em}
  .trail:dir(rtl) h1{letter-spacing:normal;line-height:1.25}
  .trail figure{margin:var(--row) 0;overflow:clip}
  .trail svg{display:block;inline-size:100%;block-size:clamp(25rem,46vw,45rem)}
  .trail:dir(rtl) svg{scale:-1 1}
  .trail figcaption{padding:var(--gap) var(--gutter)}
  .trail h2{margin:0 0 var(--row);font-size:1.25rem}
  .trail ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(15rem,100%),1fr));gap:var(--gap);margin:0;padding:0}
  .trail li{unicode-bidi:normal}
  .trail button{font:var(--display-weight) clamp(1.75rem,3vw,3.25rem)/1.1 var(--display);letter-spacing:var(--display-track);text-align:start;min-block-size:2.75rem;min-inline-size:2.75rem;max-inline-size:100%;overflow-wrap:anywhere}
  .trail time{display:block;font:var(--small-size)/1.4 var(--small);letter-spacing:normal}
  .trail button[aria-pressed=true]{color:var(--accent);text-decoration:underline}
  .trail p{margin:.6em 0 0;font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .trail article{margin-inline:var(--gutter);max-inline-size:46rem}
  .trail article p:first-child,.trail .ask{font-size:clamp(2rem,3vw,3.75rem);line-height:1.2}
  .trail .ask{margin-block-start:var(--gap)}
  .trail .find{display:flex;flex-wrap:wrap;gap:0 1.25rem;margin-block-start:var(--row)}
  .trail a{max-inline-size:100%}
  .trail .pin,.trail .compass{--mark:max(1,calc(32rem / 100vw));scale:var(--mark) calc(var(--mark) * 50vw / clamp(25rem,46vw,45rem))}
  @media(max-width:38rem){.trail .leg{stroke-width:15}.trail h1{font-size:clamp(2.25rem,min(88vw / (var(--wide) * var(--display-set)),44vw),14rem)}}
  @media print{.trail .leg{stroke-dashoffset:0}.trail li{break-inside:avoid}.trail figure{overflow:visible}}
  `
};

// public/js/maker/templates/wall.js
var wall_default = {
  id: "wall",
  name: "Wall",
  says: "Your photos hang edge to edge and open to fill the window.",
  asks: ["photos"],
  style: { palette: "carbon", type: "folio", shape: "cut", space: "regular", paper: "plain" },
  live: ["wall"],
  page: (me) => html`
<main>
<header>
<h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
${(me.days || me.own) && html`<div>
${intro(me)}
</div>`}
</header>
${me.photos.length > 0 && html`<div class="prints" data-bleed>
${me.photos.map((photo2, i) => html`<figure>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.enlarge} ${i + 1}${(photo2.alt || photo2.caption) && " · " + (photo2.alt || photo2.caption)}">
${shot(photo2)}
</button>
${photo2.caption && html`<figcaption>${photo2.caption}</figcaption>`}
</figure>
`)}
</div>
<dialog aria-label="${me.words.enlarge}">
<form method="dialog">
<button type="submit" aria-label="${me.words.close}" autofocus>
<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
<path d="M3 3L21 21M3 21L21 3"/>
</svg>
</button>
</form>
<figure></figure>
</dialog>`}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { min-block-size: 100svh; display: flex; flex-direction: column; container-type: inline-size; --edge: clamp(1rem, 2.6cqi, 2.75rem); }
/* The name is as wide as the wall lets it be, like the title painted at the start of a show */
header { flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: clamp(2rem, 6cqi, 5rem); padding: var(--edge); }
h1 { order: 1; margin-block-start: auto; font-size: clamp(3rem, min(92cqi / (var(--wide) * var(--display-set)), 66svh), 40rem); line-height: .82; letter-spacing: -.06em; margin-inline-start: -.045em; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.3; letter-spacing: 0; }
header div { max-inline-size: 27em; font-size: clamp(1.25rem, 2cqi, 1.75rem); line-height: 1.28; }
header p + p { color: var(--soft); }
/* Each row is as tall as the others and no photo is cropped. wall.js works out the widths that fill it */
.prints { display: flex; flex-wrap: wrap; gap: 3rem .5rem; padding-inline: .5rem; }
figure { break-inside: avoid; }
.prints figure { flex: var(--shape, 0) 1 calc(var(--shape, 1) * var(--tall)); --tall: clamp(17rem, 40cqi, 40rem); max-inline-size: calc(var(--shape, 3) * 56rem); }
.prints button, .prints img { display: block; inline-size: 100%; border-radius: var(--corner); }
.prints button { min-block-size: 2.75rem; cursor: zoom-in; }
.prints figcaption { margin: .75rem calc(var(--edge) - .5rem) 0; max-inline-size: 34em; }
footer { display: grid; gap: 1.5rem; padding: clamp(5rem, 14cqi, 12rem) var(--edge) var(--edge); }
footer p { max-inline-size: 15em; font: var(--display-weight) clamp(2.25rem, 7cqi, 6.5rem)/.98 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.75rem; font-size: 1.15em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
/* Opened, a photo has the window to itself */
dialog { inline-size: 100%; block-size: 100%; max-inline-size: 100%; max-block-size: 100%; padding: 0; border: 0; color: var(--ink); background: var(--paper); }
dialog[open] { display: grid; }
dialog form { position: fixed; inset-block-start: .75rem; inset-inline-end: .75rem; z-index: 1; }
dialog button { display: grid; place-items: center; inline-size: 3rem; block-size: 3rem; background: var(--paper); border-radius: 50%; }
dialog button:focus-visible { outline-offset: -.25rem; }
dialog svg { inline-size: 1.4rem; }
dialog figure { display: grid; grid-template-rows: minmax(0, 1fr) auto; block-size: 100svh; }
dialog img { inline-size: 100%; block-size: 100%; object-fit: contain; }
dialog figcaption { padding: 1rem 1.25rem 1.25rem; text-align: center; }
@container (max-width: 39rem) {
  .prints { gap: 2.5rem; padding: 0; }
  .prints figure { flex: 1 0 100%; max-inline-size: 100%; }
}
@media print {
  main { min-block-size: 0; font-size: 1rem; }
  header, footer { padding: 0; }
  h1 { font-size: 5rem; }
  .prints { display: block; columns: 2; column-gap: 1.5rem; margin-block-start: 1.5rem; padding: 0; }
  .prints figure { margin-block-end: 1rem; }
  .prints img { max-block-size: 11rem; object-fit: contain; }
  footer { margin-block-start: 2rem; }
  footer p { font-size: 1.75rem; }
  dialog[open] { display: none; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/window.js
var window_default = {
  id: "window",
  name: "Window",
  says: "Your name stands in the view outside, under the sky you have right now.",
  asks: ["view", "hellos", "photo", "made", "lately", "deck"],
  style: { palette: "glacier", type: "daily", shape: "cut", space: "open", paper: "plain" },
  live: ["view"],
  page: (me) => html`
<header class="outside" data-view="${me.view}" data-clock="${me.zone}">
<canvas class="sky" aria-hidden="true"></canvas>
<button type="button" class="day" aria-label="${me.words.day}" hidden></button>
<div class="above">
<div>
${hello(me)}
${me.days && html`<p>${me.days}</p>`}
</div>
${clock(me)}
</div>
<h1${me.name.length > 20 && raw(' class="long"')} style="--wide: ${wide(me.name)}">${me.name}</h1>
<canvas class="land" aria-hidden="true"></canvas>
</header>
${(me.own || me.photo || me.made.length > 0 || me.lately.length > 0 || me.deck.length > 0 || me.ask || me.links.length > 0) && html`<main>
${(me.own || me.photo) && html`<div class="who">
${me.own && html`<p>${me.own}</p>`}
${photo(me)}
</div>`}
${section(me.words.made, me.made.length > 0 && html`<ul class="made">
${me.made.map((t) => html`<li>
${shot(t)}
${t.name && html`<h3>${named(t)}</h3>`}
${t.about && html`<p>${t.about}</p>`}
${t.year && html`<small>${t.year}</small>`}
</li>
`)}
</ul>`)}
${section(me.words.lately, list(me.lately, "lately"))}
${deck(me)}
${(me.ask || me.links.length > 0) && html`<div class="ask">
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</div>`}
</main>`}`,
  css: `
/* Everything outside: the sky at the back, then your words, then the land in front */
.outside { position: relative; isolation: isolate; display: flex; flex-direction: column; justify-content: space-between; min-block-size: 100svh; overflow: clip; container-type: inline-size; color: var(--on-top, var(--ink)); --foot: 6.5rem; }
.outside canvas { position: absolute; inset-inline: 0; inset-block-end: 0; inline-size: 100%; image-rendering: pixelated; pointer-events: none; }
.sky { z-index: -2; }
.day { position: absolute; inset: 0; z-index: -1; }
.day:focus-visible { outline: .25rem solid var(--on-top); outline-offset: -.75rem; z-index: 1; }
.above { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: start; gap: .5rem 3rem; padding: clamp(1.25rem, 3cqi, 2.75rem) clamp(1.25rem, 3.5cqi, 3.5rem); font-size: clamp(1.25rem, 2.1cqi, 1.875rem); line-height: 1.3; }
.above > div { max-inline-size: 25em; }
.above .hello { color: inherit; font-weight: var(--display-weight); }
.clock { padding-block-start: .4em; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
/* As wide as the window lets it be, with its feet behind the hills */
h1 { color: var(--on-sky, var(--ink)); margin-inline: 3cqi; font-size: clamp(2.75rem, min(92cqi / (var(--wide) * var(--display-set)), 62svh), 34rem); line-height: .8; letter-spacing: -.055em; text-wrap: wrap; }
h1.long { line-height: .92; letter-spacing: -.04em; margin-block-start: 2rem; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.25; letter-spacing: 0; }
.ready h1 { margin-block-end: var(--foot); }
.outside[data-view="mountains"], .outside[data-view="city"] { --foot: 13rem; }
.outside[data-view="sea"] { --foot: 5.5rem; }

main { padding: clamp(3.5rem, 9vw, 8rem) clamp(1.25rem, 3.5vw, 3.5rem); display: grid; gap: clamp(4rem, 10vw, 9rem); max-inline-size: 100rem; margin-inline: auto; container-type: inline-size; }
.who { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: 2.5rem clamp(2rem, 6cqi, 6rem); align-items: end; }
.who p { font: var(--display-weight) clamp(2rem, 4.6cqi, 4.25rem)/1.06 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.me { inline-size: 100%; }
h2 { margin-block-end: 1.5rem; font: var(--display-weight) clamp(1.5rem, 2.4cqi, 2.25rem)/1.15 var(--display); letter-spacing: var(--display-track); }
.made { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 3rem clamp(1.5rem, 3cqi, 3rem); align-items: end; }
.made li { break-inside: avoid; }
.made img { inline-size: 100%; margin-block-end: 1rem; }
h3 { font-weight: 600; font-size: 1.2em; }
.made a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
.made p, small { color: var(--soft); }
small { unicode-bidi: normal; font: var(--small-weight) var(--small-size)/1.6 var(--small); }
.lately { font: var(--display-weight) clamp(1.75rem, 3.6cqi, 3.25rem)/1.18 var(--display); letter-spacing: var(--display-track); }
.deck { margin: 0; display: grid; gap: 1.25rem; font-size: 1.15em; }
.deck > div { display: flex; flex-wrap: wrap; gap: 0 .6em; }
.deck dd { font-weight: 600; }
.ask p { max-inline-size: 18em; font: var(--display-weight) clamp(2rem, 6.2cqi, 5.5rem)/1.02 var(--display); letter-spacing: var(--display-track); text-wrap: balance; margin-block-end: 2rem; }
.find { display: flex; flex-wrap: wrap; gap: 0 2rem; font-size: 1.2em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@container (max-width: 38rem) {
  .outside { --foot: 4.75rem; }
  .ready h1 { margin-block-end: 5.25rem; }
}
@media print {
  .outside { min-block-size: 0; display: block; color: var(--ink); }
  .day { display: none; }
  .ready h1 { margin-block: 1rem 0; font-size: 4rem; line-height: 1; }
  .above, main { padding-inline: 0; }
  main { gap: 2rem; padding-block: 2rem; font-size: 1rem; }
  .who p, .ask p, .lately { font-size: 1.5rem; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/work.js
var em5 = (c) => /[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 0.98 : /[ijltfrI1.,'’-]/.test(c) ? 0.42 : new RegExp("\\p{Lu}", "u").test(c) ? 0.72 : 0.6;
var wide5 = (name) => Math.max(2, ...name.split(/\s+/).map((w) => [...w].reduce((n2, c) => n2 + em5(c), 0))).toFixed(2);
var work_default = {
  id: "work",
  name: "Work",
  says: "A list of projects opens one at a time to show what you did.",
  asks: ["work", "photo", "deck"],
  style: { palette: "studio", type: "survey", shape: "cut", space: "regular", paper: "plain" },
  live: ["work"],
  page: (me) => {
    const items2 = me.work;
    const title = me.words.work;
    const hasFoot = items2.length > 0 && (me.own || me.photo) || me.deck.length > 0 || me.ask || me.links.length > 0 || me.city;
    return html`
<main>
<header class="head${!items2.length ? " solo" : ""}">
<h1${me.name.length > 18 && raw(' class="long"')} style="--wide: ${wide5(me.name)}">${me.name}</h1>
${me.days && html`<p class="lead">${me.days}</p>`}
${!items2.length && me.own && html`<p class="own">${me.own}</p>`}
${!items2.length && me.photo && html`<figure class="solo-photo">${photo(me)}</figure>`}
</header>
${items2.length > 0 && html`<section class="cases" aria-labelledby="work-head">
<div class="board">
<div class="index-bar">
<h2 id="work-head" class="sr-only">${title}</h2>
<nav class="picks" aria-label="${title}">
${items2.map((r, i) => html`<a class="pick" href="#study-${i}" data-pick="${i}"${i === 0 && raw(' aria-current="true"')}>
<span class="name">${r.name || r.alt || title}</span>
${r.year && html`<span class="yr">${r.year}</span>`}
</a>
`)}
</nav>
</div>
<div class="stage">
${items2.map((r, i) => html`<article class="study${i === 0 ? " is-on" : ""}${!r.photo ? " no-photo" : ""}" id="study-${i}" data-study="${i}">
${r.photo && html`<figure class="plate">
${shot(r)}
</figure>`}
<div class="study-body">
<div class="study-head">
<h3>${r.name || r.alt || title}</h3>
${r.year && html`<span class="yr">${r.year}</span>`}
</div>
${r.did || r.after ? html`<dl class="notes">
${r.about && html`<div>
<dt>${me.words.before}</dt>
<dd>${r.about}</dd>
</div>`}
${r.did && html`<div>
<dt>${me.words.did}</dt>
<dd>${r.did}</dd>
</div>`}
${r.after && html`<div class="outcome">
<dt>${me.words.after}</dt>
<dd>${r.after}</dd>
</div>`}
</dl>` : r.about && html`<p class="summary">${r.about}</p>`}
${r.href && html`<p class="visit"><a href="${r.href}">${r.href.replace(/^https?:\/\//, "")} ↗</a></p>`}
</div>
</article>
`)}
</div>
</div>
</section>`}
${hasFoot && html`<footer class="foot">
${items2.length > 0 && (me.own || me.photo) && html`<div class="about">
${me.photo && photo(me)}
${me.own && html`<p class="own">${me.own}</p>`}
</div>`}
${deck(me)}
${(me.ask || me.links.length > 0 || me.city) && html`<div class="end">
${me.ask && html`<p class="ask">${me.ask}</p>`}
<div class="meta">
${find(me)}
${clock(me)}
</div>
</div>`}
</footer>`}
</main>`;
  },
  css: `
/* Studio monograph: compact masthead, quiet index strip, full-width project plates aligned to one crisp edge */
main {
  container-type: inline-size; inline-size: min(100%, 92rem); margin-inline: auto;
  padding: clamp(1.25rem, 3.5vw, 2.75rem) clamp(1rem, 4vw, 3.5rem) clamp(3rem, 7vw, 6rem);
}
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.head {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 28rem);
  align-items: end; gap: 1rem clamp(1.5rem, 4cqi, 4rem);
  padding-block-end: clamp(1.25rem, 3cqi, 2.25rem);
}
.head h1 { font-size: clamp(2.25rem, min(52cqi / var(--wide), 5rem), 5.25rem); line-height: .94; letter-spacing: -.045em; }
.head h1.long { font-size: clamp(1.75rem, min(50cqi / var(--wide), 3.25rem), 3.25rem); line-height: 1.04; }
h1:lang(ar), h1:lang(fa), h1:lang(ur), h1:lang(he) { line-height: 1.22; letter-spacing: 0; }
.lead { font-size: clamp(1.1rem, 1.8cqi, 1.35rem); line-height: 1.38; color: var(--soft); }

/* When there are no projects yet, the studio statement commands the whole first screen */
.head.solo {
  display: flex; flex-direction: column; justify-content: center; align-items: start;
  min-block-size: min(76svh, 46rem); gap: clamp(1.25rem, 3cqi, 2.5rem);
  padding-block: clamp(2rem, 6svh, 5rem) clamp(2rem, 5svh, 4rem);
  border-block-end: max(var(--rule), 2px) solid var(--ink);
}
.head.solo h1 { font-size: clamp(3.25rem, min(86cqi / var(--wide), 28svh), 14rem); line-height: .88; letter-spacing: -.055em; }
.head.solo h1.long { font-size: clamp(2rem, min(72cqi / var(--wide), 14svh), 4.75rem); line-height: 1.02; }
.head.solo .lead { font-size: clamp(1.35rem, 2.8cqi, 2.35rem); line-height: 1.22; max-inline-size: 34ch; color: var(--ink); }
.head.solo .own { font-size: clamp(1.1rem, 1.8cqi, 1.4rem); max-inline-size: 42ch; color: var(--soft); }
.solo-photo { inline-size: 100%; margin-block-start: 1rem; }
.solo-photo img { inline-size: min(100%, 42rem); }

/* Quiet horizontal project index that stays out of the work's way */
.cases { margin-block-start: .5rem; }
.index-bar { border-block-start: var(--rule) solid var(--line); padding-block: .35rem; margin-block-end: clamp(1rem, 2.5cqi, 1.75rem); }
.picks { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem clamp(1.25rem, 2.8cqi, 2.5rem); }
.pick {
  display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: .15rem .5rem;
  max-inline-size: 100%; min-block-size: 2.75rem; padding-block: .55rem;
  text-decoration: none; color: var(--soft); border-block-end: 3px solid transparent;
  font: var(--small-weight) clamp(.95rem, 1.35cqi, 1.05rem)/1.25 var(--small);
  transition: color 140ms ease, border-color 140ms ease;
}
.pick .name { font-weight: 500; overflow-wrap: anywhere; }
.pick .yr { font-variant-numeric: tabular-nums; color: var(--soft); }
.pick[aria-current="true"] { color: var(--ink); border-block-end-color: var(--accent); }
.pick[aria-current="true"] .name { font-weight: 700; }
@media (hover: hover) { .pick:hover { color: var(--ink); } }

/* The full-page project plate and editorial spread */
.stage { position: relative; }
.board[data-staged] .study:not(.is-on) { display: none; }
.board[data-staged] .study.is-on { animation: work-in 200ms ease both; }
@keyframes work-in { from { opacity: 0; translate: 0 .35rem; } to { opacity: 1; translate: 0 0; } }

.study { display: grid; gap: clamp(1.75rem, 3.8cqi, 3.25rem); }
.board:not([data-staged]) .study + .study { margin-block-start: clamp(3rem, 7cqi, 6rem); padding-block-start: clamp(2rem, 5cqi, 4rem); border-block-start: var(--rule) solid var(--line); }
.plate img { inline-size: 100%; aspect-ratio: 16 / 9; max-block-size: 65svh; object-fit: cover; border-radius: var(--corner); }

.study-body { display: grid; gap: clamp(1.5rem, 3.2cqi, 2.75rem); }
.study-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .5rem 2rem; }
.study-head h3 { font: var(--display-weight) clamp(2rem, 4.8cqi, 4.25rem)/1.02 var(--display); letter-spacing: var(--display-track); }
.study.no-photo { padding-block-start: clamp(1.5rem, 4.5cqi, 3.25rem); }
.study.no-photo .study-head h3 { font-size: clamp(2.25rem, 6cqi, 5.25rem); }
.study-head .yr { font: var(--small-weight) clamp(1rem, 1.5cqi, 1.15rem)/1.2 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

.notes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1.75rem clamp(2rem, 4.5cqi, 4.25rem); margin: 0; align-items: start; }
.notes > div { min-inline-size: 0; display: grid; gap: .5rem; }
.notes dt { font: var(--small-weight) clamp(.95rem, 1.25cqi, 1.05rem)/1.3 var(--small); color: var(--soft); }
.notes dd { margin: 0; font-size: clamp(1.1rem, 1.5cqi, 1.25rem); line-height: 1.48; }
.notes .outcome dt { color: var(--accent); font-weight: 600; }
.notes .outcome dd { font: var(--display-weight) clamp(1.25rem, 2.3cqi, 1.85rem)/1.18 var(--display); letter-spacing: -.02em; color: var(--ink); }
.summary { max-inline-size: 46rem; font-size: clamp(1.15rem, 1.7cqi, 1.35rem); line-height: 1.45; }
.visit a { display: inline-flex; align-items: center; min-block-size: 2.75rem; font: var(--small-weight) clamp(1rem, 1.35cqi, 1.1rem)/1.3 var(--small); color: var(--accent); font-weight: 600; }

/* Studio colophon footer: large unbordered photo beside after-hours statement */
.foot {
  margin-block-start: clamp(3.5rem, 9cqi, 7.5rem);
  padding-block-start: clamp(2.5rem, 6cqi, 5rem);
  border-block-start: max(var(--rule), 2px) solid var(--ink);
  display: grid; gap: clamp(2.5rem, 6cqi, 4.5rem);
}
.about { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1.75rem clamp(2rem, 5cqi, 5rem); align-items: end; }
.about .me { inline-size: 100%; border-radius: var(--corner); }
.about .own { font: var(--display-weight) clamp(1.6rem, 3.6cqi, 3rem)/1.08 var(--display); letter-spacing: -.025em; max-inline-size: 22ch; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1.25rem 2.5rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); margin-block-end: .25rem; }
.deck dd { font-size: 1.1rem; }
.end { display: grid; gap: 1.5rem; }
.ask { font: var(--display-weight) clamp(1.75rem, 4.5cqi, 3.6rem)/1.05 var(--display); letter-spacing: var(--display-track); max-inline-size: 22ch; }
.meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .75rem 2rem; }
.find { display: flex; flex-wrap: wrap; gap: .25rem 1.75rem; font-size: 1.15rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@container (max-width: 46rem) {
  .head { grid-template-columns: minmax(0, 1fr); align-items: start; }
  .plate img { aspect-ratio: 4 / 3; }
}
@container (max-width: 22rem) {
  .head h1, .head h1.long, .head.solo h1 { font-size: 2rem; }
  .study-head h3, .study.no-photo .study-head h3 { font-size: 1.65rem; }
}
@media print {
  main { padding: 0; }
  .head.solo { min-block-size: 0; padding-block: 0 1.5rem; }
  .index-bar { display: none; }
  .board[data-staged] .study { animation: none; display: grid !important; break-inside: avoid; margin-block-start: 2rem; }
  .plate img { max-block-size: 16rem; object-fit: contain; }
  .about { grid-template-columns: 12rem 1fr; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/index.js
var TEMPLATES = [window_default, gazette_default, letter_default, poster_default, scrapbook_default, shelf_default, loom_default, resume_default, trail_default, wall_default, sleeve_default, now_default, work_default, card_default, field_default, interview_default, departures_default, notebook_default, terminal_default, directory_default];
var templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? window_default;

// public/js/maker/build.js
var BASE = `*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; overflow-x: clip; overflow-wrap: break-word; background-color: var(--paper); color: var(--ink); font: var(--text-weight) var(--text-size)/var(--text-lead) var(--text); letter-spacing: var(--text-track); }
h1, h2, h3, p, ul, ol, figure, blockquote { margin: 0; padding: 0; }
h1, h2, h3, p, li, dt, dd, figcaption, blockquote { overflow-wrap: anywhere; }
h1, h2, h3 { text-wrap: balance; }
h1 { font: var(--display-weight) var(--display-size)/var(--display-lead) var(--display); letter-spacing: var(--display-track); }
h2 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h3 { font: inherit; }
p { text-wrap: pretty; }
ul, ol { list-style: none; }
h3, p, li, dd, blockquote { unicode-bidi: plaintext; }
:is(h3, p, li):has(> :is(a, button):only-child) { unicode-bidi: normal; }
img { display: block; max-width: 100%; height: auto; }
button { padding: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: start; cursor: pointer; touch-action: manipulation; }
a { color: inherit; text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 0.25em; }
button.hello { min-height: 2.75rem; }
.hello { color: var(--accent); }
.deck dt { color: var(--soft); }
.deck dd { margin: 0; }
.find a { display: inline-flex; align-items: center; min-height: 2.75rem; overflow-wrap: anywhere; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 0.25rem; }
@media (hover: hover) { a:hover { color: var(--accent); } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
@media (forced-colors: active) { button { border: 1px solid; } }
@media print {
  :root, :root[data-theme] { color-scheme: light; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { background: none; }
  canvas, button[data-light] { display: none !important; }
  .find a[href^="http"]::after { content: "(" attr(href) ")"; margin-inline-start: 0.35em; }
}
`;
function make(answers, pick2 = {}, { shape = (me) => me, fontAt } = {}) {
  const me = shape(person(answers)), template = templateOf(pick2.template), style = styleOf(pick2, template.style);
  return {
    me,
    template,
    style,
    css: `${tokens(style, fontAt)}
${BASE}
/* ${template.name} */${template.css}
`,
    body: tidy(template.page(me)),
    live: ["everyday", ...template.live ?? []]
  };
}
function icon({ me, style }) {
  const [first] = new Intl.Segmenter(me.lang, { granularity: "grapheme" }).segment(me.name || "·");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${colorsOf(style).light[4]}"/><text x="16" y="23" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="20" fill="${colorsOf(style).light[0]}">${esc((first?.segment ?? "·").toLocaleUpperCase(me.lang))}</text></svg>`;
}
var STARTED = "https://mubbie.dev/steal";
function pageOf(made, { scripts, css, js, iconHref, bare = false } = {}) {
  const { me } = made, says = [me.days, me.own, me.line, me.letter[0]].filter(Boolean).join(" ").slice(0, 300) || me.full;
  const code = scripts && made.live.map((n2) => scripts[n2].replace("export function", "function").replaceAll("</script", "<\\/script").trim()).join("\n\n");
  return `<!DOCTYPE html>
<html lang="${esc(me.lang)}"${me.dir === "rtl" ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(me.full)}</title>
<meta name="description" content="${esc(says)}">
<meta property="og:title" content="${esc(me.full)}">
<meta property="og:description" content="${esc(says)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${esc(iconHref ?? `data:image/svg+xml,${encodeURIComponent(icon(made))}`)}">
<!-- Your website. The words are in the body, the look is in the style, and it's all yours to change.
     Started at ${STARTED}, which also says how to put it online. -->
${css ? `<link rel="stylesheet" href="${css}">` : `<style>
${made.css}</style>`}
</head>
<body>
${made.body}
${bare ? "" : js ? `<script src="${js}"></script>` : `<script>
${code}

${made.live.map((n2) => `${n2}(document);`).join("\n")}
</script>`}
</body>
</html>
`;
}

// public/js/maker/strip.js
var word = (b, at, n2 = 4) => String.fromCharCode(...b.subarray(at, at + n2));
var join = (parts) => {
  const out = new Uint8Array(parts.reduce((n2, p) => n2 + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
var view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
function strip(b) {
  try {
    if (b[0] === 255 && b[1] === 216) return jpeg(b);
    if (word(b, 1, 3) === "PNG") return png(b);
    if (word(b, 0) === "RIFF" && word(b, 8) === "WEBP") return webp(b);
  } catch {
  }
  return null;
}
function jpeg(b) {
  const v = view(b), out = [b.subarray(0, 2)];
  let turned = 1, at = 2;
  for (; ; ) {
    while (b[at] === 255 && b[at + 1] === 255) at++;
    const kind = b[at + 1];
    if (b[at] !== 255) return null;
    if (kind === 217) {
      out.push(b.subarray(at, at + 2));
      break;
    }
    let end = at + 2 + v.getUint16(at + 2);
    if (kind === 225 && word(b, at + 4) === "Exif") turned = way(v, at + 10) || turned;
    if (kind === 218) {
      while (!(b[end] === 255 && b[end + 1] && (b[end + 1] < 208 || b[end + 1] > 215))) if (++end >= b.length) return null;
    }
    const note = kind === 254 || kind > 224 && kind < 240 && kind !== 238 && !(kind === 226 && word(b, at + 4, 11) === "ICC_PROFILE");
    if (!note) out.push(b.subarray(at, end));
    at = end;
  }
  if (turned > 1) out.splice(1, 0, Uint8Array.of(255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, turned, 0, 0, 0, 0, 0, 0));
  return join(out);
}
function way(v, at) {
  const little = v.getUint16(at) === 18761, first = at + v.getUint32(at + 4, little);
  for (let i = 0, n2 = v.getUint16(first, little); i < n2; i++) {
    const tag = first + 2 + i * 12;
    if (v.getUint16(tag, little) === 274) {
      const to = v.getUint16(tag + 8, little);
      return to <= 8 ? to : 1;
    }
  }
  return 0;
}
function png(b) {
  const v = view(b), out = [b.subarray(0, 8)];
  for (let at = 8; at < b.length; ) {
    const kind = word(b, at + 4), end = at + 12 + v.getUint32(at);
    if (end > b.length) return null;
    if (!["eXIf", "tEXt", "zTXt", "iTXt", "tIME"].includes(kind)) out.push(b.subarray(at, end));
    if (kind === "IEND") return join(out);
    at = end;
  }
  return null;
}
function webp(b) {
  const v = view(b), out = [b.slice(0, 12)];
  for (let at = 12, last = Math.min(b.length, 8 + v.getUint32(4, true)); at + 8 <= last; ) {
    const kind = word(b, at), size2 = v.getUint32(at + 4, true), end = Math.min(b.length, at + 8 + size2 + (size2 & 1));
    if (kind !== "EXIF" && kind !== "XMP ") {
      const part2 = b.slice(at, end);
      if (kind === "VP8X") part2[8] &= ~12;
      out.push(part2);
    }
    at = end;
  }
  const all = join(out);
  view(all).setUint32(4, all.length - 8, true);
  return all;
}

// public/js/maker/zip.js
var TABLE = Uint32Array.from({ length: 256 }, (_, n2) => {
  for (let k = 0; k < 8; k++) n2 = n2 & 1 ? 3988292384 ^ n2 >>> 1 : n2 >>> 1;
  return n2;
});

// public/js/maker/take.js
var TEXTS = { days: "My days", own: "When the day is mine", line: "In six words", ask: "The ask", to: "Letter to", letter: "Letter", bye: "Sign off", ps: "P.S.", secret: "Secret word", says: "What it says" };
var LISTS = { hellos: "Hello", lately: "Lately", no: "Saying no to", school: "School", links: "Find me", voice: "How I write", off: "Keep off the site" };
var TABLES = { made: "Made", work: "Work", writing: "Writing", loves: "Loves", stops: "Where I’ve lived", jobs: "Jobs", photos: "Photos" };
var HEADS = { Called: "name", City: "city" };
var FRONT = { zone: "zone", window: "view", emblem: "emblem", language: "lang", updated_on_page: "updated" };
var flat = (t) => String(t ?? "").replace(/\s*\n\s*/g, " ").trim();
var keep = (t) => String(t ?? "").replace(/\r\n?/g, "\n").trim().replace(/^(#|- |<!--)/gm, "\\$1");
var free = (t) => t.replace(/^\\(#|- |<!--)/gm, "$1").trim();
function toMe(a2, pick2, { today = /* @__PURE__ */ new Date(), photoAt = {} } = {}) {
  const out = ["---", "me: 1", `updated: ${today.toISOString().slice(0, 10)}`];
  for (const [k, v] of Object.entries(pick2)) if (v) out.push(`${k}: ${flat(v)}`);
  for (const [k, id] of Object.entries(FRONT)) if (a2[id]) out.push(`${k}: ${flat(a2[id])}`);
  out.push("---", "", `# ${flat(a2.full || a2.name)}`, "", "<!--", "Everything you told the maker at mubbie.dev, in your own words. Change anything in a text editor,", "open it there again, or hand it to an AI agent to build from. It’s private, so keep it off your site.", "-->", "");
  for (const [label, id] of Object.entries(HEADS)) if (a2[id]?.trim()) out.push(`${label}: ${flat(a2[id])}`);
  const part2 = (title, body) => out.push("", `## ${title}`, "", ...body);
  for (const [id, title] of Object.entries(LISTS)) if (["hellos"].includes(id) && a2[id]?.trim()) part2(title, items(a2[id]));
  for (const [id, title] of Object.entries(TEXTS)) if (a2[id]?.trim()) part2(title, [keep(a2[id])]);
  for (const [id, title] of Object.entries(TABLES)) {
    const rows2 = (a2[id] ?? []).map((r, i) => [r, i]).filter(([r]) => Object.values(r).some(Boolean));
    if (!rows2.length) continue;
    const [first, ...rest] = ROWS[id];
    part2(title, rows2.flatMap(([r, i]) => [`- ${flat(first === "photo" ? photoAt[`${id}.${i}`] ?? "a photo to attach" : r[first])}`, ...rest.flatMap((k) => {
      if (k === "photo") return r.photo ? [`  - photo: ${photoAt[`${id}.${i}`] ?? "to attach"}`] : [];
      if (!r[k]?.trim()) return [];
      return k === "text" ? ["  - text:", ...r[k].trim().split("\n").map((l) => `    ${l}`)] : [`  - ${k}: ${flat(r[k])}`];
    })]));
  }
  if (a2.photo) part2("Photo", [`- ${photoAt.photo ?? "to attach"}`, ...a2.alt ? [`  - alt: ${flat(a2.alt)}`] : []]);
  if (a2.deck?.some((d) => d.answer?.trim())) part2("One more", a2.deck.filter((d) => d.answer?.trim()).map((d) => `- ${flat(d.label)}: ${flat(d.answer)}`));
  for (const [id, title] of Object.entries(LISTS)) if (id !== "hellos" && a2[id]?.trim()) part2(title, items(a2[id]));
  if (a2.signature) part2("Signature", [a2.signature]);
  const words2 = Object.entries(a2.words ?? {}).filter(([, v]) => v?.trim());
  if (words2.length) part2("Words on the page", words2.map(([k, v]) => `- ${k}: ${flat(v)}`));
  if (a2.rest?.trim()) out.push("", a2.rest.trim());
  return `${out.join("\n")}
`;
}
var items = (text) => text.split("\n").map(flat).filter(Boolean).map((l) => `- ${l}`);
var plain = (t) => t.trim().replace(/[‘’]/g, "'").replace(/\s+/g, " ").toLowerCase();
var by = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [plain(v), k]));
var BLOCKS = { ...by(TEXTS), ...by(LISTS), ...by(TABLES), signature: "signature", "one more": "deck", "words on the page": "words", photo: "photo" };
function fromMe(text) {
  const a2 = {}, pick2 = {}, at = {}, [, front = "", body = ""] = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/) ?? [null, "", text];
  for (const line of front.split("\n")) {
    const [, k, v] = line.match(/^\s*(\w+):\s*(.+?)\s*$/) ?? [];
    if (!k) continue;
    const val = v.replace(/^(["'])(.*)\1$/, "$2");
    if (FRONT[k]) a2[FRONT[k]] = val;
    else pick2[k] = val;
  }
  const [top, ...parts] = body.replace(/^<!--[\s\S]*?-->$/gm, "").split(/^## /m), rest = [];
  a2.full = top.match(/^# (.+)$/m)?.[1]?.trim() ?? "";
  for (const [label, id] of Object.entries(HEADS)) a2[id] = top.match(new RegExp(`^${label}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
  let known = "me" in pick2 || !!a2.name;
  a2.name ||= a2.full;
  if (a2.full === a2.name) a2.full = "";
  for (const part2 of parts) {
    const cut = part2.indexOf("\n"), title = part2.slice(0, cut < 0 ? void 0 : cut), inside = cut < 0 ? "" : part2.slice(cut + 1).replace(/\s+$/, "").replace(/^\n+/, "");
    const id = BLOCKS[plain(title)], list2 = inside.replace(/^(\s*)[*•+] /gm, "$1- ");
    if (!id) {
      rest.push(`## ${part2.trim()}`);
      continue;
    }
    known = true;
    if (id in TEXTS) a2[id] = free(inside);
    else if (id in LISTS) a2[id] = list2.split("\n").map((l) => l.replace(/^\s*(- |> )/, "").trim()).filter(Boolean).join("\n");
    else if (id === "signature") a2.signature = inside.trim();
    else if (id === "deck") a2.deck = [...list2.matchAll(/^- ([^:\n]+):\s*(.+)$/gm)].map(([, label, answer]) => ({ label, answer: answer.trim() }));
    else if (id === "words") a2.words = Object.fromEntries([...list2.matchAll(/^- (\w+):\s*(.+)$/gm)].map(([, k, v]) => [k, v.trim()]));
    else if (id === "photo") {
      a2.alt = list2.match(/^\s+- (?:alt|shows):\s*(.+)$/m)?.[1]?.trim() ?? "";
      at.photo = list2.match(/^- (.+)$/m)?.[1]?.trim();
    } else {
      const [first] = ROWS[id];
      a2[id] = list2.split(/^(?=- )/m).filter((c) => /^- /.test(c)).map((chunk, i) => {
        const lead = chunk.match(/^- (.+)$/m)?.[1]?.trim() ?? "", r = first === "photo" ? {} : { [first]: lead };
        if (first === "photo") at[`${id}.${i}`] = lead;
        const long = chunk.match(/^\s+- text:[ \t]*\n((?:(?: {4}| {2,3}(?! *- \w+:)).*\n?|[ \t]*\n)+)/m);
        for (const [, k, v] of (long ? chunk.replace(long[0], "") : chunk).matchAll(/^\s+- (\w+):[ \t]*(\S.*)$/gm)) {
          if (k === "photo") at[`${id}.${i}`] = v.trim();
          else if (k === "shows") r.alt = v.trim();
          else if (ROWS[id].includes(k)) r[k] = v.trim();
        }
        if (long) r.text = long[1].replace(/^ {2,4}/gm, "").trim();
        return r;
      });
    }
  }
  if (rest.length) a2.rest = rest.join("\n\n");
  return { a: clean(a2), pick: cleanPick(pick2), at, known };
}
var shown = (a2, asks) => Object.fromEntries(Object.entries(a2).filter(([k, v]) => v && v.length !== 0 && (["name", "full", "days", "own", "city", "zone", "ask", "links", "alt", "words", "lang", "updated"].includes(k) || asks.includes(k))));
var inPage = (page) => [...page.matchAll(/src="(data:image[^"]+)"/g)].map(([, src]) => src);
function oneFile(a2, pick2, { scripts, fonts: fonts2 }) {
  const made = make(a2, pick2, { fontAt: (f) => fonts2[f] }), page = pageOf(made, { scripts }), all = inPage(page);
  const note = JSON.stringify({ a: shown(a2, made.template.asks), pick: pick2 }, (k, v) => k === "photo" && typeof v === "string" && v.startsWith("data:") ? all.includes(v) ? `picture ${all.indexOf(v)}` : void 0 : v).replaceAll("<", "\\u003c");
  return page.replace("</body>", () => `<!-- What you answered, so mubbie.dev/make can open this file again. You can delete it -->
<script type="application/json" id="answers">${note}</script>
</body>`);
}
var bytes = (uri) => Uint8Array.from(atob(uri.split(",")[1]), (c) => c.charCodeAt(0));
var typeOf = (uri) => uri.match(/^data:image\/(png|webp)/)?.[1] ?? "jpg";
function filesOf(a2, pick2, { scripts, fonts: fonts2, skill = {} }) {
  const photoAt = {}, files = {}, byUri = /* @__PURE__ */ new Map(), made = make(a2, pick2, { fontAt: (f) => `fonts/${f}` });
  let page = pageOf(made, { css: "style.css", js: "script.js", iconHref: "icon.svg" });
  const save = (key, uri, name) => {
    if (!uri) return;
    if (!byUri.has(uri)) {
      const path = `${page.includes(uri) ? "site/" : ""}photos/${name}.${typeOf(uri)}`;
      byUri.set(uri, path);
      files[path] = bytes(uri);
    }
    photoAt[key] = byUri.get(uri);
  };
  save("photo", a2.photo, "me");
  for (const k of ["made", "work", "photos"]) (a2[k] ?? []).forEach((r, i) => save(`${k}.${i}`, r.photo, `${k}-${i + 1}`));
  for (const [uri, path] of byUri) page = page.replaceAll(uri, path.replace("site/", ""));
  files["site/index.html"] = page;
  files["site/style.css"] = made.css;
  files["site/script.js"] = `${made.live.map((n2) => scripts[n2].replace("export function", "function").trim()).join("\n\n")}

${made.live.map((n2) => `${n2}(document);`).join("\n")}
`;
  files["site/icon.svg"] = icon(made);
  const letters2 = facesOf(made.style).flatMap((f) => f.files.map(([file]) => file));
  for (const f of letters2) files[`site/fonts/${f}`] = bytes(fonts2[f]);
  if (letters2.length) files["site/fonts/OFL.txt"] = fonts2["OFL.txt"];
  files["me.md"] = toMe(a2, pick2, { photoAt });
  for (const [path, what] of Object.entries(skill)) {
    const text = typeof what === "string" && what.startsWith("data:") ? bytes(what) : what;
    files[`.claude/skills/personal-site/${path}`] = text;
    files[`.agents/skills/personal-site/${path}`] = text;
  }
  files["READ ME FIRST.md"] = `# Your website

- **site** is your website. Open site/index.html to see it. The site folder is the only part that goes online.
- **me.md** is everything you answered. It’s private. Open it at https://mubbie.dev/make to carry on where you left off.
- The hidden folders hold a skill for AI agents, with every design in it. Open this folder in Claude Code, Codex or Cursor and say “Help me with my website”.

To put it online for free, drag the site folder onto https://cloudflare.com/drop. It’s live right away, and a free account within the hour keeps it there. There’s more at https://mubbie.dev/steal.
`;
  return files;
}
function withPhotos({ a: a2, pick: pick2, at }, read) {
  for (const [key, path] of Object.entries(at)) {
    const [, kind] = path?.match(/\.(jpe?g|png|webp)$/i) ?? [], b = kind && read(path), plain2 = b && strip(b), [id, i] = key.split(".");
    if (plain2) (i === void 0 ? a2 : a2[id][i]).photo = `data:image/${{ png: "png", webp: "webp" }[kind.toLowerCase()] ?? "jpeg"};base64,${btoa(Array.from(plain2, (c) => String.fromCharCode(c)).join(""))}`;
  }
  return { a: a2, pick: pick2 };
}

// live:scripts
var scripts_default = { card: `// Turn the duplex calling card over on press, and stamp a check when copying the email address.
export function card(doc) {
  const win = doc.defaultView;

  function sync(el) {
    const turned = el.classList.contains('turned');
    const front = el.querySelector('.front'), back = el.querySelector('.back');
    if (front) front.inert = turned;
    if (back) back.inert = !turned;
    el.querySelectorAll('[data-flip]').forEach((btn) => btn.setAttribute('aria-pressed', String(turned)));
  }

  function setup() {
    doc.querySelectorAll('[data-address], [data-flip]').forEach((btn) => { btn.hidden = false; });
    doc.querySelectorAll('.card').forEach((el) => {
      if (el.dataset.ready) return;
      el.dataset.ready = '1';
      sync(el);
    });
  }
  setup();
  doc.addEventListener('redraw', setup);

  doc.addEventListener('click', async (event) => {
    const copyBtn = event.target.closest('[data-address]');
    if (copyBtn) {
      if (copyBtn.hasAttribute('aria-disabled')) return;
      const label = copyBtn.querySelector('span'), original = label.textContent;
      copyBtn.setAttribute('aria-disabled', 'true');
      try {
        await win.navigator.clipboard.writeText(copyBtn.dataset.address);
        copyBtn.classList.add('copied');
        label.textContent = copyBtn.dataset.done;
      } catch {
        if (!copyBtn.isConnected) return;
        const link = doc.querySelector('a[href^="mailto:"]');
        if (link) {
          const range = doc.createRange();
          range.selectNodeContents(link);
          win.getSelection().removeAllRanges();
          win.getSelection().addRange(range);
        }
      }
      win.setTimeout(() => {
        copyBtn.removeAttribute('aria-disabled');
        label.textContent = original;
        copyBtn.classList.remove('copied');
      }, 1600);
      return;
    }

    const flipBtn = event.target.closest('[data-flip]');
    const face = event.target.closest('.card[data-ready] .face');
    if (!flipBtn && (!face || event.target.closest('a, button'))) return;
    const el = (flipBtn || face).closest('.card');
    if (!el) return;
    el.classList.toggle('turned');
    sync(el);
    if (flipBtn) {
      const next = el.querySelector(el.classList.contains('turned') ? '.back [data-flip]' : '.front [data-flip]');
      next?.focus();
    }
  });
}
`, departures: "export function departures(doc) {\n  const win = doc.defaultView;\n  function flip(row) {\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    for (const tile of row.querySelectorAll('.tile')) {\n      const glyph = tile.querySelector('.glyph');\n      const face = glyph ? glyph.textContent : tile.textContent;\n      tile.dataset.face = face;\n      const leaf = doc.createElement('span');\n      leaf.className = 'leaf';\n      leaf.setAttribute('aria-hidden', 'true');\n      leaf.dataset.face = face;\n      tile.append(leaf);\n    }\n    row.classList.add('flip');\n    win.setTimeout(() => {\n      row.classList.remove('flip');\n      row.querySelectorAll('.tile').forEach((tile) => { delete tile.dataset.face; });\n      row.querySelectorAll('.leaf').forEach((leaf) => leaf.remove());\n    }, 560);\n  }\n  function arrange(event) {\n    const letters = new Intl.Segmenter(doc.documentElement.lang);\n    let count = 0;\n    for (const line of doc.querySelectorAll('.split')) {\n      const text = line.textContent;\n      if (text.length > 80 || line.querySelector('.tile') || count > 1400) continue;\n      const cased = !line.closest('.find'); // an address keeps its own capitals\n      const parts = text.split(' ').map((word) => {\n        const group = doc.createElement('span');\n        group.className = 'word';\n        group.setAttribute('aria-hidden', 'true');\n        const split = /^[\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}\\p{M}\\p{N}\\p{P}]+$/u.test(word);\n        if (split) group.dir = 'ltr';\n        else group.classList.add('whole');\n        const faces = split ? [...letters.segment(word)].map((s) => s.segment) : [word];\n        for (const face of faces) {\n          const tile = doc.createElement('span');\n          tile.className = 'tile';\n          const glyph = doc.createElement('span');\n          glyph.className = 'glyph';\n          glyph.textContent = cased && split ? face.toLocaleUpperCase(doc.documentElement.lang) : face;\n          tile.append(glyph);\n          tile.style.setProperty('--wait', (count++ % 14) * 18 + 'ms');\n          group.append(tile);\n        }\n        return group;\n      });\n      // Keep the real text readable in one breath for screen readers, never spelled out letter by letter.\n      const nodes = parts.flatMap((word, i) => (i ? [' ', word] : [word]));\n      const hidden = doc.createElement('span');\n      hidden.className = 'sr-only';\n      hidden.textContent = text;\n      line.replaceChildren(hidden, ...nodes);\n      if (!event && count < 300) flip(line);\n    }\n  }\n  arrange();\n  doc.addEventListener('redraw', arrange);\n  doc.addEventListener('toggle', (e) => {\n    if (e.target.matches('details[open]:not([data-print])')) flip(e.target.querySelector('summary'));\n  }, true);\n  win.addEventListener('beforeprint', () => {\n    for (const row of doc.querySelectorAll('details:not([open])')) { row.dataset.print = ''; row.open = true; }\n  });\n  win.addEventListener('afterprint', () => {\n    for (const row of doc.querySelectorAll('details[data-print]')) { row.open = false; delete row.dataset.print; }\n  });\n}\n", everyday: "// The small things every site can do. Each looks for its own part of the page and leaves the rest alone.\nexport function everyday(doc) {\n  const win = doc.defaultView, root = doc.documentElement;\n\n  // The time where you are. Set data-clock to a time zone such as Europe/Lisbon\n  const clock = () => doc.querySelectorAll('time[data-clock]').forEach((el) => {\n    const say = (timeZone) => new Date().toLocaleTimeString(root.lang || [], { hour: 'numeric', minute: '2-digit', timeZone });\n    try { el.textContent = say(el.dataset.clock || undefined); } catch { el.textContent = say(); }\n  });\n  clock();\n  win.setInterval(clock, 5000);\n  doc.addEventListener('redraw', clock);\n\n  // Light or dark. It follows the computer until someone picks\n  const saved = () => { try { return win.localStorage.getItem('theme'); } catch { return null; } };\n  if (doc.querySelector('[data-light]') && saved()) root.dataset.theme = saved();\n\n  doc.addEventListener('click', async (e) => {\n    // Your hello. Each press says it another way\n    const hello = e.target.closest('[data-ways]');\n    if (hello) { const ways = JSON.parse(hello.dataset.ways); hello.textContent = ways[(ways.indexOf(hello.textContent) + 1) % ways.length]; }\n\n    if (e.target.closest('[data-light]')) {\n      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;\n      root.dataset.theme = dark ? 'light' : 'dark';\n      try { win.localStorage.setItem('theme', root.dataset.theme); } catch { /* it lasts until the page closes */ }\n      doc.dispatchEvent(new win.Event('redraw'));\n    }\n\n    // Copy an email address, and say so on the button for a moment\n    const copy = e.target.closest('[data-copy]');\n    if (copy && !copy.dataset.was) {\n      copy.dataset.was = copy.textContent;\n      try { await win.navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = copy.dataset.done; } catch { copy.textContent = copy.dataset.copy; }\n      win.setTimeout(() => { copy.textContent = copy.dataset.was; delete copy.dataset.was; }, 1600);\n    }\n  });\n}\n", field: "export function field(doc) {\n  doc.addEventListener('click',event=>{\n    const button = event.target.closest('.field button');\n    if (!button) return;\n    button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));\n  });\n}\n", index: "// The list can be cut down to one kind of thing, and sorted by year or by kind. Both ways of choosing a kind\n// (the buttons on a wide page, the menu on a narrow one) follow the same choice.\nexport function index(doc) {\n  const win = doc.defaultView;\n  function enable() {\n    const tools = doc.querySelector('.tools');\n    if (tools) tools.hidden = false;\n  }\n  function arrange() {\n    const kind = doc.querySelector('select').value;\n    const list = doc.querySelector('ol'), rows = [...list.children];\n    const sort = doc.querySelector('[data-sort][aria-pressed=true]').dataset.sort;\n    doc.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === kind));\n    const order = ['work', 'made', 'writing', 'jobs'];\n    rows.sort((a, b) => {\n      const group = order.indexOf(a.dataset.kind) - order.indexOf(b.dataset.kind);\n      return (sort === 'kind' && group) || a.dataset.order - b.dataset.order;\n    });\n    // A year is printed once, so each row has to know whether the row above it already said it\n    let above;\n    for (const row of rows) {\n      row.hidden = kind !== 'all' && kind !== row.dataset.kind;\n      if (!row.hidden) {\n        row.classList.toggle('same', above?.dataset.year === row.dataset.year && (sort === 'year' || above.dataset.kind === row.dataset.kind));\n        above = row;\n      }\n      list.append(row);\n    }\n  }\n  // Where the browser can, the rows slide to their new places\n  const slide = () => (doc.startViewTransition && !win.matchMedia('(prefers-reduced-motion: reduce)').matches ? doc.startViewTransition(arrange) : arrange());\n\n  enable();\n  doc.addEventListener('redraw', enable);\n  doc.addEventListener('change', (e) => { if (e.target.matches('.tools select')) slide(); });\n  doc.addEventListener('click', (e) => {\n    const button = e.target.closest('.tools button');\n    if (!button) return;\n    if (button.dataset.filter) doc.querySelector('select').value = button.dataset.filter;\n    else doc.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b === button));\n    slide();\n  });\n}\n", interview: "// The line lifted out of the interview. Each press swaps in another of their answers,\n// and the one it replaces goes back into the list.\nexport function interview(doc) {\n  const win = doc.defaultView;\n\n  doc.addEventListener('click', (e) => {\n    const pull = e.target.closest('[data-pulls]');\n    if (!pull || pull.classList.contains('leaving')) return;\n    // data-at counts which answer is showing, so two answers that read the same can't trap it\n    const all = JSON.parse(pull.dataset.pulls), was = Number(pull.dataset.at ?? 0), at = (was + 1) % all.length;\n    const swap = () => {\n      // The answer coming up leaves its row in the list below, and the one going back takes that row\n      const row = doc.querySelector(`[data-holds=\"${at}\"]`);\n      if (row) {\n        row.dataset.holds = was;\n        row.querySelector('bdi').textContent = all[was][1];\n        row.querySelector('dd').textContent = all[was][0];\n      }\n      pull.dataset.at = at;\n      pull.querySelector('.said').textContent = all[at][0];\n      pull.querySelector('.about').textContent = all[at][1];\n      pull.classList.remove('leaving');\n    };\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();\n    // Out, then in: the old line fades and drops a little, and the new one rises into its place\n    pull.classList.add('leaving');\n    win.setTimeout(swap, 200);\n  });\n}\n", letter: "export function letter(doc) {\n  const view = doc.defaultView;\n  doc.addEventListener('click', event => {\n    const button = event.target.closest('.letter h1 button');\n    if (!button || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n\n    const paths = [...button.querySelectorAll('path')];\n    button.getAnimations({subtree:true}).forEach(a => a.cancel());\n\n    if (paths.length) {\n      const lengths = paths.map(p=>p.getTotalLength());\n      const speed = 1450 / Math.max(1,lengths.reduce((a,b)=>a+b,0));\n      let delay = 0;\n\n      paths.forEach((path,i)=>{\n        const length = lengths[i];\n        const duration = speed*length;\n        path.animate(\n          {\n            strokeDasharray:[length,length],\n            strokeDashoffset:[length,0]\n          },\n          {duration,delay,fill:'backwards'}\n        );\n        delay += duration;\n      });\n    } else {\n      const target = button.querySelector('span');\n      const edge = view.getComputedStyle(target).direction === 'rtl'\n        ? '0 0 0 100%'\n        : '0 100% 0 0';\n\n      target.animate(\n        {clipPath:[`inset(${edge})`,'inset(-20%)']},\n        {duration:1100,easing:'ease-in-out'}\n      );\n    }\n  });\n}\n", loom: "export function loom(doc) {\n  doc.addEventListener('click',event => {\n    const button = event.target.closest('.loom button');\n    if (!button) return;\n\n    const drafts = [...button.querySelectorAll('.weft')];\n    const old = drafts.findIndex(g=>g.getAttribute('opacity')==='1');\n    const next = (old+1)%drafts.length;\n\n    drafts.forEach((g,i)=>{\n      g.getAnimations().forEach(a=>a.cancel());\n      g.setAttribute('opacity',i===next?'1':'0');\n    });\n\n    if (doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n\n    drafts[old].animate({\n      opacity:[1,1],\n      clipPath:['inset(0)','inset(0 0 100% 0)']\n    },740);\n\n    drafts[next].animate({\n      clipPath:['inset(100% 0 0 0)','inset(0)']\n    },740);\n  });\n}\n", notebook: "// The ribbon keeps your place. It lies down the page as far as the piece of writing you open, and it's\n// still there when you come back another day.\nexport function notebook(doc) {\n  const win = doc.defaultView;\n  const kept = () => { try { return win.localStorage.getItem('place'); } catch { return null; } };\n  const keep = (id) => { try { win.localStorage.setItem('place', id); } catch { /* it lasts until the page closes */ } };\n  let at = kept();\n\n  // Lay the ribbon down to the piece it's keeping, or the first one\n  const lay = () => {\n    const main = doc.querySelector('main'), piece = (at && doc.getElementById(at)) || doc.querySelector('article');\n    if (main && piece) main.style.setProperty('--place', `${piece.offsetTop}px`);\n  };\n  // Pieces opening and closing move everything under them, and the ribbon has to follow\n  const follow = new win.ResizeObserver(lay);\n  const arrive = () => {\n    const piece = at && doc.getElementById(at)?.querySelector('details');\n    if (piece) piece.open = true;\n    follow.disconnect();\n    if (doc.querySelector('main')) follow.observe(doc.querySelector('main'));\n    lay();\n  };\n  arrive();\n  doc.addEventListener('redraw', arrive);\n\n  doc.addEventListener('click', (e) => {\n    const piece = e.target.closest('summary')?.closest('article');\n    if (!piece || piece.querySelector('details').open) return;\n    at = piece.id;\n    keep(at);\n    lay();\n  });\n\n  // Paper can't be pressed, so every piece is opened for the printer and closed again after\n  win.addEventListener('beforeprint', () => doc.querySelectorAll('details:not([open])').forEach((d) => { d.open = true; d.dataset.shut = ''; }));\n  win.addEventListener('afterprint', () => doc.querySelectorAll('details[data-shut]').forEach((d) => { d.open = false; delete d.dataset.shut; }));\n}\n", now: "// On arrival, the things being said no to are crossed out one after another, the way a pen would do it.\nexport function now(doc) {\n  const win = doc.defaultView;\n  let waiting = [];\n\n  const cross = () => {\n    waiting.forEach((timer) => win.clearTimeout(timer));\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    const lines = [...doc.querySelectorAll('.no li')];\n    // Each line starts out clean, then loses that a little after the one before it\n    lines.forEach((line) => line.classList.add('undrawn'));\n    waiting = lines.map((line, i) => win.setTimeout(() => line.classList.remove('undrawn'), 500 + i * 380));\n  };\n  cross();\n  doc.addEventListener('redraw', cross);\n}\n", poster: "export function poster(doc) {\n  doc.addEventListener('click', event => {\n    const button = event.target.closest('.poster button');\n    if (!button || doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n\n    const mark = button.querySelector('svg');\n    mark.getAnimations().forEach(a => a.cancel());\n    mark.animate(\n      {transform:['rotate(0)','rotate(1turn)']},\n      {duration:1150,easing:'cubic-bezier(.22,.78,.2,1)'}\n    );\n  });\n}\n", resume: "// The Print button. One press lifts the page into a crisp sheet and prints; rapid presses never queue duplicates.\nexport function resume(doc) {\n  const win = doc.defaultView;\n  let busy = false;\n\n  const show = () => doc.querySelectorAll('[data-print]').forEach((button) => { button.hidden = false; });\n  show();\n  doc.addEventListener('redraw', show);\n\n  const back = () => {\n    busy = false;\n    doc.querySelector('main.sheet')?.classList.remove('sheet');\n  };\n  win.addEventListener('afterprint', back);\n\n  doc.addEventListener('click', (e) => {\n    if (!e.target.closest('[data-print]')) return back();\n    if (busy) return;\n    busy = true;\n    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;\n    doc.querySelector('main')?.classList.add('sheet');\n    win.setTimeout(() => { win.print(); win.setTimeout(back, 400); }, still ? 0 : 520);\n  });\n}\n", scrapbook: "// Prints turn over on their own, because each is a <details> and the style sheet animates it opening.\n// A <details> shuts in an instant though, so turning a print back to its photo is done here.\nexport function scrapbook(doc) {\n  const win = doc.defaultView;\n\n  doc.addEventListener('click', (e) => {\n    const print = e.target.closest('figure summary')?.closest('figure'), back = print?.querySelector('details');\n    if (!back?.open || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    e.preventDefault();\n    if (print.classList.contains('turning')) return;\n    print.classList.add('turning');\n    back.addEventListener('animationend', () => { back.open = false; print.classList.remove('turning'); }, { once: true });\n  });\n}\n", shelf: "export function shelf(doc) {\n  function set(book, open) {\n    book.classList.toggle('out',open);\n    book.querySelector('button').setAttribute('aria-expanded',String(open));\n  }\n\n  function setup() {\n    const main = doc.querySelector('.shelf');\n    if (!main) return;\n    main.querySelectorAll('.book button').forEach(button => {\n      set(button.closest('.book'),false);\n    });\n    main.classList.add('ready');\n  }\n\n  doc.addEventListener('redraw',setup);\n  setup();\n\n  doc.addEventListener('click',event => {\n    const button = event.target.closest('.shelf .book button');\n    if (!button) return;\n\n    const book = button.closest('.book');\n    const open = !book.classList.contains('out');\n    doc.querySelectorAll('.shelf .out').forEach(other => set(other,false));\n    set(book,open);\n\n    if (open) book.querySelector('.note').scrollIntoView({block:'nearest'});\n  });\n}\n", sleeve: "export function sleeve(doc) {\n  doc.addEventListener('click',event=>{\n    const button = event.target.closest('.sleeve button');\n    if (button) button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));\n  });\n}\n", terminal: "// Buttons and typed commands use the same prompt. Nothing leaves the page.\nexport function terminal(doc) {\n  const win = doc.defaultView;\n  let history = [], at = 0, draft = '';\n  function scanIn() {\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    const cells = doc.querySelectorAll('.banner [data-col], .matrix [data-col]');\n    for (const cell of cells) {\n      const col = Number(cell.dataset.col || 0);\n      cell.animate({ opacity: [0, 1] }, { duration: 110, delay: Math.min(col * 9, 360), fill: 'backwards', easing: 'steps(2, end)' });\n    }\n  }\n  function enable(event) {\n    const prompt = doc.querySelector('.console');\n    if (!prompt || !prompt.hidden) return;\n    prompt.hidden = false;\n    const hello = doc.querySelector('[data-hellos]');\n    if (hello) hello.hidden = true;\n    doc.querySelectorAll('[data-command]').forEach((section) => { section.hidden = true; });\n    history = [];\n    at = 0;\n    if (!event) scanIn();\n  }\n  function run(value) {\n    const typed = value.trim();\n    if (!typed) return;\n    const main = doc.querySelector('main'), input = doc.querySelector('#cmd');\n    const echo = doc.querySelector('.echo'), answer = doc.querySelector('.answer');\n    const commands = [...doc.querySelectorAll('[data-run]')];\n    const key = typed.toLowerCase();\n    const cmd = new Map([['ls', 'help'], ['?', 'help'], ['about', 'whoami'], ['cls', 'clear'], ['deck', 'notes']]).get(key) || key;\n    history.push(typed);\n    at = history.length;\n    input.value = draft = '';\n    echo.hidden = cmd === 'clear';\n    echo.textContent = '~ $ ' + typed;\n    answer.textContent = '';\n    const sections = [...doc.querySelectorAll('[data-command]')];\n    const selected = sections.find((section) => section.dataset.command === cmd);\n    sections.forEach((section) => { section.hidden = section !== selected; });\n    commands.forEach((button) => button.setAttribute('aria-pressed', button.dataset.run === cmd));\n    let result = selected;\n    const addresses = doc.querySelector('.addresses'), hello = doc.querySelector('[data-hellos]');\n    addresses.replaceChildren();\n    if (cmd === 'links' && doc.querySelector('.find')) {\n      for (const link of doc.querySelectorAll('.find a')) {\n        const address = link.cloneNode();\n        address.textContent = link.getAttribute('href');\n        addresses.append(address);\n      }\n      result = addresses;\n    } else if (cmd === 'hello' && hello) {\n      const ways = JSON.parse(hello.dataset.hellos);\n      const index = Number(hello.dataset.index || 0);\n      answer.textContent = ways[index];\n      hello.dataset.index = (index + 1) % ways.length;\n    } else if (cmd === 'whoami') answer.textContent = doc.querySelector('h1').textContent.trim();\n    else if (cmd === 'time' && doc.querySelector('.clock')) answer.textContent = doc.querySelector('.clock').textContent;\n    else if (cmd === 'theme') {\n      const root = doc.documentElement;\n      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;\n      root.dataset.theme = dark ? 'light' : 'dark';\n      answer.textContent = root.dataset.theme;\n    } else if (!selected && cmd !== 'clear') {\n      if (main.dataset.secret.toLowerCase() === key && main.dataset.says) answer.textContent = main.dataset.says;\n      else {\n        const words = ['whoami', ...commands.map((b) => b.dataset.run), doc.querySelector('.clock') && 'time', 'theme', 'clear'];\n        answer.textContent = (cmd === 'help' ? '' : '? ') + words.filter(Boolean).join('  ');\n      }\n    }\n    answer.hidden = !answer.textContent;\n    result ||= answer;\n    if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) {\n      result.getAnimations().forEach((a) => a.cancel());\n      result.animate({ opacity: [.15, 1], translate: ['0 .4rem', '0 0'] }, { duration: 170, easing: 'ease-out' });\n    }\n  }\n  enable();\n  doc.addEventListener('redraw', enable);\n  doc.addEventListener('submit', (e) => {\n    e.preventDefault();\n    run(doc.querySelector('#cmd').value);\n  });\n  doc.addEventListener('click', (e) => {\n    const button = e.target.closest('[data-run]');\n    if (button) run(button.dataset.run);\n  });\n  doc.addEventListener('keydown', (e) => {\n    if (!e.target.matches('#cmd') || e.isComposing) return;\n    if (e.key === 'Escape') e.target.value = '';\n    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;\n    e.preventDefault();\n    if (at === history.length) draft = e.target.value;\n    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));\n    e.target.value = history[at] ?? draft;\n  });\n}\n", trail: "export function trail(doc) {\n  doc.addEventListener('click',event=>{\n    const button = event.target.closest('.trail button');\n    if (!button) return;\n    const figure = button.closest('figure');\n    const stops = [...figure.querySelectorAll('button')];\n    const selected = stops.indexOf(button);\n    stops.forEach(stop=>stop.setAttribute('aria-pressed',String(stop===button)));\n    const legs = figure.querySelectorAll('.leg');\n    const end = stops.length===1 ? legs.length : Math.round(selected*legs.length/(stops.length-1));\n    const still = doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches;\n    legs.forEach((leg,i)=>{\n      leg.getAnimations().forEach(a=>a.cancel());\n      leg.setAttribute('visibility',i<end?'visible':'hidden');\n      if (i<end && !still) {\n        const duration = 940/end;\n        leg.animate({strokeDashoffset:[1,0]},{duration,delay:i*duration,fill:'backwards'});\n      }\n    });\n    figure.querySelectorAll('.pin').forEach((pin,i)=>{\n      pin.lastElementChild.setAttribute('r',i===selected?'16':'7');\n    });\n    figure.querySelector('svg').scrollIntoView({block:'nearest'});\n  });\n}\n", view: "// The view out your window, drawn one square at a time. The sky follows the clock where you are.\nexport function view(doc) {\n  const win = doc.defaultView, still = win.matchMedia('(prefers-reduced-motion: reduce)');\n\n  // Hours since midnight there, 13.5 for half past one\n  const hourThere = (zone) => {\n    const at = (timeZone) => new win.Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).split(':');\n    let [h, m] = at();\n    try { [h, m] = at(zone || undefined); } catch { /* not a real time zone, so the computer's own will do */ }\n    return h % 24 + m / 60;\n  };\n\n  // The sky at each hour, from the top down to the horizon. The hours between are a mix\n  const SKY = [\n    [0, '#0b1030', '#161f4a', '#2b3768'], [5, '#10163c', '#2b3064', '#5b4f82'], [6.5, '#48589a', '#d58fa0', '#ffd6a3'], [8.5, '#58a6e4', '#93cdf4', '#e3f3fb'],\n    [16.5, '#4d9ade', '#92c8ee', '#f3ecd6'], [18.8, '#4a3f86', '#dd6f7c', '#ffb768'], [20.5, '#141a42', '#2d3166', '#59497c'], [24, '#0b1030', '#161f4a', '#2b3768'],\n  ];\n  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));\n  const mix = (a, b, t) => {\n    const end = rgb(b);\n    return '#' + rgb(a).map((v, i) => Math.round(v + (end[i] - v) * t).toString(16).padStart(2, '0')).join('');\n  };\n  const clamp = (v) => Math.max(0, Math.min(1, v));\n  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));\n  // The same \"random\" number for the same n, so trees and windows stay where they are\n  const rand = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };\n  // A rolling line, for hills and ridges\n  const roll = (x, size, seed) => {\n    const i = Math.floor(x / size), t = smooth(x / size - i);\n    return rand(i + seed) * (1 - t) + rand(i + 1 + seed) * t;\n  };\n  // How much of the page counts as bright, 0 to 1, to pick letters that can be read on it\n  const bright = (c) => rgb(c).map((v) => (v / 255) ** 2.2).reduce((n, v, i) => n + v * [.21, .72, .07][i], 0);\n  // The land is always this many squares tall. The sky takes the rest of the window\n  const H = 96;\n\n  // Two sheets, the sky behind the name and the land in front of it\n  function paint(outside, hour, t) {\n    const [back, front] = outside.querySelectorAll('canvas'), { width, height } = outside.getBoundingClientRect();\n    const scale = width < 600 ? 2 : width < 1000 ? 3 : 4, W = Math.ceil(width / scale), up = Math.max(0, Math.ceil(height / scale) - H);\n    for (const [sheet, tall] of [[back, H + up], [front, H]]) {\n      if (sheet.width !== W || sheet.height !== tall) { sheet.width = W; sheet.height = tall; }\n      sheet.style.blockSize = `${tall * scale}px`;\n      sheet.getContext('2d').clearRect(0, 0, W, tall);\n    }\n    let g = back.getContext('2d');\n    const mid = W >> 1;\n    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };\n    g.setTransform(1, 0, 0, 1, 0, up);\n\n    const next = SKY.findIndex(([at]) => at > hour), a = SKY[next - 1], b = SKY[next], k = (hour - a[0]) / (b[0] - a[0]);\n    const [top, middle, low] = [1, 2, 3].map((i) => mix(a[i], b[i], k));\n    const night = hour < 12 ? 1 - smooth((hour - 5) / 2.5) : smooth((hour - 17.8) / 2.6);\n    // Things on the ground go dark at night, and pale with distance\n    const colors = new Map();\n    function lit(c, far = 0) {\n      const key = c + far;\n      if (!colors.has(key)) colors.set(key, mix(mix(c, low, far), '#0c1230', night * .67));\n      return colors.get(key);\n    }\n    const LAMP = '#ffd98a', horizon = 66;\n\n    const letters = (behind) => (bright(behind) > .184 ? '#05070f' : '#ffffff');\n    outside.style.setProperty('--on-top', letters(top));\n    outside.style.setProperty('--on-sky', letters(middle));\n\n    // Sky in soft bands\n    const bands = Array.from({ length: 23 }, (_, n) => n < 12 ? mix(top, middle, n / 12) : mix(middle, low, (n - 12) / 10));\n    for (let y = -up; y < H; y++) {\n      const v = Math.min(1, (y + up) / (horizon + up)), band = Math.floor(v * 22), at = v * 22 - band;\n      box(0, y, W, 1, bands[band]);\n      if (at > 0.5) for (let x = y % 2; x < W; x += 2) box(x, y, 1, 1, bands[band + 1]);\n    }\n    for (let i = 0; i < W * (H + up) / 380; i++) {\n      const glow = night * (0.35 + 0.65 * rand(i * 3)) * (Math.sin(t / 900 + i * 7) > -0.92 ? 1 : 0.3);\n      if (glow > 0.3) {\n        const x = rand(i) * W, y = 3 - up + rand(i + 500) * (up + 49);\n        if (glow > .89) {\n          box(x - 1, y, 3, 1, '#818bc1');\n          box(x, y - 1, 1, 3, '#818bc1');\n        }\n        box(x, y, 1, 1, mix(middle, '#ffffff', glow * .9));\n      }\n    }\n    // The sun crosses by day and the moon by night\n    const day = (hour - 6) / 13.4, dark = ((hour + 24 - 19.4) % 24) / 10.6;\n    const orb = (p, r, c, halo) => {\n      const x = mid + (p - .5) * Math.min(W, 340) * .86, y = horizon + 4 - Math.sin(p * Math.PI) * (48 + up * .72);\n      for (const [grow, amount] of [[8, 0.12], [3, 0.28], [0, 1]]) {\n        for (let j = -r - grow; j <= r + grow; j++) {\n          const half = Math.floor(Math.sqrt((r + grow + 0.4) ** 2 - j * j));\n          g.globalAlpha = amount * (grow ? halo : 1); box(x - half, y + j, half * 2 + 1, 1, c);\n        }\n      }\n      g.globalAlpha = 1;\n      return x;\n    };\n    let light = null;\n    if (day > 0 && day < 1) light = orb(day, 9, mix('#ffcf7a', '#fff7d6', smooth(Math.sin(day * Math.PI) * 1.4)), 0.8);\n    else if (dark > 0 && dark < 1) light = orb(dark, 7, '#f3efdd', 0.35);\n    // A few low banks of cloud. Leave a patch of clear sky around the sun.\n    for (let i = 0; i < Math.ceil(W / 80) + 1; i++) {\n      const wide = 18 + Math.round(rand(i + 40) * 22), x = ((i * 80 + rand(i) * 55 + t / 320) % (W + 80)) - 60, y = 30 - rand(i + 9) * (8 + up * .8);\n      const opacity = light === null ? 1 : smooth((Math.abs(x + wide / 2 - light) - wide / 2) / 11);\n      g.globalAlpha = opacity;\n      const c = mix(middle, mix('#ffffff', '#5a6496', night), .72 - night * .5);\n      box(x, y, wide, 2, c);\n      box(x + 4, y - 2, wide * 0.5 | 0, 2, c);\n      box(x + wide * 0.3, y - 3, wide * 0.3 | 0, 1, c);\n      box(x - 5, y + 2, wide + 3, 1, mix(c, middle, 0.45));\n    }\n\n    g.globalAlpha = 1;\n    if (night < .6) {\n      for (let i = 0; i < 3; i++) {\n        const x = mid - Math.min(85, W * .32) + i * 8 + t / 550, y = 33 - (up * .45 | 0) - (i === 1 ? 4 : 0);\n        const wing = lit('#384974', .25);\n        box(x, y, 1, 1, wing);\n        box(x - 2, y - 1, 2, 1, wing);\n        box(x + 1, y - 1, 2, 1, wing);\n      }\n    }\n\n    // From here on it's the land, on the sheet in front of the name\n    g = front.getContext('2d');\n\n    // Things that grow in more than one view.\n    const fir = (x, y, h, c) => {\n      for (let j = 0; j < h; j++) {\n        const half = Math.floor((j % 4) * 0.5 + j * 0.24);\n        box(x - half, y - h + j, half * 2 + 1, 1, c);\n      }\n      box(x, y, 1, 2, lit('#4a3327'));\n    };\n    const tree = (x, y, r, c) => {\n      for (let j = -r; j <= r; j++) {\n        const half = Math.round(Math.sqrt(r * r - j * j) + rand(x + j) * 1.4);\n        box(x - half, y - r + j, half * 2, 1, j < -r * 0.2 ? mix(c, low, 0.22) : c);\n      }\n      box(x, y, 1, 4, lit('#5a3d2b'));\n    };\n    const ground = (height, colour) => {\n      for (let x = 0; x < W; x++) {\n        const y = Math.round(height(x));\n        box(x, y, 1, H - y, colour);\n      }\n    };\n    const house = (x, y, wall, roof, i) => {\n      box(x, y - 5, 8, 5, lit(wall));\n      for (let j = 0; j < 4; j++) box(x - 1 + j, y - 6 - j, 10 - j * 2, 1, lit(roof));\n      box(x + 2, y - 4, 2, 2, night > 0.25 && rand(i) > 0.2 ? LAMP : lit('#51606e'));\n      box(x + 5, y - 3, 2, 3, lit('#5b4333'));\n    };\n\n    const scenes = {\n      mountains() {\n        ground((x) => 62 - roll(x, 26, 3) * 14 - roll(x, 9, 7) * 4, lit('#6f86a3', 0.42));\n        const peak = (cx, tall, wide, far) => {\n          for (let x = cx - wide; x <= cx + wide; x++) {\n            const y = Math.round(70 - tall * (1 - Math.abs(x - cx) / wide) ** 1.15 - roll(x, 5, cx) * 3), snow = Math.round(tall * 0.36 - Math.abs(x - cx) * 0.34 + roll(x, 3, 60) * 7);\n            box(x, y, 1, H - y, lit(x < cx + roll(x, 4, 9) * 5 ? '#7489a4' : '#4f627f', far));\n            if (snow > 0) box(x, y, 1, snow, lit(x < cx + roll(x, 3, 2) * 4 ? '#ffffff' : '#c3d2e6', far * 0.4));\n          }\n        };\n        peak(mid - 74, 30, 54, .26);\n        peak(mid + 92, 26, 50, .3);\n        peak(mid + 24, 44, 73, .08);\n        ground((x) => 76 - roll(x, 30, 21) * 6, lit('#4d7a5c', 0.12));\n        for (let i = 0; i < W / 5; i++) fir(i * 5 + rand(i) * 4, 82 + rand(i + 3) * 3, 9 + (rand(i + 70) * 8 | 0), lit('#2f6150', 0.06));\n        // A tarn, with ripples catching the last light.\n        box(0, 84, W, 12, lit('#52849a'));\n        for (let i = 0; i < W / 2; i++) box(rand(i) * W, 84 + rand(i + 3) * 11, 4, 1, lit('#a8c6cd'));\n        ground((x) => 97 - Math.abs(x - mid) / 9 - roll(x, 40, 33) * 3, lit('#3c5f43'));\n        for (let i = 0; i < W / 9; i++) if (Math.abs(i * 9 - mid) > 34) fir(i * 9 + rand(i + 20) * 7, 93, 15 + (rand(i + 7) * 16 | 0), lit('#1f4238'));\n      },\n      city() {\n        const block = (x, w, h, c, far, i) => {\n          const y = 82 - h;\n          box(x, y, w, h + 14, lit(c, far));\n          box(x + w - 2, y, 2, h + 14, lit(mix(c, '#1b2340', 0.35), far));\n          if (rand(i + 5) > 0.6) box(x + (w >> 1), y - 5, 1, 5, lit('#4b5872', far));\n          const pane = night > .2 ? mix(lit(c, far), LAMP, .35 + .65 * night) : lit('#dcebf5', far);\n          for (let wy = y + 3; wy < 80; wy += 4) {\n            for (let wx = x + 2; wx < x + w - 3; wx += 3) {\n              if (rand(wx * 3.1 + wy * 7 + i) < .25 + night * .34) box(wx, wy, 1, 2, pane);\n            }\n          }\n        };\n        for (let i = 0, x = -4; x < W; i++) {\n          const w = 9 + (rand(i) * 9 | 0);\n          block(x, w, 14 + rand(i + 30) * 26 + 10 * Math.max(0, 1 - Math.abs(x - mid) / 80), '#8ea2bd', 0.46, i);\n          x += w + 1;\n        }\n        for (let i = 0, x = -9; x < W; i++) {\n          const w = 12 + (rand(i + 90) * 12 | 0), tall = 14 + rand(i + 130) * 22 + 22 * Math.max(0, 1 - Math.abs(x + 6 - mid) / 70);\n          block(x, w, tall, ['#5f7391', '#7d6f7f', '#4c617f', '#8a7468'][i % 4], 0.08, i + 400);\n          x += w + (rand(i + 8) * 9 | 0);\n        }\n        box(0, 84, W, 12, lit('#49525f')); box(0, 84, W, 1, lit('#8d95a0'));\n        for (let i = 0; i < W / 26 + 1; i++) {\n          tree(i * 26 + 7, 83, 4, lit('#3f7350'));\n          box(i * 26 + 18, 75, 1, 10, lit('#2a303c'));\n          box(i * 26 + 17, 74, 3, 1, night > 0.2 ? LAMP : lit('#c9ced6'));\n        }\n        for (let x = 0; x < W; x += 12) box(x, 90, 6, 1, lit('#c9c3a4'));\n        const bus = Math.round((W * .25 + hour * (W + 28) / 24) % (W + 28)) - 26;\n        box(bus, 78, 24, 10, lit('#ca4738'));\n        box(bus, 79, 24, 1, lit('#ffeac3'));\n        for (let x = 1; x < 24; x += 4) box(bus + x, 81, 3, 3, night > .35 ? LAMP : '#4e6574');\n        for (const x of [3, 18]) box(bus + x, 87, 3, 3, '#12192d');\n        box(bus + 23, 85, 1, 2, LAMP);\n      },\n      sea() {\n        ground((x) => 68 - (x > mid + 30 ? roll(x, 30, 5) * 12 * smooth((x - mid - 30) / 60) : 0) - (x < mid - 70 ? roll(x, 24, 8) * 8 * smooth((mid - 70 - x) / 50) : 0), lit('#6f8a97', 0.4));\n        for (let y = 67; y < H; y++) box(0, y, W, 1, mix(mix(low, '#2e6f97', 0.42 + (y - 67) / 60), '#0c1a3c', night * 0.62));\n        const foam = mix(low, night > .5 ? '#33538a' : '#ffffff', .28);\n        for (let i = 0; i < W * 1.1; i++) {\n          const y = 68 + rand(i + 800) ** 1.5 * 27;\n          box((rand(i) * (W + 20) + t / 1800 * (0.4 + y / 90)) % (W + 10) - 5, y, 2 + ((y - 66) / 7 | 0), 1, foam);\n        }\n        if (light !== null) for (let y = 67; y < H; y++) {\n          const w = 1 + rand(y * 3 + (t / 700 | 0)) * (2 + (y - 66) / 3);\n          if (rand(y * 5 + (t / 900 | 0)) > 0.25) box(light - w + (rand(y + (t / 800 | 0)) - 0.5) * 5, y, w * 2 | 0 || 1, 1, night > 0.5 ? '#cfd6ea' : '#fff0c4');\n        }\n        const boat = W * .26 + t / 600, bob = Math.sin(t / 1100) > 0 ? 1 : 0;\n        for (let j = 0; j < 13; j++) {\n          box(boat + 1, 63 + j + bob, 1 + (j * 0.55 | 0), 1, lit('#fbf6ea'));\n          if (j > 3) box(boat - (j * 0.34 | 0), 63 + j + bob, j * 0.34 | 0, 1, lit('#e2684a'));\n        }\n        box(boat - 6, 77 + bob, 15, 1, lit('#7b4a30')); box(boat - 5, 78 + bob, 12, 1, lit('#5b3423'));\n        // The lighthouse stands on the headland.\n        const lx = mid + Math.min(96, mid - 20);\n        for (let x = lx - 26; x < W; x++) {\n          const y = 82 - Math.round(8 * smooth((x - lx + 26) / 20) + roll(x, 6, 4) * 3);\n          box(x, y, 1, H - y, lit('#64594f'));\n          box(x, y, 1, 2, lit('#6d9360'));\n        }\n        for (let j = 0; j < 27; j++) box(lx - 2 - (j / 9 | 0) * 0.5, 45 + j, 5 + (j / 13 | 0), 1, lit((j / 6 | 0) % 2 ? '#d4503f' : '#f7f1e4'));\n        box(lx - 3, 44, 7, 1, lit('#2c3342'));\n        box(lx - 1, 40, 3, 4, night > 0.2 ? '#fff0b8' : lit('#b9cbd6'));\n        box(lx - 2, 39, 5, 1, lit('#c0402f'));\n        if (night > 0.2) {\n          const turn = Math.cos(t / 2600);\n          g.globalAlpha = 0.17 * night;\n          for (let i = 3; i < 90; i++) {\n            const w = 1 + i * 0.13;\n            box(lx + i * turn, 42 - w / 2, 1, w, '#fff0b8');\n          }\n          g.globalAlpha = 1;\n        }\n      },\n      fields() {\n        ground((x) => 65 - roll(x, 40, 2) * 6, lit('#7f9a86', 0.36));\n        for (let i = 0; i < W / 7; i++) if (rand(i + 60) > 0.35) tree(i * 7 + rand(i) * 5, 66, 2 + (rand(i + 4) * 3 | 0), lit('#5c8a63', 0.22));\n        ground((x) => 69 + roll(x, 60, 12) * 2, lit('#d6ae55'));\n        for (let i = -40; i < 40; i++) for (let y = 71; y < H; y++) box(mid + i * (3 + (y - 66) * 0.52), y, 1 + ((y - 66) / 10 | 0), 1, lit(i % 2 ? '#b98a3b' : '#ecca78'));\n        // The white fence, barn and silo.\n        const bx = Math.max(8, mid - 46);\n        for (let x = 0; x < W; x += 9) {\n          box(x, 73, 1, 5, lit('#6d503a'));\n          box(x, 74, 9, 1, lit('#e9dab1'));\n        }\n        box(bx, 58, 18, 13, lit('#ad3a2f'));\n        for (let j = 0; j < 7; j++) box(bx - 1 + j, 57 - j, 20 - j * 2, 1, lit(j > 3 ? '#54404a' : '#6b5058'));\n        box(bx + 6, 64, 6, 7, lit('#5c2420'));\n        box(bx + 7, 54, 4, 3, night > 0.25 ? LAMP : lit('#f5ead6'));\n        box(bx + 21, 51, 6, 20, lit('#d3dade'));\n        box(bx + 25, 51, 2, 20, lit('#98a5b0'));\n        box(bx + 22, 49, 4, 2, lit('#6d7c8c'));\n        house(mid + 52, 71, '#f3ead8', '#5b6b80', 3);\n        tree(mid + 66, 68, 6, lit('#4a7d4e'));\n        tree(mid + 44, 69, 4, lit('#568b55'));\n        for (let i = 0; i < W / 3; i++) {\n          const x = i * 3 + rand(i) * 2, h = 5 + rand(i + 50) * 7 | 0;\n          box(x, H - h, 1, h, lit('#5f8f4a'));\n          if (rand(i + 80) > 0.72) box(x - 1, H - h - 1, 3, 2, lit(['#f2c230', '#e2574c', '#f6f0e2'][i % 3]));\n        }\n      },\n      desert() {\n        ground((x) => 64 - roll(x, 34, 6) * 5, lit('#b98a8d', 0.42));\n        const mesa = (x, w, h, far) => {\n          for (let j = 0; j < h + 12; j++) {\n            const slope = j > h * 0.5 ? (j - h * 0.5) * 0.9 : 0, c = (j / 4 | 0) % 2 ? '#c06a45' : '#a95638';\n            box(x - slope, 72 - h + j, w + slope * 2 | 0, 1, lit(c, far));\n            box(x + w * 0.66 + slope * 0.5, 72 - h + j, w * 0.34 + slope * 0.5 | 0, 1, lit(mix(c, '#5c2c30', 0.36), far));\n          }\n        };\n        mesa(mid - 100, 38, 24, 0.24);\n        mesa(mid + 46, 26, 31, 0.16);\n        mesa(mid + 82, 11, 22, 0.16);\n        mesa(mid - 34, 13, 16, 0.3);\n        ground((x) => 75 - roll(x, 50, 14) * 5, lit('#dc9c63'));\n        ground((x) => 85 - roll(x, 44, 24) * 6, lit('#e8b277'));\n        const cactus = (x, y, h) => {\n          const c = lit('#3f7d57'), s = lit('#2c5f45');\n          box(x, y - h, 3, h, c);\n          box(x + 2, y - h, 1, h, s);\n          box(x - 4, y - h * 0.6, 4, 2, c);\n          box(x - 4, y - h * 0.85, 2, h * 0.27 | 0, c);\n          box(x + 3, y - h * 0.46, 4, 2, c);\n          box(x + 5, y - h * 0.75, 2, h * 0.3 | 0, s);\n        };\n        for (let i = 0; i < W; i++) {\n          const x = rand(i + 23) * W, y = 82 + rand(i) * 14;\n          box(x, y, 2, 1, lit(i % 3 ? '#d99962' : '#f4c585'));\n        }\n        cactus(mid - 62, 90, 24); cactus(mid + 22, 84, 13); cactus(mid + 112, 92, 28); cactus(mid - 128, 85, 15);\n        for (let i = 0; i < W / 11; i++) {\n          const x = rand(i + 31) * W, y = 84 + rand(i + 77) * 11;\n          box(x, y, 3, 1, lit('#7f8f56'));\n          box(x + 1, y - 1, 1, 1, lit('#a3ac6a'));\n        }\n      },\n      hills() {\n        ground((x) => 64 - roll(x, 44, 9) * 12, lit('#83a48f', 0.4));\n        ground((x) => 73 - roll(x, 52, 19) * 13, lit('#6d9f68', 0.18));\n        const near = (x) => 84 - roll(x, 60, 28) * 13;\n        for (let i = 0; i < W / 9; i++) if (rand(i + 14) > 0.4) tree(i * 9 + 3, 72 - roll(i * 9 + 3, 52, 19) * 13, 3 + (rand(i) * 2 | 0), lit('#4b8056', 0.12));\n        ground(near, lit('#5c9450'));\n        for (let i = 0; i < W / 34; i++) {\n          const x = i * 34 + 6 + (rand(i + 2) * 14 | 0), y = Math.round(Math.max(near(x), near(x + 8)));\n          house(x, y + 1, ['#f4ead7', '#e9c9a8', '#dfe5e6', '#f0d9c8'][i % 4], ['#b5523c', '#56697f', '#8a4a3a'][i % 3], i + 9);\n          if (i % 3 === 0) for (let j = 0; j < 6; j++) {\n            g.globalAlpha = 0.5 - j * 0.07;\n            box(x + 7 + Math.round(Math.sin(t / 1300 + j) + j * 0.7), y - 11 - j * 2, 2, 1, mix(low, '#ffffff', 0.5));\n          }\n          g.globalAlpha = 1;\n        }\n        ground((x) => 92 - roll(x, 30, 44) * 3, lit('#44773f'));\n        for (let i = 0; i < W; i += 3) box(i, 92 + rand(i) * 4, 1, 1, lit(i % 2 ? '#aab849' : '#91ae67'));\n        for (let i = 0; i < W / 22; i++) if (rand(i + 41) > 0.25) tree(i * 22 + 12, 90, 6 + (rand(i + 6) * 3 | 0), lit('#35663f'));\n      },\n    };\n    const scene = outside.dataset.view;\n    if (Object.hasOwn(scenes, scene)) scenes[scene]();\n    else scenes.hills();\n  }\n\n  // A quiet view costs one painting a minute. Only a press needs animation frames.\n  let frame = 0, back = 0;\n  function show(hours = 0) {\n    const outside = doc.querySelector('.outside');\n    if (!outside) return;\n    outside.classList.add('ready');\n    paint(outside, (hourThere(outside.dataset.clock) + hours) % 24, 0);\n    outside.querySelector('.day').hidden = false;\n  }\n  function reset() {\n    win.cancelAnimationFrame(frame);\n    win.clearTimeout(back);\n    frame = back = 0;\n    show();\n  }\n  doc.addEventListener('click', (event) => {\n    if (!event.target.closest('.day') || frame) return;\n    if (still.matches) {\n      show(6);\n      win.clearTimeout(back);\n      back = win.setTimeout(reset, 4000);\n      return;\n    }\n    const outside = doc.querySelector('.outside'), hour = hourThere(outside.dataset.clock);\n    const start = win.performance.now();\n    function day(now) {\n      const progress = (now - start) / 4000;\n      if (progress >= 1 || !outside.isConnected || still.matches) return reset();\n      const elapsed = smooth(progress);\n      paint(outside, (hour + 24 * elapsed) % 24, 4000 * Math.sin(elapsed * Math.PI));\n      frame = win.requestAnimationFrame(day);\n    }\n    frame = win.requestAnimationFrame(day);\n  });\n  doc.addEventListener('redraw', reset);\n  win.addEventListener('resize', reset);\n  win.setInterval(() => { if (!frame && !back) show(); }, 60000);\n  show();\n}\n", wall: "// The browser looks after Escape, keeping focus inside and returning it to the print.\nexport function wall(doc) {\n  const win = doc.defaultView;\n\n  // A wide photo gets more of its row than a tall one, which is how they all end up the same height\n  const fit = () => doc.querySelectorAll('.prints img').forEach((img) => {\n    const shape = () => img.naturalHeight && img.closest('figure').style.setProperty('--shape', (img.naturalWidth / img.naturalHeight).toFixed(3));\n    img.loading = 'eager';\n    if (img.complete) shape(); else img.addEventListener('load', shape, { once: true });\n  });\n  fit();\n  doc.addEventListener('redraw', fit);\n\n  const prints = () => [...doc.querySelectorAll('.prints figure')];\n  let at = 0;\n  function hang(i) {\n    at = (i + prints().length) % prints().length;\n    const image = prints()[at].querySelector('img').cloneNode(), words = prints()[at].querySelector('figcaption');\n    image.className = '';\n    doc.querySelector('dialog figure').replaceChildren(image, ...(words ? [words.cloneNode(true)] : []));\n  }\n  doc.addEventListener('click', (event) => {\n    const print = event.target.closest('.prints button'), frame = doc.querySelector('dialog');\n    if (print) {\n      hang(prints().indexOf(print.closest('figure')));\n      frame.showModal();\n      if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) frame.animate({ opacity: [0, 1] }, { duration: 180, easing: 'ease-out' });\n    } else if (event.target.closest('dialog figure')) frame.close();\n  });\n  // Left and right go along the wall, the way the page reads\n  doc.addEventListener('keydown', (event) => {\n    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];\n    if (!step || !doc.querySelector('dialog')?.open) return;\n    event.preventDefault();\n    hang(at + (doc.documentElement.dir === 'rtl' ? -step : step));\n  });\n}\n", work: "// Switch the full-page project study with clicks or arrow keys, keeping the study in view even with many projects.\nexport function work(doc) {\n  const win = doc.defaultView;\n\n  const stage = () => {\n    doc.querySelectorAll('.board').forEach((board) => {\n      if (board.dataset.staged) return;\n      board.dataset.staged = '1';\n    });\n  };\n\n  const show = (board, index, fromUser) => {\n    const picks = [...board.querySelectorAll('.pick')];\n    const studies = [...board.querySelectorAll('.study')];\n    if (!picks.length) return;\n    const at = Math.max(0, Math.min(index, picks.length - 1));\n    picks.forEach((p, i) => {\n      if (i === at) p.setAttribute('aria-current', 'true');\n      else p.removeAttribute('aria-current');\n    });\n    studies.forEach((s, i) => s.classList.toggle('is-on', i === at));\n    if (fromUser) {\n      const box = board.querySelector('.stage')?.getBoundingClientRect();\n      if (box && (box.top < 0 || box.top > win.innerHeight * 0.65)) {\n        const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;\n        board.querySelector('.stage').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });\n      }\n    }\n  };\n\n  stage();\n  doc.addEventListener('redraw', stage);\n\n  doc.addEventListener('click', (e) => {\n    const pick = e.target.closest('.board[data-staged] .pick');\n    if (!pick) return;\n    e.preventDefault();\n    show(pick.closest('.board'), Number(pick.dataset.pick), true);\n  });\n\n  doc.addEventListener('keydown', (e) => {\n    const pick = e.target.closest('.board[data-staged] .pick');\n    if (!pick) return;\n    const board = pick.closest('.board'), picks = [...board.querySelectorAll('.pick')];\n    const i = picks.indexOf(pick), rtl = doc.documentElement.dir === 'rtl';\n    const next = {\n      ArrowRight: i + (rtl ? -1 : 1),\n      ArrowLeft: i + (rtl ? 1 : -1),\n      ArrowDown: i + 1,\n      ArrowUp: i - 1,\n      Home: 0,\n      End: picks.length - 1,\n    }[e.key];\n    if (next == null) return;\n    e.preventDefault();\n    const clamped = (next + picks.length) % picks.length;\n    picks[clamped].focus();\n    show(board, clamped, true);\n  });\n}\n" };

// scripts/skill/draft.js
var HELP = `Set up a personal site from a me.md, in any of twenty designs.

  node draft.mjs --list                       the designs, what each one shows, and the looks
  node draft.mjs me.md                        a draft in every design, with drafts/all.html to see them together
  node draft.mjs me.md --design letter        the site itself, in site/
  node draft.mjs me.md --design letter --looks    that design in every palette and every set of letters

  --out FOLDER      where to write (drafts, or site with --design)
  --again           write over a site that's already there
  --palette, --type, --paper, --shape, --space    a look by name, from --list
  --accent '#137a38'    a color of their own

What me.md holds is described in references/me-md.md.`;
var LOOKS = { palette: PALETTES, type: TYPES, paper: PAPERS, shape: SHAPES, space: SPACES };
var n = (v) => v?.length ?? 0;
var NEEDS = {
  gazette: ["what they do all day", (m) => m.days],
  letter: ["a few words to one reader", (m) => n(m.letter)],
  scrapbook: ["three photos", (m) => n(m.photos) >= 3],
  shelf: ["three things they love", (m) => n(m.loves) >= 3],
  resume: ["a job", (m) => n(m.jobs)],
  trail: ["three places they’ve lived", (m) => n(m.stops) >= 3],
  wall: ["five photos", (m) => n(m.photos) >= 5],
  sleeve: ["four things they’ve made or love", (m) => n(m.made) + n(m.loves) >= 4],
  now: ["two things they’re into this month", (m) => n(m.lately) >= 2],
  work: ["two pieces of work, with what changed after", (m) => n(m.work) >= 2],
  field: ["three things they’ve made or love", (m) => n(m.made) + n(m.loves) >= 3],
  interview: ["two answers from the deck", (m) => n(m.deck) >= 2],
  departures: ["four things they’re doing or have made", (m) => n(m.lately) + n(m.made) >= 4],
  notebook: ["a piece of writing", (m) => n(m.writing)],
  index: ["five things made, written or worked on, with years", (m) => n(m.made) + n(m.work) + n(m.writing) + n(m.jobs) >= 5]
};
var stop = (text) => {
  console.error(text);
  process.exit(1);
};
var { values: is, positionals: [mePath] } = (() => {
  try {
    return parseArgs({ allowPositionals: true, options: { help: { type: "boolean" }, list: { type: "boolean" }, looks: { type: "boolean" }, again: { type: "boolean" }, ...Object.fromEntries(["design", "out", "accent", ...Object.keys(LOOKS)].map((k) => [k, { type: "string" }])) } });
  } catch (e) {
    return stop(`${e.message}

${HELP}`);
  }
})();
if (is.list) {
  const wide6 = (s, w) => s.padEnd(w);
  console.log(`Designs
${TEMPLATES.map((t) => `  ${wide6(t.id, 12)}${t.says}${NEEDS[t.id] ? ` Needs ${NEEDS[t.id][0]}.` : ""}`).join("\n")}
`);
  console.log(Object.entries(LOOKS).map(([k, all]) => `${wide6(k, 9)}${Object.keys(all).join(", ")}`).join("\n"));
  process.exit();
}
if (is.help || !mePath) {
  console.log(HELP);
  process.exit(is.help ? 0 : 1);
}
if (!existsSync(mePath)) stop(`There’s no file at ${mePath}.`);
if (is.design && !TEMPLATES.some((t) => t.id === is.design)) stop(`There’s no design called ${is.design}. They are ${TEMPLATES.map((t) => t.id).join(", ")}.`);
for (const [k, all] of Object.entries(LOOKS)) if (is[k] && !Object.hasOwn(all, is[k])) stop(`There’s no ${k} called ${is[k]}. They are ${Object.keys(all).join(", ")}.`);
if (is.accent && !/^#[\da-f]{6}$/i.test(is.accent)) stop("--accent takes a color like #137a38.");
var home = dirname(resolve(mePath));
var got = fromMe(readFileSync(mePath, "utf8"));
var notes = [];
if (!got.a.name) stop(`${mePath} has no name in it yet. It starts with a line like “# Rosa Delgado”.`);
var { a, pick } = withPhotos(got, (path) => {
  const at = resolve(home, path);
  if (!existsSync(at)) return void notes.push(`${path} isn’t there, so it was left out.`);
  const b = readFileSync(at);
  if (b.length > 6e5) notes.push(`${path} is ${(b.length / 1e6).toFixed(1)} MB. Make it smaller before it goes online. references/photos.md says how.`);
  return b;
});
for (const path of Object.values(got.at)) if (path && !/\.(jpe?g|png|webp)$/i.test(path) && /\.\w{3,4}$/.test(path)) notes.push(`${path} was left out. Turn it into a JPG first.`);
var look = Object.fromEntries([...Object.keys(LOOKS), "accent"].filter((k) => is[k]).map((k) => [k, is[k]]));
var letters = join2(dirname(fileURLToPath(import.meta.url)), "../assets/fonts");
var load = (path) => {
  const f = readFileSync(join2(letters, path));
  return path.endsWith(".txt") ? String(f) : `data:font/woff2;base64,${f.toString("base64")}`;
};
var fonts = new Proxy({}, { get: (_, name) => load(name) });
var write = (path, what) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, what);
};
if (is.design && !is.looks) {
  const out = resolve(is.out ?? join2(home, "site"));
  if (existsSync(join2(out, "index.html")) && !is.again) stop(`There’s already a site in ${out}. Add --again to write over it, or --out to put this one somewhere else.`);
  const files = filesOf(a, { ...pick.template === is.design ? pick : {}, ...look, template: is.design }, { scripts: scripts_default, fonts });
  for (const [path, what] of Object.entries(files)) if (path.startsWith("site/")) write(join2(out, path.slice(5)), what);
  console.log(`${templateOf(is.design).name} is in ${out}. Open index.html to see it.`);
} else {
  const out = resolve(is.out ?? join2(home, "drafts")), me = person(a), all = [];
  const add = (file, title, about, choice, group) => {
    write(join2(out, `${file}.html`), oneFile(a, choice, { scripts: scripts_default, fonts }));
    all.push({ file, title, about, group });
  };
  if (is.looks) {
    const t = templateOf(is.design), style = { ...styleOf({ ...pick.template === t.id ? pick : {}, ...look }, t.style), template: t.id };
    for (const [id, p] of Object.entries(PALETTES)) add(`${t.id}-${id}`, p.name, `--palette ${id}`, { ...style, accent: "", palette: id }, "Colors");
    for (const [id, l] of Object.entries(TYPES)) add(`${t.id}-${id}`, l.name, `--type ${id}`, { ...style, type: id }, "Letters");
  } else {
    const fits = (t) => !NEEDS[t.id] || NEEDS[t.id][1](me);
    for (const t of [...TEMPLATES].sort((x, y) => !!fits(y) - !!fits(x))) add(t.id, t.name, fits(t) ? t.says : `Better with ${NEEDS[t.id][0]}.`, { ...pick.template === t.id ? pick : {}, ...look, template: t.id }, fits(t) ? "Ready now" : "With a little more from you");
  }
  write(join2(out, "all.html"), sheet(me.name, all));
  console.log(`${all.length} drafts are in ${out}. Open all.html to see them together.`);
  for (const g of new Set(all.map((x) => x.group))) console.log(`${g}: ${all.filter((x) => x.group === g).map((x) => is.looks ? x.about : x.file).join(", ")}`);
}
for (const x of new Set(notes)) console.log(x);
function sheet(name, all) {
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Drafts for ${esc(name)}</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; padding: clamp(1rem, 3vw, 3rem); background: light-dark(#fff, #111); color: light-dark(#111, #f4f4f4); font: 1.0625rem/1.4 system-ui, sans-serif; }
h1 { margin: 0; font-size: clamp(2.5rem, 8vw, 6rem); line-height: 1; letter-spacing: -0.04em; overflow-wrap: anywhere; }
h2 { margin: 4rem 0 1.25rem; font-size: 1.5rem; letter-spacing: -0.02em; }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr)); gap: 2.5rem 1.5rem; margin: 0; padding: 0; list-style: none; }
a { display: block; color: inherit; text-decoration: none; }
b, small { display: block; font-size: 1rem; } b { margin-top: 0.75rem; }
.page { display: block; position: relative; aspect-ratio: 1200 / 800; overflow: hidden; container-type: inline-size; outline: 1px solid light-dark(#0002, #fff3); }
iframe { position: absolute; inset: 0 auto auto 0; width: 1200px; height: 800px; border: 0; pointer-events: none; transform-origin: 0 0; transform: scale(var(--k, 0.3)); }
a:focus-visible .page { outline: 3px solid; outline-offset: 3px; }
</style>
<main><h1>${esc(name)}</h1>
${[...new Set(all.map((x) => x.group))].map((g) => `<h2>${g}</h2><ul>${all.filter((x) => x.group === g).map((x) => `<li><a href="${x.file}.html"><span class="page"><iframe src="${x.file}.html" loading="lazy" tabindex="-1" aria-hidden="true" title=""></iframe></span><b>${esc(x.title)}</b><small>${esc(x.about)}</small></a></li>`).join("")}</ul>`).join("\n")}
</main>
<script>const size = () => document.querySelectorAll('.page').forEach((p) => p.style.setProperty('--k', p.clientWidth / 1200)); addEventListener('resize', size); size();</script>
</html>
`;
}
