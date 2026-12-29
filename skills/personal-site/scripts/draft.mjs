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
    const keep2 = k === "photo" ? picture(v) : k === "signature" ? strokes(v) : k === "words" ? Object.fromEntries(Object.keys(WORDS).filter((w) => words(thing(v)[w])).map((w) => [w, words(v[w])])) : ROWS[k] ? (Array.isArray(v) ? v : []).slice(0, 100).map((r) => Object.fromEntries([...ROWS[k], ...k === "deck" ? ["of"] : []].map((f2) => [f2, f2 === "photo" ? picture(thing(r)[f2]) : words(thing(r)[f2])]).filter(([, x]) => x))) : /^[a-z]{2,12}$/i.test(k) ? words(v) : "";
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
    const step5 = tags.reduce((n2, t) => n2 + (t.startsWith("</") ? -1 : t.startsWith("<!--") || VOID.test(t) ? 0 : 1), 0);
    const first = text.startsWith("</") ? 1 : 0;
    out.push("  ".repeat(Math.max(0, depth - first)) + text);
    depth = Math.max(0, depth + step5);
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
var round = (n2) => +n2.toFixed(4);
var size = ([, min, max]) => min === max ? `${round(min / 16)}rem` : `clamp(${round(min / 16)}rem, ${round((min - (max - min) / 3) / 16)}rem + ${round((max - min) / 9.6)}vw, ${round(max / 16)}rem)`;
var facesOf = (style) => [...new Set(["display", "text", "small"].map((k) => TYPES[style.type][k][0]))].filter((f2) => f2.name);
function tokens(style, fontAt = (file) => `fonts/${file}`) {
  const c = colorsOf(style), t = TYPES[style.type], shape = SHAPES[style.shape], space = SPACES[style.space], paper = PAPERS[style.paper].css;
  const fonts2 = facesOf(style).flatMap((f2) => f2.files.map(([file, weight, slant = "normal"]) => `@font-face { font-family: "${f2.name}"; src: url(${fontAt(file)}) format("woff2"); font-weight: ${weight}; font-style: ${slant}; font-display: swap; }`));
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
function monogram(me) {
  const names = me.full.split(" ");
  const letters2 = new Intl.Segmenter(me.lang);
  const first = (name) => [...letters2.segment(name)][0]?.segment;
  return html`<span class="seal" aria-hidden="true">${first(names[0])}${names.length > 1 && first(names.at(-1))}</span>`;
}
var card_default = {
  id: "card",
  name: "Card",
  says: "A small card holds your initials, a few words and your links.",
  asks: ["links"],
  style: { palette: "pool", type: "signal", shape: "soft", space: "regular", paper: "plain" },
  live: ["card"],
  page: (me) => html`
<main>
<article>
<header>
${monogram(me)}
${clock(me)}
</header>
<h1>${me.name}</h1>
${intro(me)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
${me.mail && html`<button type="button" data-address="${me.mail}" data-done="${me.words.copied}" aria-live="polite" hidden>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
<path d="M9 9H21V21H9ZM15 6V3H3V15H6"/>
<path d="M3 12L9 18L21 5"/>
</svg>
<span>${me.words.copy}</span>
</button>`}
</footer>`}
</article>
</main>`,
  css: `
main { display: grid; min-block-size: 100svh; place-items: center; padding: var(--gutter); container-type: inline-size; }
article { display: flex; flex-direction: column; inline-size: min(100%, 40rem); min-block-size: 23rem; padding: min(var(--gap), 7cqi); border-radius: var(--corner); border: var(--rule) solid var(--accent); box-shadow: 0 .3rem var(--line), 0 1.4rem 3rem -.8rem color-mix(in srgb, var(--ink) 18%, transparent); }
header, footer, .find { display: flex; align-items: center; flex-wrap: wrap; gap: 0 1.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--accent); }
header { justify-content: space-between; gap: var(--row); margin-block-end: auto; }
.seal { border: .25rem double var(--line); border-radius: 50%; min-inline-size: 4.5rem; min-block-size: 4.5rem; max-inline-size: 100%; padding: .25rem; display: grid; place-items: center; overflow-wrap: anywhere; font: var(--display-weight) 1.75rem/1 var(--display); letter-spacing: var(--display-track); color: var(--accent); box-shadow: inset 0 .12rem var(--line); }
h1 { font-size: min(var(--display-size), 4.75rem); margin-block-start: var(--gap); }
article > p { margin-block-start: .6em; }
footer { margin-block-start: var(--gap); border-block-start: var(--rule) solid var(--line); padding-block-start: var(--row); justify-content: space-between; }
footer p { flex-basis: 100%; margin-block-end: var(--row); color: var(--ink); }
.find, .find a { max-inline-size: 100%; }
.find a { min-inline-size: 2.75rem; }
button:not([hidden]) { display: flex; align-items: center; min-block-size: 2.75rem; gap: .45rem; overflow-wrap: anywhere; }
button svg { inline-size: 1.2rem; flex: none; }
button:not(.copied) path + path, .copied path:first-child { display: none; }
.copied svg { animation: press .16s ease-out; }
@keyframes press { from { scale: 1.6; opacity: 0; } }
@media print {
  main { min-block-size: auto; }
  article { box-shadow: none; }
  button:not([hidden]) { display: none; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/departures.js
function row2(item, i) {
  const line = html`<span class="number split" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
<span class="destination split">${item.name || item.alt || item.year || String(i + 1)}</span>
${item.year && (item.name || item.alt) && html`<span class="year split">${item.year}</span>`}`;
  if (item.about || item.photo) return html`<details>
<summary>${line}</summary>
<div class="drawer">
${shot(item)}
${item.about && html`<p>${item.about}</p>`}
${item.href && html`<a href="${item.href}">${item.href}</a>`}
</div>
</details>`;
  return item.href ? html`<a href="${item.href}">${line}</a>` : html`<p>${line}</p>`;
}
var platform = (title, items2, name) => items2.length > 0 && html`<section class="${name}">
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
  style: { palette: "pollen", type: "signal", shape: "cut", space: "tight", paper: "plain" },
  live: ["departures"],
  page: (me) => html`
<main>
<header>
<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
<path fill-rule="evenodd" d="M5 6Q5 1 16 1T27 6V21Q27 25 23 25L28 31H24L22 29H10L8 31H4L9 25Q5 25 5 21ZM11 4V6H21V4ZM8 8V16H24V8ZM12 25L11 27H21L20 25ZM9 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0M19.4 21a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0"/>
</svg>
<span>${me.words.departures}</span>
${clock(me)}
</header>
<div class="board">
<h1 class="split${me.name.length > 12 ? " long" : ""}">${me.name}</h1>
${intro(me)}
${platform(me.words.lately, me.lately.map((name) => ({ name })), "lately")}
${platform(me.words.made, me.made, "made")}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${platform(me.words.find, me.links, "find")}
</div>
</main>`,
  css: `
body { min-block-size: 100svh; display: grid; align-items: center; }
main {
  --case: light-dark(var(--ink), var(--paper));
  --type: light-dark(var(--paper), var(--ink));
  --signal: light-dark(var(--paper), var(--accent));
  --edge: color-mix(in srgb, var(--case) 75%, var(--type));
  --panel: color-mix(in srgb, var(--case) 93%, var(--type));
  inline-size: min(100% - 2 * min(3%, var(--gutter)), 59rem);
  margin: var(--gap) auto; border: var(--rule) solid var(--ink); border-radius: var(--corner);
  background: var(--case); color: var(--type); overflow-wrap: anywhere; container-type: inline-size;
  box-shadow: 0 .38rem var(--edge), 0 1.25rem 2.5rem -.75rem color-mix(in srgb, var(--ink) 25%, transparent);
}
header { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem .8rem; background: var(--signal); color: var(--case); padding: 1rem min(4%, 2rem); }
header svg { inline-size: 1.9rem; }
header span, h2 { font: var(--small-weight) 1.125rem/1.2 var(--small); text-transform: uppercase; letter-spacing: .065em; }
.clock { margin-inline-start: auto; font-size: .9rem; }
.board { padding: min(4%, 2rem); }
h1 { text-transform: uppercase; font-size: clamp(2.25rem, 9cqi, 5.5rem); margin-block-end: var(--row); }
h1.long { font-size: clamp(1.25rem, 5cqi, 2.4rem); }
.board > p { max-inline-size: 68ch; margin-block-start: var(--row); line-height: max(1.35, var(--text-lead)); }
.board > .ask { margin-block-start: var(--gap); }
section { margin-block-start: var(--gap); }
h2 { color: var(--signal); border-block-end: var(--rule) solid var(--edge); padding-block-end: .55rem; font-size: var(--small-size); }
li { border-block-end: var(--rule) solid var(--edge); break-inside: avoid; }
li > p, .find li > a, summary { display: grid; grid-template-columns: 3em minmax(0, 1fr) fit-content(25%) 1.2em; align-items: center; gap: .25rem .6rem; min-block-size: 2.9rem; padding-block: var(--row); font-size: clamp(1rem, 2.3cqi, 1.3rem); line-height: 1.3; }
summary { list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after, .find li > a::after { content: "+"; grid-column: 4; grid-row: 1; color: var(--signal); text-align: center; }
details[open] summary::after { content: "−"; }
.find li > a::after { content: "↗"; }
.board a { text-decoration: none; color: inherit; }
.board a:hover, summary:hover { background: var(--panel); }
.board :focus-visible { outline-color: var(--type); }
.drawer { padding-block: .5rem 1.25rem; max-inline-size: min(100%, 50ch); }
.drawer img { inline-size: min(100%, 18rem); margin-block-end: .75rem; border-radius: var(--corner); }
.drawer a { display: inline-flex; min-block-size: 2.75rem; align-items: center; text-decoration: underline; }
.split { font-family: var(--display); font-weight: var(--display-weight); line-height: 1.46; letter-spacing: 0; }
.number, .year { color: var(--signal); font-size: .91em; }
.number { direction: ltr; }
.destination { font-weight: 500; }
.destination .tile { padding-inline: .22em; }
.destination .tile::before { opacity: .13; }
.number .tile::before, .year .tile::before { opacity: .32; }
.find li > a { min-inline-size: 100%; }
.word { display: inline-block; max-inline-size: 100%; }
.tile {
  display: inline-block; position: relative; vertical-align: middle; min-inline-size: 1.02em; max-inline-size: 100%;
  text-align: center; line-height: 1.32; margin: .045em; border-radius: .1em;
  background: var(--panel); box-shadow: inset 0 1px var(--edge), 0 .08em .04em var(--case);
}
.tile::before, .tile::after {
  content: ""; position: absolute; inset-inline: 0; pointer-events: none;
}
.tile::before { inset-block-start: 50%; border-block-start: 1px solid var(--case); box-shadow: 0 1px var(--edge); z-index: 1; }
.tile::after { inset-block: 0 50%; background: color-mix(in srgb, var(--type) 4%, transparent); border-radius: inherit; }
/* A blank upper leaf falls away. The lower half of the letter lands on the same hinge. */
.flip .tile::after { background: var(--panel); transform-origin: center bottom; animation: lift .12s ease-in var(--wait) both; }
.flip .leaf, .flip .leaf::after { position: absolute; inset: 0; border-radius: inherit; clip-path: inset(50% 0 0); background: var(--panel); }
.flip .leaf { animation: uncover .25s step-end var(--wait) both; }
.flip .leaf::after {
  content: attr(data-face); animation: drop .13s ease-out calc(var(--wait) + .12s) backwards;
}
@keyframes uncover { to { visibility: hidden; } }
@keyframes lift { to { transform: perspective(5em) rotateX(-90deg); } }
@keyframes drop { from { transform: perspective(5em) rotateX(90deg); } }
@container (max-width: 37rem) {
  li > p, .find li > a, summary { grid-template-columns: 2.35em minmax(0, 1fr) 1em; gap: .2rem .4rem; }
  .find li > a::after, summary::after { grid-column: 3; }
  .year { grid-column: 2; }
  .number .tile { min-inline-size: .9em; }
}
@container (max-width: 15rem) {
  h1 { font-size: 1.6rem; }
  .number { display: none; }
  .destination { grid-column: 1 / 3; }
  .year { grid-column: 1 / 3; }
}
@media print, (forced-colors: active) {
  body { display: block; }
  main { background: none; color: var(--ink); box-shadow: none; border: 0; margin: 0 auto; }
  header, h2, .number, .year { color: inherit; background: none; }
  .tile, .word { display: inline; margin: 0; vertical-align: baseline; background: none; box-shadow: none; }
  .tile::before, .tile::after, .leaf { display: none; }
  .destination .tile { padding: 0; }
}
@media print {
  summary::after { display: none; }
  .drawer img { max-inline-size: 9rem; }
  .drawer { padding-block: 0 .5rem; }
  .find li > a[href^="http"]::after { content: attr(href); grid-column: 2 / -1; grid-row: 2; color: inherit; text-align: start; }
}`
};

// public/js/maker/templates/field.js
var veins = Array.from({ length: 13 }, (_, i) => {
  const y = 7 + i * 4, w = Math.round(Math.sin(Math.PI * (i + 2) / 16) * 14);
  return html`<path d="M0 -${y}q${w / 2} -2 ${w} -11M0 -${y}q-${w / 2} -2 -${w} -11"/>\n`;
});
function specimen(text, n2) {
  const seed = [...text].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 99991, 17);
  const petals = [5, 8, 13, 19][seed % 4], lean = seed % 27 - 13;
  const leaves = 5 + seed % 4, width = [0.65, 1, 1.1][seed % 3];
  const id = "sprig-" + n2;
  const kind = n2 === "cover" ? 0 : 1 + n2 % 5;
  const leavesOn = (count, draw) => Array.from({ length: count }, (_, i) => draw(i));
  const plants = [
    () => html`<path d="M138 301Q173 192 150 68M141 301Q176 192 150 68M149 263Q161 190 81 147M157 195Q150 141 209 111"/>
${Array.from({ length: leaves }, (_, i) => {
      const y = 275 - Math.round(i * 166 / leaves);
      const side = i % 2 ? -1 : 1;
      return html`<use href="#${id}" transform="translate(${i ? 157 : 147} ${y}) rotate(${side * (61 - i * 2)}) scale(${width} ${(1.38 - i * 0.09).toFixed(2)})"/>\n`;
    })}
<use href="#${id}" transform="translate(126 185) rotate(-75) scale(.78 .81)"/>
<use href="#${id}" transform="translate(172 145) rotate(14) scale(.65 .72)"/>
<use href="#${id}-flower" transform="translate(80 143) rotate(-32) scale(.57)"/>
<use href="#${id}-flower" transform="translate(211 109) rotate(15) scale(.72)"/>
<use href="#${id}-flower" transform="translate(150 69)"/>
`,
    // A fern, with pairs of smaller leaves toward the tip.
    () => html`<path d="M114 305Q177 164 151 52" stroke-width="3"/>
${leavesOn(15, (i) => {
      const t = i / 16, x = Math.round(114 + 126 * t - 89 * t * t), y = Math.round(305 - 282 * t + 29 * t * t);
      return [-1, 1].map((side) => html`<use href="#${id}" transform="translate(${x} ${y}) rotate(${side * (71 - 2 * i) + 14 - i * 2}) scale(.44 ${(1.28 - t).toFixed(2)})"/>\n`);
    })}
<use href="#${id}" transform="translate(151 65) rotate(-12) scale(.38 .65)"/>`,
    // A single bloom.
    () => html`<path d="M155 304Q180 236 150 101L151 101Q186 233 159 304Z"/>
<use href="#${id}" transform="translate(166 251) rotate(-51) scale(1.4 1.72)"/>
<use href="#${id}" transform="translate(168 225) rotate(52) scale(1.1 1.36)"/>
<use href="#${id}-flower" transform="translate(150 106) scale(1.6)"/>`,
    // A branch of berries.
    () => html`<path d="M95 299Q177 213 162 51M146 213Q117 129 64 115M152 187Q210 159 223 87" stroke-width="3"/>
${leavesOn(6, (i) => html`<use href="#${id}" transform="translate(${119 + i * 9} ${273 - i * 39}) rotate(${i % 2 ? -57 : 64}) scale(1.32 1.02)"/>\n`)}
${[[167, 65], [85, 120], [218, 96]].map(([x, y]) => html`<g transform="translate(${x} ${y})">
${leavesOn(9, (i) => html`<g transform="rotate(${137 * i}) translate(0 ${9 * Math.sqrt(i)})">
<circle r="9" fill="var(--accent)"/>
<path d="M-5 0Q-4 -6 1 -5" stroke="var(--paper)" stroke-width="2"/>
</g>
`)}
</g>
`)}`,
    // Grass heads.
    () => [[140, 290, -18], [147, 302, 5], [148, 288, 24]].map(([x, y, angle], i) => html`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${i === 1 ? 1 : 0.8})">
<path d="M0 0V-230" stroke-width="2"/>
<use href="#${id}" transform="translate(0 -36) rotate(-23) scale(.45 1.7)"/>
${leavesOn(18, (j) => html`<g transform="translate(0 ${-150 - j * 5}) rotate(${(j % 2 ? -1 : 1) * (45 - j)})">
<ellipse cy="-15" rx="4" ry="15" fill="var(--paper)"/>
<path d="M0 -4V-43" stroke="var(--accent)"/>
</g>
`)}
</g>
`),
    // Broad leaves on long stems.
    () => leavesOn(5, (i) => html`<g transform="translate(150 303) rotate(${(i - 2) * 19})">
<path d="M0 0V-${95 - 13 * Math.abs(i - 2)}" stroke-width="3"/>
<use href="#${id}" transform="translate(0 ${-92 + 13 * Math.abs(i - 2)}) scale(1.85 ${(2.5 - Math.abs(i - 2) * 0.48).toFixed(2)})"/>
</g>
`)
  ];
  return html`<svg viewBox="0 0 300 320" stroke="currentColor" stroke-width="1.4" fill="none" aria-hidden="true">
<defs>
<g id="${id}">
<path d="M0 0Q-35 -25 0 -76Q35 -25 0 0Z" fill="var(--paper)"/>
<path d="M0 0Q-35 -25 0 -76Z" fill="currentColor" opacity=".21"/>
<path d="M0 0V-75"/>
<g stroke-width=".65">
${veins}
</g>
</g>
${(kind === 0 || kind === 2) && html`<g id="${id}-flower">
${Array.from({ length: petals }, (_, i) => html`<g transform="rotate(${(360 * i / petals).toFixed(2)}) scale(${(7 / petals).toFixed(2)} 1)">
<path d="M0 -6Q-29 -47 -9 -55Q-3 -58 0 -55Q5 -59 11 -54Q25 -46 0 -6Z" fill="var(--paper)"/>
<path d="M0 -6Q-29 -47 -9 -55Q-3 -58 0 -55Q5 -59 11 -54Q25 -46 0 -6Z" fill="var(--accent)" opacity=".22"/>
<path d="M0 -9Q-10 -33 -9 -50M0 -10Q10 -33 9 -51M0 -8V-48M0 -19Q-6 -36 -5 -52M1 -20Q5 -39 5 -53" stroke-width=".9"/>
</g>
`)}
<circle r="14" fill="var(--accent)"/>
<circle r="10" stroke="var(--paper)" stroke-dasharray="1 3" stroke-width="3"/>
<circle r="5" fill="var(--paper)"/>
</g>`}
</defs>
<g transform="rotate(${lean} 150 160)">
${plants[kind]()}
</g>
</svg>`;
}
function plate(me, r, i) {
  const label = me.words.plate + " " + String(i + 1).padStart(2, "0");
  const title = r.name || r.alt || me.words.made;
  return html`<figure>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.inspect} · ${label} · ${title}">
${r.photo ? html`<img src="${r.photo}" loading="lazy" alt="${r.alt}">` : specimen(title, i)}
</button>
<figcaption>
<small>${label}${r.year && html` · ${r.year}`}</small>
<h3>${named({ ...r, name: title })}</h3>
${(r.about || r.why) && html`<p>${r.about || r.why}</p>`}
</figcaption>
</figure>
`;
}
var field_default = {
  id: "field",
  name: "Field guide",
  says: "Numbered plates pair your projects and favorites with photos or drawings.",
  asks: ["made", "loves"],
  style: { palette: "bindery", type: "dispatch", shape: "cut", space: "regular", paper: "fleck" },
  live: ["field"],
  page(me) {
    const section2 = (key, start) => me[key].length > 0 && html`<section class="${key}">
<h2>${me.words[key]}</h2>
<div class="plates">
${me[key].map((r, i) => plate(me, r, start + i))}
</div>
</section>`;
    return html`
<main>
<header>
<div>
<small>${me.words.guide}</small>
<h1 class="${me.name.length > 16 ? "long" : "name"}">${me.name}</h1>
${intro(me)}
</div>
<button type="button" aria-haspopup="dialog" aria-label="${me.words.inspect} · ${me.name}">
${specimen(me.name, "cover")}
</button>
</header>
${section2("made", 0)}
${section2("loves", me.made.length)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
<dialog aria-label="${me.words.inspect}">
<form method="dialog">
<button type="submit" aria-label="${me.words.close}" autofocus>×</button>
</form>
<figure></figure>
</dialog>
</main>`;
  },
  css: `
main { max-inline-size: 62rem; margin-inline: auto; padding: var(--gap) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { display: grid; grid-template-columns: minmax(0, 1fr) 36%; align-items: center; gap: 4%; }
header:not(:has(~ section, ~ footer)) { min-block-size: 70svh; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
small { color: var(--accent); text-transform: uppercase; letter-spacing: .12em; }
h1 { font-size: clamp(3rem, 10cqi, 6.5rem); font-style: italic; margin-block: .25rem 1rem; }
h1.long { font-size: clamp(2rem, 6cqi, 3.75rem); }
header p { max-inline-size: 34ch; }
header p + p { margin-block-start: .5rem; color: var(--soft); }
header button { cursor: zoom-in; min-block-size: 2.75rem; }
header svg { display: block; inline-size: 100%; }
section, footer { margin-block-start: var(--gap); }
h2 { display: flex; align-items: center; gap: 1rem; text-align: center; font: italic var(--display-weight) 1.5rem/1.25 var(--display); }
h2::before, h2::after { content: ""; flex: 1; border-block-start: var(--rule) solid var(--line); }
.plates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--gap) 6%; margin-block-start: var(--gap); }
figure { text-align: center; break-inside: avoid; }
figure:last-child:nth-child(odd) { grid-column: 1 / -1; }
.plates button { display: grid; place-items: center; min-block-size: 2.75rem; inline-size: 100%; cursor: zoom-in; }
.plates svg, .plates img { display: block; inline-size: 100%; block-size: min(32cqi, 18rem); object-fit: contain; border-radius: var(--corner); transition: scale .25s; }
.plates button:hover > *, .plates button:focus-visible > * { scale: 1.04; }
figcaption { max-inline-size: 30ch; margin: 1.25rem auto 0; font-size: min(1.16rem, var(--text-size)); }
h3 { font: italic var(--display-weight) 1.6rem/1.22 var(--display); letter-spacing: var(--display-track); margin-block: .3rem; }
h3 a { display: inline-block; min-block-size: 2.75rem; }
footer { display: flex; flex-wrap: wrap; align-items: baseline; gap: 1rem; justify-content: space-between; padding-block-start: var(--row); border-block-start: var(--rule) solid var(--line); }
.find { display: flex; flex-wrap: wrap; gap: 0 1rem; color: var(--accent); }
dialog { color: var(--ink); background: var(--paper); border: var(--rule) solid var(--line); padding: 0 var(--gutter) 1.5rem; inline-size: min(45rem, 95%); border-radius: var(--corner); }
dialog::backdrop { background: color-mix(in srgb, var(--ink) 35%, transparent); }
dialog button { display: block; text-align: center; font-size: 1.8rem; inline-size: 2.75rem; min-block-size: 2.75rem; margin-inline-start: auto; outline-offset: -.2rem; }
dialog svg, dialog img { inline-size: 100%; block-size: 60svh; object-fit: contain; }
@container (max-width: 35rem) {
  header { display: flex; flex-direction: column-reverse; gap: 1.5rem; justify-content: center; text-align: center; }
  header button { inline-size: min(64%, 14rem); }
  .plates { grid-template-columns: minmax(0, 1fr); }
  .plates svg, .plates img { block-size: min(75cqi, 17rem); }
}
@media print {
  main { padding: 0; font-size: 1rem; }
  header:not(:has(~ section, ~ footer)) { min-block-size: 0; }
  .plates { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; }
  .plates svg, .plates img { block-size: 10rem; }
  .find a { display: block; }
  dialog[open] { display: none; }
}`
};

// public/js/maker/templates/gazette.js
var engraving = html`<svg viewBox="-108 -57 216 85" fill="none" stroke="currentColor" aria-hidden="true">
<path d="M-99 0H99M-91 5H91M-76 10H76M-48 15H48M-27 20H27" stroke-width="2"/>
<path d="M-30 0A30 30 0 0 1 30 0Z" fill="currentColor"/>
${Array.from({ length: 39 }, (_, i) => html`<path transform="rotate(${(i - 19) * 4.5})" d="M0 -33V-${i % 2 ? 42 : 53}" stroke-width="${i % 2 ? 1 : 2}"/>\n`)}
<path d="M-92 -20Q-81 -20 -77 -12Q-74 -21 -66 -22M64 -12Q69 -11 72 -7Q74 -14 81 -13M72 -27Q78 -26 81 -22Q85 -30 93 -30" stroke-width="2"/>
<path d="M-28 -3H28M-26 -7H26M-23 -11H23M-18 -15H18" stroke="var(--paper)" stroke-width="1.5"/>
</svg>`;
var gazette_default = {
  id: "gazette",
  name: "Gazette",
  says: "Your name tops the front page and your day makes the headline.",
  asks: ["lately", "photo", "deck"],
  style: { palette: "carbon", type: "dispatch", shape: "cut", space: "regular", paper: "fleck" },
  page(me) {
    const lead = me.days || me.own;
    return html`
<main>
<header>
${engraving}
<h1 class="${me.name.length > 13 ? "long" : "short"}">${me.name}</h1>
<div class="dateline">
<p>${me.words.gazette}</p>
${clock(me)}
</div>
</header>
<div class="fold">
${(lead || me.photo || me.lately.length > 0) && html`<div class="cover">
${lead && html`<article>
<p class="headline${lead.length > 120 ? " long" : ""}">${lead}</p>
${me.days && me.own && html`<p class="subhead">${me.own}</p>`}
</article>`}
${me.photo && html`<figure>
${photo(me)}
${me.alt && html`<figcaption>${me.alt}</figcaption>`}
</figure>`}
${me.lately.length > 0 && html`<section>
<h2>${me.words.lately}</h2>
${list(me.lately, "lately")}
</section>`}
</div>`}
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
main { max-inline-size: 76rem; margin-inline: auto; padding: min(var(--gap), 4%) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { text-align: center; }
svg { display: block; inline-size: clamp(6rem, 14cqi, 10rem); margin-inline: auto; color: var(--accent); }
h1 { font-size: min(clamp(3.25rem, 16cqi, 10rem), 24cqi); line-height: 1.05; font-weight: 700; letter-spacing: min(var(--display-track), -.055em); }
h1.long { font-size: clamp(2.2rem, 7cqi, 5rem); }
.dateline, footer, .find { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1.5rem; }
.dateline, h2, figcaption, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.dateline { margin-block-start: var(--row); padding-block: .45rem; justify-content: center; border-block-start: calc(.24rem + var(--rule)) double; border-block-end: var(--rule) solid; text-transform: uppercase; }
.dateline:has(.clock) { justify-content: space-between; }
.dateline p:first-child { letter-spacing: .16em; }
.fold { transform-origin: center top; animation: unfold .48s cubic-bezier(.18,.68,.28,1); }
@keyframes unfold { from { transform: perspective(90rem) rotateX(-23deg); opacity: .4; } }
.cover, .deck { display: flex; margin: 0; padding-block: calc(var(--gap) * .65); border-block-end: var(--rule) solid; }
.cover > *, .deck > div { flex: 1; min-inline-size: 0; padding-inline: 2.1%; }
.cover > :first-child, .deck > :first-child { padding-inline-start: 0; }
.cover > :last-child, .deck > :last-child { padding-inline-end: 0; }
.cover > * + *, .deck > div + div { border-inline-start: var(--rule) solid var(--line); }
.cover article { flex: 2.1; }
.headline { font: 600 clamp(2rem, 4.65cqi, 3.75rem)/1.04 var(--display); letter-spacing: var(--display-track); text-wrap: balance; }
.headline.long { font-size: 1.65em; line-height: 1.18; }
article:only-child { text-align: center; padding-block: var(--gap); }
article:only-child .headline:not(.long) { font-size: clamp(2.1rem, 7cqi, 5.25rem); }
.subhead { margin-block-start: 1rem; font-style: italic; line-height: 1.25; }
.cover figure { flex: 1.3; }
.me { inline-size: 100%; max-block-size: 28rem; object-fit: contain; filter: grayscale(1) contrast(1.12); border-radius: var(--corner); }
figcaption { color: var(--soft); margin-block-start: .4rem; }
h2 { text-align: center; text-transform: uppercase; letter-spacing: .09em; color: var(--accent); }
section h2 { padding-block: .5rem; border-block: var(--rule) solid; }
li { padding-block: var(--row); font-weight: 600; line-height: 1.25; }
li + li { border-block-start: var(--rule) solid var(--line); }
.deck > div { font-size: .95em; line-height: 1.35; }
.deck dt { font-weight: 700; color: var(--ink); }
footer { padding-block: var(--row); border-block-end: calc(.24rem + var(--rule)) double; }
footer h2 { border: calc(.24rem + var(--rule)) double; padding: .5rem .75rem; }
.ask { flex: 1 1 18rem; line-height: 1.25; font-style: italic; }
.find { margin-inline-start: auto; gap: 0 1rem; }
.find a { max-inline-size: 100%; }
@container (max-width: 51rem) {
  .cover, .deck { flex-wrap: wrap; }
  .cover section { flex-basis: 100%; border: 0; padding: 0; }
  .cover section:not(:first-child) { margin-block-start: 1.25rem; }
  .cover figure { padding-inline-end: 0; }
  .find { margin-inline-start: 0; }
}
@container (max-width: 34rem) {
  .cover, .deck { display: block; }
  .cover > *, .deck > div { padding: 0; }
  .cover > * + *, .deck > div + div { border: 0; margin-block-start: 1rem; }
  .deck > div + div { padding-block-start: var(--row); border-block-start: var(--rule) solid var(--line); }
  .dateline:has(.clock) { justify-content: center; }
  .me { max-block-size: none; }
}
@media print {
  main { padding: 0; font-size: 1rem; }
  h1 { font-size: min(5rem, 24cqi); }
  .fold { animation: none; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/directory.js
var year = (s) => s.match(/\d{4}/g)?.at(-1) ?? "";
var pad = (n2) => String(n2).padStart(2, "0");
function gather(me) {
  const rows2 = [];
  const add = (kind, r, when2, note) => rows2.push({
    kind,
    label: me.words[kind],
    name: r.name || r.alt || me.words[kind],
    href: r.href,
    note,
    when: when2,
    order: Number(year(when2)),
    photo: r.photo,
    alt: r.alt
  });
  for (const r of me.work) add("work", r, r.year, [r.about, r.did, r.after].filter(Boolean).join(" "));
  for (const r of me.made) add("made", r, r.year, r.about);
  for (const r of me.writing) add("writing", r, year(r.date), r.text.join("\n\n"));
  for (const r of me.jobs) add("jobs", { name: [r.name, r.where].filter(Boolean).join(", ") }, r.years, r.better);
  return rows2.sort((a2, b) => b.order - a2.order);
}
var directory_default = {
  id: "index",
  name: "Index",
  says: "A numbered list of your work and writing sorts by year or kind.",
  asks: ["work", "made", "writing", "jobs", "photo", "deck"],
  style: { palette: "blueprint", type: "ledger", shape: "cut", space: "tight", paper: "plain" },
  live: ["index"],
  page(me) {
    const rows2 = gather(me), kinds = [...new Set(rows2.map((r) => r.kind))];
    const filters = ["all", ...kinds];
    return html`
<main>
<header>
<h1 class="${me.name.length > 20 ? "long" : "name"}">${me.name}</h1>
${photo(me)}
${rows2.length > 0 && (me.days || me.own) && html`<div class="bio">
${intro(me)}
</div>`}
</header>
${!rows2.length && [me.days, me.own].filter(Boolean).map((line, i) => html`<p class="row">
<span class="num">${pad(i + 1)}</span>
<span>${line}</span>
</p>
`)}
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
${rows2.map((r, i) => html`<li class="row" data-order="${i}" data-kind="${r.kind}">
<span class="num" aria-hidden="true">${pad(i + 1)}</span>
<div class="entry">
${r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`}
<h2>${named(r)}</h2>
${r.note && html`<p>${r.note}</p>`}
</div>
<span class="kind">${r.label}</span>
<span class="year">${r.when}</span>
</li>
`)}
</ol>`}
${(me.deck.length > 0 || me.ask || me.links.length > 0 || me.city) && html`<footer>
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { max-inline-size: 72rem; margin-inline: auto; padding: var(--gap) var(--gutter); container-type: inline-size; overflow-wrap: anywhere; }
header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 1rem; padding-block: var(--gap); border-block-start: .25rem solid var(--accent); border-block-end: var(--rule) solid var(--ink); }
h1 { font-size: min(5rem, var(--display-size) * 1.3); }
h1.long { font-size: clamp(1.7rem, 5cqi, 3rem); line-height: 1.12; }
.me { inline-size: min(19cqi, 5.5rem); aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); }
.bio { grid-column: 1 / -1; max-inline-size: 38rem; }
.bio p + p { color: var(--soft); margin-block-start: .375rem; }
.tools, .num, .kind, .year, .clock, dt, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; }
.tools:not([hidden]), .sort, .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.2rem; }
.filters { flex: 1 1 35rem; }
.tools { justify-content: space-between; padding-block: .45rem; border-block-end: var(--rule) solid var(--ink); }
.tools button { min-block-size: 2.75rem; min-inline-size: 2.75rem; overflow-wrap: anywhere; color: var(--soft); }
.filters button[aria-pressed=true] { color: var(--accent); }
.filters button[aria-pressed=true]::before { content: "● "; }
.sort button[aria-pressed=true] { color: var(--ink); text-decoration: underline var(--accent) .125rem; text-underline-offset: .4rem; }
select { display: none; }
.row:not([hidden]) { position: relative; display: grid; grid-template-columns: 2rem minmax(0, 1fr) fit-content(36%); align-items: baseline; gap: .3rem .5rem; padding-block: calc(var(--row) + .35rem); border-block-end: var(--rule) solid var(--line); break-inside: avoid; }
.num, .year, .clock, .entry p { color: var(--soft); }
.year { text-align: end; }
.kind { color: var(--accent); }
.entry { grid-column: 2 / -1; grid-row: 2; }
.entry img { float: inline-end; inline-size: min(22%, 4rem); margin-inline-start: .75rem; border-radius: var(--corner); }
h2 { font: 600 1em/1.35 var(--text); letter-spacing: var(--text-track); }
.entry p { white-space: pre-line; margin-block-start: .15rem; }
.entry a::after { content: ""; position: absolute; inset: 0; }
li::before { content: ""; position: absolute; inset-inline: 0; inset-block-end: calc(-1 * var(--rule)); block-size: .125rem; background: var(--accent); transform: scaleX(0); transform-origin: 0% 50%; transition: transform 160ms ease; }
li:dir(rtl)::before { transform-origin: 100% 50%; }
li:focus-within::before, li:hover::before { transform: scaleX(1); }
.tools button:hover { color: var(--accent); }
footer { margin-block-start: var(--gap); display: grid; gap: 1rem; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem; margin: 0; }
.ask { max-inline-size: 40rem; font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
@container (min-width: 46rem) {
  header { grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto; gap: 0 2rem; }
  .me { grid-column: 3; grid-row: 1; }
  .bio { grid-column: 2; grid-row: 1; }
  .row:not([hidden]) { grid-template-columns: 2.75rem minmax(0, 1fr) 19% 14%; gap: 1rem; }
  .entry { grid-column: 2; grid-row: 1; }
}
@container (max-width: 58rem) {
  .filters { display: none; }
  select { display: block; min-inline-size: 0; inline-size: 100%; min-block-size: 2.75rem; field-sizing: content; font: inherit; border: 0; color: var(--accent); background: var(--paper); }
  .sort { gap: 0 .75rem; }
  .tools:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
}
@container (max-width: 26rem) {
  .tools:not([hidden]) { display: flex; }
  .sort { inline-size: 100%; justify-content: space-between; }
}
@container (max-width: 16rem) {
  header { gap: .5rem; }
  h1, h1.long { font-size: 1.65rem; }
  .row:not([hidden]) { grid-template-columns: minmax(0, 1fr) fit-content(35%); }
  .num { display: none; }
  .entry { grid-column: 1 / -1; }
}
@media print {
  .tools:not([hidden]) { display: none; }
  .row[hidden] { display: grid; grid-template-columns: 2rem 1fr; padding-block: .75rem; }
  .num { display: none; }
  .row:not([hidden]), .row[hidden] { display: block; }
  .kind { margin-inline-end: 1rem; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/interview.js
var cls2 = (name) => name && html` class="${name}"`;
var step = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((word2) => [...word2].length));
  return longest > 20 ? "longest" : longest > 11 ? "long" : "";
};
var asked = (question, answer, name) => answer && html`<div${cls2(name)}>
<dt><bdi>${question}</bdi></dt>
<dd>${answer}</dd>
</div>
`;
var pulled = (deck2) => {
  const inside = html`<span class="said">${deck2[0].answer}</span> <span class="about">${deck2[0].label}</span>`;
  return deck2.length > 1 ? html`<button class="pull" type="button" data-pulls="${JSON.stringify(deck2.map((d) => [d.answer, d.label]))}">${inside}</button>` : html`<p class="pull">${inside}</p>`;
};
var interview_default = {
  id: "interview",
  name: "Interview",
  says: "Your answers as an interview, with the questions left in.",
  asks: ["deck", "made", "lately", "photo", "hellos"],
  style: { palette: "blueprint", type: "folio", shape: "cut", space: "regular", paper: "plain" },
  live: ["interview"],
  page: (me) => {
    const deck2 = me.deck.filter((d) => d.answer && d.label);
    const lift = deck2.filter((d) => [...d.answer].length <= 60);
    return html`
<main>
<header>
${photo(me)}
<div>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1${cls2(step(me.name))}>${me.name}</h1>
</div>
</header>
${(me.days || me.own) && html`<dl>
${asked(me.words.qdays, me.days, "first")}${asked(me.words.qown, me.own)}</dl>`}
${lift.length > 0 && pulled(lift)}
${(me.made.length > 0 || me.lately.length > 0 || deck2.length > 0 || me.ask) && html`<dl>
${asked(me.words.made, me.made.length > 0 && html`<ul>
${me.made.map((t) => html`<li><b>${named(t)}</b>${t.about && html` <span>${t.about}</span>`}</li>\n`)}</ul>`)}${asked(me.words.lately, me.lately.length > 0 && html`<ul>
${me.lately.map((l) => html`<li>${l}</li>\n`)}</ul>`)}${deck2.map((d) => asked(d.label, d.answer))}${asked(me.words.qask, me.ask, "last")}</dl>`}
${(me.links.length > 0 || me.city) && html`<footer>
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
/* Questions run down a narrow column on the left and the answers down a wide one beside it.
   --side is how wide the questions' column is */
main { --side: 13rem; inline-size: min(100% - 2 * var(--gutter), 58rem); margin-inline: auto; padding-block: clamp(2.5rem, 8vw, 6rem); }
header { display: flex; flex-wrap: wrap; align-items: end; gap: 1.25rem 2rem; padding-block-end: var(--gap); border-block-end: max(var(--rule), 2px) solid var(--ink); }
/* With a name and nothing else yet, there's nothing for the rule to sit above */
header:only-child { border: 0; }
header > div { flex: 1 1 14rem; min-inline-size: 0; }
.me { inline-size: clamp(6rem, 22vw, 9.5rem); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); }
.hi, dt, .about, .clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }

dl { margin: 0; }
dl > div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 2rem; padding-block: calc(var(--row) * 1.5); border-block-end: var(--rule) solid var(--line); }
dt { padding-block-start: 0.35em; color: var(--accent); }
dd { margin: 0; font-size: 1.15em; line-height: max(var(--text-lead), 1.4); }
/* The first answer is the opening of the piece, so it's the largest thing they say */
.first dd { font: var(--display-weight) clamp(1.5rem, 1.1rem + 1.9vw, 2.375rem)/1.15 var(--display); letter-spacing: calc(var(--display-track) / 2); }
.first dt { padding-block-start: 0.7em; }
.last dd { font-size: 1.35em; }
dd li + li { margin-block-start: 0.375rem; }
dd li span { color: var(--soft); }
dd li b { margin-inline-end: 0.375rem; font-weight: 600; }
dd li a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }

/* The line lifted out. It keeps the column the answers are in */
.pull { display: block; inline-size: 100%; padding-block: var(--gap); padding-inline-start: calc(var(--side) + 2rem); border-block-end: var(--rule) solid var(--line); color: var(--accent); text-align: start; }
.said { display: block; font: var(--display-weight) clamp(2rem, 1.2rem + 4vw, 4rem)/1.05 var(--display); letter-spacing: var(--display-track); text-wrap: balance; overflow-wrap: anywhere; }
.about { display: block; margin-block-start: 0.875rem; color: var(--soft); }
.pull span { transition: opacity 0.2s, translate 0.2s; }
/* The script fades one line out before it swaps in the next */
.pull.leaving span { opacity: 0; translate: 0 0.5rem; }

footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 2rem; padding-block-start: var(--row); padding-inline-start: calc(var(--side) + 2rem); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
.clock { color: var(--soft); }

/* On a narrow screen each question sits on top of its answer */
@media (max-width: 44rem) {
  dl > div { display: block; }
  dt, .first dt { padding-block: 0 0.375rem; }
  .pull, footer { padding-inline-start: 0; }
}
@media print {
  dl > div { break-inside: avoid; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`
};

// public/js/maker/templates/letter.js
var stamp = html`<svg class="stamp" aria-hidden="true" viewBox="0 0 205 152">
<g transform="translate(98 9) rotate(8 48 63)">
<rect width="95" height="125" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-dasharray="5 3"/>
<g fill="none" stroke="var(--paper)">
<rect x="4" y="4" width="87" height="117" stroke-width="1.3"/>
<path d="M8 29H87M8 101H87M10 111H38M57 111H85M44 111l4-4 4 4-4 4Z"/>
<circle cx="63" cy="54" r="15" fill="var(--paper)"/>
${Array.from({ length: 11 }, (_, i) => html`<path d="M8 ${67 + i * 3}q9 -3 19 0t19 0t20 0t21 0"/>\n`)}
<path d="M7 78L25 69 30 63 49 66 58 71 69 74 87 84V91H7Z" fill="currentColor"/>
<path d="M32 64L35 40H42L46 66Z M34 40V34L38 31L43 34V40Z" fill="var(--paper)"/>
<path d="M32 55L44 53M34 48L43 46M37 37H40" stroke="currentColor" stroke-width="3"/>
<path d="M12 47l5 2 5-4M18 39l4 2 4-3M76 37l3 2 5-3"/>
<path d="M31 9H64V24H31ZM31 9L48 19 64 9M31 24L42 16M64 24L54 16"/>
</g>
</g>
<g fill="none" stroke="var(--ink)" opacity=".78" transform="rotate(-9 85 80)">
${Array.from({ length: 5 }, (_, i) => html`<path d="M6 ${77 + i * 6}q15 -7 29 0t29 0t29 0t30 0" stroke-width="1.5"/>\n`)}
<circle cx="64" cy="87" r="42" stroke-width="2"/>
<circle cx="64" cy="87" r="37"/>
<path d="M34 86a30 30 0 0 1 60 0M41 106q23 23 46 0" stroke-dasharray="2 3" stroke-width="4"/>
</g>
</svg>`;
var sign = (me) => html`<button class="signature" type="button" aria-label="${me.words.replay}">
<svg viewBox="-2 -2 148 68" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
${me.signature.split(/(?=M)/).map((stroke) => html`<path d="${stroke}" pathLength="1"/>\n`)}
</svg>
</button>`;
var letter_default = {
  id: "letter",
  name: "Letter",
  says: "Your letter ends with a signature in type or your own handwriting.",
  asks: ["to", "letter", "bye", "signature", "ps"],
  style: { palette: "postmark", type: "dispatch", shape: "cut", space: "regular", paper: "fleck" },
  live: ["letter"],
  page(me) {
    const extra = (line) => line && !me.letter.includes(line);
    const body = [...[me.days, me.own].filter(extra), ...me.letter];
    if (extra(me.ask)) body.push(me.ask);
    const credit = me.to && me.signature && !me.full.includes(me.name) ? me.name : me.full;
    const signed2 = me.to && me.signature || me.full !== me.name;
    return html`
<main>
<header>
${clock(me)}
${stamp}
</header>
${me.to && html`<h1 class="${me.to.length > 35 ? "long" : "to"}">${me.words.dear.replace("{to}", () => me.to)}</h1>`}
${prose(body)}
<div class="closing">
${me.bye && html`<p>${me.bye}</p>`}
${me.signature && sign(me)}
${!me.to ? html`<h1>${me.name}</h1>` : !me.signature && html`<p class="signed">${me.name}</p>`}
</div>
${me.ps && html`<p class="ps"><i>${me.words.ps}</i> ${me.ps}</p>`}
${(me.links.length > 0 || signed2) && html`<footer>
${signed2 && html`<span>${credit}</span>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
main { max-inline-size: 35rem; margin-inline: auto; padding: var(--gap) var(--gutter); }
header, footer, .find { display: flex; justify-content: space-between; align-items: center; gap: 0 1rem; color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
header { margin-block-end: var(--gap); }
.stamp { inline-size: min(10.75rem, 48%); flex: none; margin-inline-start: auto; color: var(--accent); }
h1, .signed { color: var(--accent); font-style: italic; font-size: min(var(--display-size), 4.5rem); }
h1.long { font-size: min(2.75rem, var(--display-size)); }
main > p, .closing { line-height: max(1.4, var(--text-lead)); margin-block-start: calc(.55em + var(--row) / 2); }
.closing { break-inside: avoid; }
.signed { font-family: var(--display); font-size: 1.65em; }
.signature { display: block; inline-size: min(10rem, 100%); min-block-size: 2.75rem; color: var(--accent); }
.signature svg { display: block; inline-size: 100%; }
.signature + h1 { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.ps { font-size: .93em; }
.ps i { color: var(--accent); }
footer, .find { flex-wrap: wrap; overflow-wrap: anywhere; }
footer { border-block-start: var(--rule) solid var(--line); margin-block-start: var(--gap); padding-block-start: .6rem; }
.find { flex: auto; color: var(--accent); }
footer span + .find { flex: initial; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media print {
  main { padding: 0; font-size: 1.12rem; }
  header, footer { margin-block: 1rem; }
  .stamp { inline-size: 8.5rem; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/loom.js
function band(me) {
  const seed = [...me.name].reduce((s, ch) => (s * 37 + ch.codePointAt(0)) % 104729, 11);
  function pattern(n2) {
    const size2 = 18, paths2 = ["", "", ""];
    for (let y = 0; y < size2; y++) {
      for (let x = 0; x < size2; x++) {
        const a2 = 17 - x, b = 17 - y;
        const r = Math.max(a2, b), d = a2 + b;
        const spoke = Math.abs(a2 - b);
        const star = Math.min(2 * r + spoke, 2 * r + Math.min(a2, b));
        const ring = [star, d * 2, 3 * r - spoke][n2];
        let thread = ring < 8 ? 1 : ring < 13 ? 2 : ring < 23 ? 0 : ring < 28 ? 2 : 1;
        if (ring < 23 && ring > 14 && (spoke < 2 || !a2 || !b)) thread = 1;
        if (d > 23) thread = (d + seed + n2) % 5 < 2 ? 0 : 2;
        if (r === 17 && d < 22) thread = 0;
        if (ring < 4 || seed >> d % 13 & 1 && ring === 10) thread = 0;
        if (r > 9 && d < 22 && seed >> r - 10 & 1 && spoke < 5) thread = 2;
        paths2[thread] += "M" + x + " " + y + "h1v1h-1z";
      }
    }
    return html`<pattern id="cloth-${n2}" patternUnits="userSpaceOnUse" width="36" height="36">
<g id="quarter-${n2}">
${paths2.map((d, i) => html`<path fill="${["var(--ink)", "var(--accent)", "var(--paper)"][i]}" d="${d}"/>\n`)}
</g>
<use href="#quarter-${n2}" transform="translate(36 0) scale(-1 1)"/>
<use href="#quarter-${n2}" transform="translate(0 36) scale(1 -1)"/>
<use href="#quarter-${n2}" transform="translate(36 36) scale(-1 -1)"/>
</pattern>
`;
  }
  return html`<button type="button" aria-label="${me.words.weave}">
<svg viewBox="0 0 252 60" aria-hidden="true" shape-rendering="crispEdges">
<defs>
${[0, 1, 2].map(pattern)}
<pattern id="hem" patternUnits="userSpaceOnUse" width="8" height="8">
<path fill="var(--ink)" d="M0 3h1V2h1V1h1V0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0Z"/>
<path fill="var(--accent)" d="M3 2h2v1h1v2H5v1H3V5H2V3h1Z"/>
</pattern>
<pattern id="threads" patternUnits="userSpaceOnUse" width="1" height="1">
<path fill="var(--ink)" opacity=".2" d="M0 0h1v.25H0Z"/>
<path fill="var(--paper)" opacity=".26" d="M0 0h.25v1H0Z"/>
</pattern>
<g id="border">
<rect width="252" height="2" fill="var(--accent)"/>
<rect y="3" width="252" height="6" fill="url(#hem)"/>
<rect y="10" width="252" height="1" fill="var(--ink)"/>
</g>
</defs>
<use href="#border"/>
<use href="#border" transform="translate(0 60) scale(1 -1)"/>
<svg y="12" width="252" height="36">
<rect class="cloth" width="252" height="36" fill="url(#cloth-${seed % 3})"/>
</svg>
<rect width="252" height="60" fill="url(#threads)"/>
</svg>
</button>`;
}
var loom_default = {
  id: "loom",
  name: "Loom",
  says: "Your name sets the pattern on a woven hanging you can change.",
  asks: ["line"],
  style: { palette: "rosewood", type: "almanac", shape: "cut", space: "regular", paper: "plain" },
  live: ["loom"],
  page: (me) => html`
<main>
<div class="rod" aria-hidden="true"></div>
<article>
${band(me)}
<div class="label">
${me.line && html`<p class="line">${me.line}</p>`}
<h1 class="${me.name.length > 14 ? "long" : "name"}">${me.name}</h1>
${intro(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</div>
<div class="hem" aria-hidden="true"></div>
</article>
<svg class="fringe" viewBox="0 0 600 54" aria-hidden="true" stroke="currentColor" fill="none">
${Array.from({ length: 30 }, (_, i) => html`<g transform="translate(${i * 20 + 10} 0)">
<path d="M-7 0L0 11L7 0M-4 0L0 10L4 0M0 0V10"/>
<path d="M-3 9H3M-3 11H3M-3 13H3" stroke-width="2"/>
${Array.from({ length: 9 }, (_2, j) => html`<path d="M${(j - 4) / 2} 13q${i % 3 - 1} 15 ${j - 4} ${27 + (j * 17 + i * 5) % 9}"/>\n`)}
</g>
`)}
</svg>
</main>`,
  css: `
body { display: grid; min-block-size: 100svh; align-items: center; }
main { inline-size: min(100% - 2 * var(--gutter), 38rem); margin: var(--gap) auto; text-align: center; container-type: inline-size; }
.rod { block-size: .8rem; margin-inline: -4%; background: var(--ink); border-radius: .5rem; box-shadow: inset 0 .2rem var(--soft); }
article { margin-block-start: -.9rem; padding-block-start: 1.4rem; border-inline: var(--rule) dashed var(--line); background-color: var(--paper); background-image: repeating-linear-gradient(90deg, transparent 0 .15rem, color-mix(in srgb, var(--ink) 4%, transparent) .15rem .2rem); box-shadow: 0 1rem 2rem -.6rem color-mix(in srgb, var(--ink) 20%, transparent); }
button, svg { display: block; inline-size: 100%; }
button { min-block-size: 2.75rem; }
.label { padding: var(--gap) min(8%, var(--gap)); overflow-wrap: anywhere; }
h1 { font-size: clamp(2.75rem, 18cqi, 6.75rem); line-height: 1.07; }
h1.long { font-size: clamp(1.8rem, 9cqi, 3.5rem); }
.line, .find { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--accent); letter-spacing: .08em; }
.line { text-transform: uppercase; margin-block-end: var(--row); }
p { margin-inline: auto; max-inline-size: 34ch; line-height: max(1.35, var(--text-lead)); }
h1 + p, .find { margin-block-start: 1.25rem; }
p + p { margin-block-start: .5rem; }
.ask { font-style: italic; margin-block-start: 1.5rem; }
.find { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 1.25rem; }
.find a { max-inline-size: 100%; }
.hem { border-block: .25rem double var(--accent); block-size: 1.4rem; background: repeating-linear-gradient(115deg, var(--ink) 0 .2rem, transparent .2rem .4rem, var(--accent) .4rem .6rem, transparent .6rem .8rem) center / 100% 45% no-repeat; }
.fringe { color: var(--accent); }
@media print {
  body { display: block; }
  main { margin: 0 auto; max-inline-size: 30rem; }
  article { box-shadow: none; }
  .find a { display: block; }
}`
};

// public/js/maker/templates/notebook.js
var dated = (me, date) => {
  const when2 = /^\d{4}-\d\d-\d\d$/.test(date) ? /* @__PURE__ */ new Date(`${date}T12:00:00Z`) : NaN;
  if (isNaN(when2)) return date && html`<p class="date">${date}</p>`;
  return html`<p class="date"><time datetime="${date}">${when2.toLocaleDateString(me.lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></p>`;
};
var address = (href) => decodeURI(href).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
var step2 = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((word2) => [...word2].length));
  return longest > 20 ? "longest" : longest > 11 ? "long" : "";
};
var cls3 = (name) => name && html` class="${name}"`;
var entry = (me, w, i) => html`<article id="piece-${me.writing.length - i}">
${dated(me, w.date)}
${w.text.length > 0 && w.name ? html`<details${i === 0 && html` open`}>
<summary><h3>${w.name}</h3></summary>
${prose(w.text)}
${w.href && html`<p class="from"><a href="${w.href}">${address(w.href)}</a></p>`}
</details>` : html`${w.name && html`<h3>${w.href ? html`<a href="${w.href}">${w.name}</a>` : w.name}</h3>`}
${prose(w.text)}`}
</article>
`;
var notebook_default = {
  id: "notebook",
  name: "Notebook",
  says: "Your writing with its dates, read where it is, and a ribbon to keep the place.",
  asks: ["writing", "hellos", "lately", "deck", "photo"],
  style: { palette: "rosewood", type: "almanac", shape: "cut", space: "regular", paper: "plain" },
  live: ["notebook"],
  // Things made are left out here. In a notebook the writing is what was made
  page: (me) => html`
<main${cls3(!me.writing.length && "unwritten")}>
<header>
${me.hellos.length > 0 && html`<p class="hi">${hello(me)}</p>`}
<h1${cls3(step2(me.name))}>${me.name}</h1>
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</header>
${me.writing.length > 0 && html`<section class="writing">
<h2>${me.words.writing}</h2>
${me.writing.map((w, i) => entry(me, w, i))}</section>`}
${section(me.words.lately, list(me.lately), "lately")}
${deck(me)}
${(me.photo || me.ask || me.links.length > 0 || me.city) && html`<footer>
${photo(me)}
<div>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</div>
</footer>`}
</main>`,
  css: `
/* The page is one column of words beside a ruled margin. --margin is how wide the margin is,
   --inset is the room between the rule and the words */
main { --margin: 0rem; --inset: min(1.25rem, 5vw); position: relative; box-sizing: content-box; max-inline-size: calc(34em + var(--margin) + var(--inset)); min-block-size: 100vh; min-block-size: 100dvh; margin-inline: auto; padding-inline: min(var(--gutter), 5vw); }
main > * { margin-inline-start: calc(var(--margin) + var(--inset)); }
/* The rule, from the top of the page to the bottom */
main::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: calc(min(var(--gutter), 5vw) + var(--margin)); border-inline-start: var(--rule) solid var(--line); }
/* The ribbon. It hangs from the top until the script lays it beside a piece of writing, by setting --place */
main::after { content: ""; position: absolute; inset-block-start: 0; inset-inline-start: calc(min(var(--gutter), 5vw) + var(--margin) + var(--rule) / 2 - 0.375rem); inline-size: 0.75rem; block-size: 3.5rem; background: var(--accent); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 0.4375rem), 0 100%); translate: 0 var(--place, 0); transition: translate 0.5s cubic-bezier(0.2, 0.9, 0.25, 1), block-size 0.5s; }
main[style*="--place"]::after { block-size: 2.25rem; }

header { padding-block: clamp(4rem, 12vw, 7.5rem) var(--gap); }
.hi { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }
.days { margin-block-start: 1.25rem; font-size: 1.25em; line-height: max(var(--text-lead), 1.35); }
.own { margin-block-start: 0.5rem; color: var(--soft); }
/* Before there's any writing, the one sentence is the writing */
.unwritten .days { font: var(--display-weight) 1.6em/1.2 var(--display); letter-spacing: var(--display-track); }
.unwritten .own { margin-block-start: 1rem; }

h2 { margin-block-end: var(--row); color: var(--accent); }
section, .deck, footer { margin-block-end: var(--gap); }
article { padding-block: var(--row); border-block-start: var(--rule) solid var(--line); }
.date { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h3 { font: var(--display-weight) 1.5em/1.15 var(--display); letter-spacing: var(--display-track); }
h3 a { text-decoration-thickness: 1px; }
/* The title is what you press. The cross beside it turns when the piece is open */
summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-block-size: 2.75rem; padding-block: 0.25rem; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ""; flex: none; inline-size: 0.8125rem; block-size: 0.8125rem; color: var(--soft); background: linear-gradient(currentColor 0 0) center / 100% 1.5px no-repeat, linear-gradient(currentColor 0 0) center / 1.5px 100% no-repeat; transition: rotate 0.3s; }
details[open] > summary::after { rotate: 135deg; }
/* Long reading wants room between the lines, whatever the letters */
article p:not(.date) { margin-block-start: 0.75em; line-height: max(var(--text-lead), 1.5); }
article h3 + p:not(.date), summary + p { margin-block-start: 0.375em; }
article .from { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.from a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
/* Where the browser can, a piece opens smoothly */
@supports (interpolate-size: allow-keywords) {
  main { interpolate-size: allow-keywords; }
  details::details-content { block-size: 0; overflow: clip; transition: block-size 0.35s, content-visibility 0.35s allow-discrete; }
  details[open]::details-content { block-size: auto; }
}

.lately li { padding-block: 0.1875rem; }
.deck { display: grid; gap: var(--row); }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
footer { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; padding-block: var(--gap); border-block-start: var(--rule) solid var(--line); margin-block-end: 0; }
footer > div { flex: 1 1 14rem; min-inline-size: 0; }
.me { inline-size: 5.5rem; aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); }
.ask { font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
.clock { color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

/* With room to spare the dates move out into the margin, and stay in view while their piece is read */
@media (min-width: 52rem) {
  main { --margin: 11.5rem; --inset: 2rem; }
  article, .deck div { display: grid; grid-template-columns: calc(var(--margin) - 1.5rem) minmax(0, 1fr); column-gap: calc(var(--inset) + 1.5rem); margin-inline-start: calc(-1 * (var(--margin) + var(--inset))); }
  article > *, .deck dd { grid-column: 2; }
  .deck dt { grid-column: 1; padding-block-start: 0.25em; text-align: end; }
  article > .date { grid-column: 1; grid-row: 1 / span 9; align-self: start; position: sticky; inset-block-start: 1rem; padding-block-start: 0.875rem; text-align: end; }
}
@media print {
  main { min-block-size: 0; }
  main::after, summary::after { display: none; }
  details::details-content { content-visibility: visible; block-size: auto; }
  article { break-inside: avoid-page; }
  .from a::after { content: none; }
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
}`
};

// public/js/maker/templates/now.js
var when = (me) => me.updated ? /* @__PURE__ */ new Date(`${me.updated}T12:00:00Z`) : null;
var say = (me, parts) => when(me).toLocaleDateString(me.lang, { ...parts, timeZone: "UTC" });
var updated = (me) => {
  const [before, after = ""] = me.words.updated.split("{date}");
  return html`<p>${before}<time datetime="${me.updated}">${say(me, { day: "numeric", month: "long", year: "numeric" })}</time>${after}</p>`;
};
var cls4 = (name) => name && html` class="${name}"`;
var step3 = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((word2) => [...word2].length));
  return longest > 20 ? "longest" : longest > 11 ? "long" : "";
};
var now_default = {
  id: "now",
  name: "Now",
  says: "What you’re up to this month, and what you’re saying no to.",
  asks: ["lately", "no", "updated", "hellos"],
  style: { palette: "pollen", type: "signal", shape: "cut", space: "regular", paper: "plain" },
  live: ["now"],
  // Things made, photos and the deck are left out. This page is only about this month
  page: (me) => html`
<main${cls4(when(me) && "dated")}>
<header>
<h1${cls4(step3(me.name))}>${hello(me)} ${me.name}</h1>
${when(me) && html`<p class="month"><time datetime="${me.updated.slice(0, 7)}">${say(me, { month: "long" })} <small>${say(me, { year: "numeric" })}</small></time></p>`}
${(when(me) || me.city) && html`<div class="facts">
${when(me) && updated(me)}
${clock(me)}
</div>`}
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
main { inline-size: min(100% - 2 * var(--gutter), 62rem); margin-inline: auto; padding-block: clamp(2rem, 7vw, 5rem); container-type: inline-size; }
h1.long { font-size: calc(var(--display-size) * 0.72); }
h1.longest { font-size: calc(var(--display-size) * 0.5); }
h1 .hello { margin-inline-end: 0.2em; }

/* With a date, the month is the headline and the name steps back to sit above it */
.dated h1 { font-size: clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem); line-height: 1.15; }
.dated h1.longest { font-size: 1.25rem; }
/* The month is as large as the page lets it be. 16cqi is about a sixth of the page's width for each letter's height */
.month { margin-block: 0.05em 0; margin-inline-start: -0.04em; color: var(--accent); font: var(--display-weight) min(16cqi, calc(var(--display-size) * 2.4))/0.95 var(--display); letter-spacing: var(--display-track); overflow-wrap: anywhere; }
.month small { font: var(--small-weight) var(--small-size)/1 var(--small); letter-spacing: var(--small-track); color: var(--soft); white-space: nowrap; }
header { padding-block-end: 1.25rem; border-block-end: max(var(--rule), 2px) solid var(--ink); }
header:has(.facts) { padding: 0; border: 0; }
.facts { display: flex; flex-wrap: wrap; gap: 0.25rem 2rem; margin-block-start: 1.25rem; padding-block-start: 0.875rem; border-block-start: max(var(--rule), 2px) solid var(--ink); color: var(--soft); font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }

.intro { max-inline-size: 36rem; margin-block-start: var(--gap); font-size: 1.3em; line-height: max(var(--text-lead), 1.3); }
.intro p + p { margin-block-start: 0.5rem; color: var(--soft); font-size: 0.8em; line-height: max(var(--text-lead), 1.4); }
.lists { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: var(--gap) 3rem; margin-block-start: var(--gap); }
h2 { margin-block-end: 0.5rem; padding-block-end: 0.5rem; border-block-end: var(--rule) solid var(--line); color: var(--accent); }
.lists li { padding-block: calc(var(--row) / 2); font-size: 1.1em; }

/* What they're saying no to is crossed out. The line is drawn as a background so the script can draw it across */
.no li { color: var(--soft); }
.no span { background: linear-gradient(var(--accent) 0 0) no-repeat 0 56% / 100% max(0.08em, 2px); }
.no li:not(.undrawn) span { transition: background-size 0.5s cubic-bezier(0.6, 0, 0.3, 1); }
[dir="rtl"] .no span { background-position-x: 100%; }
.no .undrawn span { background-size: 0 max(0.08em, 2px); }

footer { margin-block-start: var(--gap); }
.ask { max-inline-size: 36rem; font-size: 1.3em; line-height: max(var(--text-lead), 1.3); }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-block-start: 0.5rem; }

@media print {
  /* One link to a line, so each address has room to be written out after its name */
  .find { display: block; }
  .find a { display: block; min-block-size: 0; }
  .no span { background: none; text-decoration: line-through; }
}`
};

// public/js/maker/templates/poster.js
var repeat = (n2, draw) => Array.from({ length: n2 }, (_, i) => html`<g transform="rotate(${360 * i / n2})">
${draw(i)}
</g>
`);
var art = {
  wheel: html`<circle r="233" stroke-width="28"/>
<circle r="215" stroke-width="3"/>
${repeat(32, (i) => html`<path d="M0 -215L${i % 2 ? 31 : -31} -9" stroke-width="2"/>
<path d="M0 -215L${i % 2 ? 1.8 : -1.8} -201" stroke-width="5"/>`)}
<path d="M0 -213V-182" stroke-width="6" transform="rotate(30)"/>
<circle r="33" fill="currentColor"/>
<circle r="21" stroke="var(--paper)" stroke-width="2"/>
<circle r="6" fill="var(--paper)"/>
${repeat(16, () => html`<circle cy="-28" r="2.3" fill="var(--paper)" stroke="none"/>`)}
<path stroke="var(--paper)" stroke-width="11" d="M-233 0A233 233 0 0 1 -217 -85"/>`,
  flower: html`${repeat(12, () => html`<path fill="currentColor" d="M0 -34C-24 -97 -97 -244 0 -244S25 -100 0 -34Z"/>`)}
<circle r="75" fill="var(--paper)" stroke-width="9"/>
${repeat(18, () => html`<circle cy="-53" r="5" fill="currentColor"/>`)}
<circle r="35" fill="currentColor"/>`,
  record: html`<circle r="244" fill="currentColor"/>
${Array.from({ length: 18 }, (_, i) => html`<circle r="${103 + i * 7.5}" stroke="var(--paper)" stroke-width="${i % 5 ? 1 : 3}"/>\n`)}
<circle r="86" fill="var(--paper)"/>
<path d="M-60 -20A64 64 0 0 1 60 -20Z" fill="currentColor"/>
<path d="M-40 30H40M-30 40H30" stroke-width="5"/>
<circle r="8" fill="currentColor"/>`,
  orbit: html`${repeat(3, () => html`<ellipse rx="86" ry="239" stroke-width="11"/>
<circle cy="-238" r="12" fill="currentColor"/>`)}
<circle r="55" fill="currentColor"/>`,
  orange: html`<circle r="235" stroke-width="23"/>
${repeat(9, () => html`<path fill="currentColor" d="M-6 -32L-62 -182Q-70 -210 -36 -213Q0 -218 36 -213Q70 -210 62 -182L6 -32Q0 -18 -6 -32"/>
<path fill="var(--paper)" d="M10 -102Q-15 -145 7 -144Q22 -138 10 -102Z"/>`)}`,
  aperture: html`<circle r="244" fill="currentColor"/>
${repeat(6, () => html`<path d="M-237 -77H45" stroke="var(--paper)" stroke-width="9"/>`)}
<path d="M-45 -77H45L90 0 45 77H-45L-90 0Z" fill="var(--paper)" stroke="none"/>`
};
function emblem(me) {
  const [first] = new Intl.Segmenter(me.lang).segment(me.name);
  return html`<button type="button" class="emblem" aria-label="${me.words.turn}">
<svg viewBox="-250 -250 500 500" aria-hidden="true" fill="none" stroke="currentColor">
<g class="turn">
${art[me.emblem] ?? html`${repeat(36, (i) => html`<path d="M-8 -183L-17 -${i % 3 ? 232 : 248}H17L8 -183Z" fill="currentColor"/>`)}
<circle r="165" stroke-width="7"/>`}
</g>
${!me.emblem && html`<text x="0" y="64" text-anchor="middle" fill="currentColor" stroke="none" font-size="202">${first?.segment}</text>`}
</svg>
</button>`;
}
var poster_default = {
  id: "poster",
  name: "Poster",
  says: "Your name fills a poster beside an emblem that spins.",
  asks: ["line", "emblem"],
  style: { palette: "tomato", type: "broadside", shape: "block", space: "regular", paper: "plain" },
  live: ["poster"],
  page: (me) => html`
<main>
<header>
${me.line && html`<span>${me.line}</span>`}
${me.city && html`<span>${me.city}</span>`}
</header>
<div class="bill">
<div>
<h1 class="${me.name.length > 20 ? "long" : "name"}">${me.name}</h1>
${intro(me)}
</div>
${emblem(me)}
</div>
<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>
</main>`,
  css: `
main { max-inline-size: 86rem; margin-inline: auto; min-block-size: 100svh; padding: var(--gutter) max(var(--gutter), 4.5%); display: grid; grid-template-rows: auto 1fr auto; container-type: inline-size; }
header, footer, .find { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; align-items: center; justify-content: space-between; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); overflow-wrap: anywhere; }
header, footer { text-transform: uppercase; }
header { border-block-end: var(--rule) solid var(--accent); }
header:has(span) { padding-block-end: var(--row); }
header span + span, .find { margin-inline-start: auto; }
footer { border-block-start: var(--rule) solid var(--accent); }
footer:has(*) { padding-block-start: .5rem; }
footer p { max-inline-size: 38em; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
.bill { display: grid; grid-template-columns: minmax(0, .89fr) minmax(0, 1.11fr); align-items: center; gap: 2rem; padding-block: var(--gap); }
h1 { font-size: clamp(2rem, max(var(--display-size), 13cqi), 10.5rem); }
h1.long { font-size: min(4.5rem, var(--display-size)); }
.bill p { margin-block-start: var(--gap); max-inline-size: 22em; }
.bill p + p { margin-block-start: var(--row); }
.emblem { inline-size: 100%; color: var(--accent); border-radius: 50%; }
svg { display: block; inline-size: 100%; }
text { font-family: var(--display); font-weight: var(--display-weight); letter-spacing: 0; }
.turn { transform-box: fill-box; transform-origin: center; transition: rotate 1.35s cubic-bezier(.22,.65,.18,1); }
@container (max-width: 43rem) {
  .bill { grid-template-columns: minmax(0, 1fr); padding-block: min(var(--gap), 2rem); }
  h1 { font-size: min(9rem, max(2.75rem, 23cqi)); }
  h1.long { font-size: clamp(1.7rem, 12cqi, 3.5rem); }
  .bill p { margin-block-start: 1rem; }
  .emblem { max-inline-size: 24rem; justify-self: center; }
  .find { margin-inline-start: 0; }
}
@media print {
  main { min-block-size: auto; }
  .bill { grid-template-columns: 1fr 1fr; }
  h1 { font-size: 4rem; }
  .find a { display: block; text-transform: none; }
}`
};

// public/js/maker/templates/resume.js
var address2 = (href) => decodeURI(href).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
var spelled = (name, href) => /^https?:/.test(href) && address2(href) !== name ? html`<span class="called">${name}</span><span class="spelled">${address2(href)}</span>` : name;
var linked = (r) => r.href ? html`<a href="${r.href}">${r.name}</a> <span class="spelled">${address2(r.href)}</span>` : r.name;
var lines2 = (me) => {
  const wraps = (text, wide2 = 85) => Math.ceil([...text].length / wide2);
  return 6 + wraps(me.days) + wraps(me.own) + wraps(me.ask) + [me.jobs, me.school, me.made, me.deck].filter((all) => all.length).length * 2.5 + me.jobs.reduce((n2, j) => n2 + 1.6 + wraps(j.better), 0) + me.school.length * 1.2 + me.made.reduce((n2, t) => n2 + 1.3 + wraps(t.about), 0) + me.deck.reduce((n2, d) => n2 + 0.3 + wraps(d.answer), 0);
};
var fit = (me) => lines2(me) < 38 ? "roomy" : lines2(me) > 43 ? "tight" : "";
var step4 = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((word2) => [...word2].length));
  return longest > 20 ? "longest" : longest > 11 ? "long" : "";
};
var cls5 = (name) => name && html` class="${name}"`;
var part = (title, inside) => html`<section>
<h2>${title}</h2>
${inside}
</section>`;
var resume_default = {
  id: "resume",
  name: "Résumé",
  says: "A résumé that reads quickly on a screen and prints as a clean sheet.",
  asks: ["jobs", "school", "made", "deck", "line", "photo"],
  style: { palette: "carbon", type: "daily", shape: "cut", space: "tight", paper: "plain" },
  live: ["resume"],
  // No hello and no clock. A résumé is read by strangers in a hurry, and on paper a clock would be wrong
  page: (me) => html`
<main${cls5(fit(me))}>
<header>
${photo(me)}
<div class="who">
<h1${cls5(step4(me.full))}>${me.full}</h1>
${me.line && html`<p class="line">${me.line}</p>`}
</div>
${(me.city || me.links.length > 0) && html`<ul class="reach">
${me.city && html`<li>${me.city}</li>`}
${me.links.map((l) => html`<li><a href="${l.href}"${l.kind === "web" && html` rel="me"`}>${spelled(l.name, l.href)}</a></li>\n`)}</ul>`}
<button class="print" type="button" data-print hidden>${me.words.print}</button>
</header>
${me.days && html`<p class="days">${me.days}</p>`}
${me.jobs.length > 0 && part(me.words.jobs, html`<ol>
${me.jobs.map((j) => html`<li>
${j.years && html`<p class="when">${j.years}</p>`}
<div>
<h3>${j.name}</h3>
${j.where && html`<p class="where">${j.where}</p>`}
${j.better && html`<p>${j.better}</p>`}
</div>
</li>
`)}</ol>`)}
${me.school.length > 0 && part(me.words.school, html`<ul>
${me.school.map((s) => html`<li>${s}</li>\n`)}</ul>`)}
${me.made.length > 0 && part(me.words.made, html`<ul>
${me.made.map((t) => html`<li>
${t.year && html`<p class="when">${t.year}</p>`}
<div>
<h3>${linked(t)}</h3>
${t.about && html`<p>${t.about}</p>`}
</div>
</li>
`)}</ul>`)}
${(me.deck.length > 0 || me.own || me.ask) && html`<footer>
${me.deck.length > 0 && html`<dl>
${me.deck.map((d) => html`<div>
<dt>${d.label}</dt>
<dd>${d.answer}</dd>
</div>
`)}</dl>`}
${me.own && html`<p class="own">${me.own}</p>`}
${me.ask && html`<p class="ask">${me.ask}</p>`}
</footer>`}
</main>`,
  css: `
/* One sheet. --side is the column that holds the years, and everything else lines up beside it.
   The sheet keeps the shape of a page so nothing jumps when it turns to paper */
main { --side: 9.5rem; box-sizing: content-box; max-inline-size: 42rem; aspect-ratio: 210 / 297; margin: clamp(0rem, 4vw, 3rem) auto; padding: clamp(1.75rem, 6vw, 4rem) clamp(var(--gutter), 6vw, 4rem); line-height: max(var(--text-lead), 1.4); transition: scale 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.3s, box-shadow 0.3s, color 0.3s; }

header { display: grid; grid-template: "me who print" auto "reach reach reach" auto / auto minmax(0, 1fr) auto; align-items: center; row-gap: var(--row); padding-block-end: var(--row); border-block-end: max(var(--rule), 2px) solid var(--ink); }
.who { grid-area: who; }
/* A name on a résumé is a heading, not a poster, so it stops growing sooner than on other pages */
h1 { font-size: min(var(--display-size), clamp(2rem, 1.25rem + 3.5vw, 3.5rem), 15vw); }
h1.long { font-size: clamp(1.5rem, 1rem + 2.5vw, 2.5rem); }
h1.longest { font-size: clamp(1.25rem, 0.9rem + 1.5vw, 1.75rem); }
.line { margin-block-start: 0.375rem; color: var(--soft); font-size: 1.15em; }
.me { grid-area: me; margin-inline-end: min(1.25rem, 5vw); inline-size: min(clamp(4rem, 14vw, 5.5rem), 20vw); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); }
.reach, .print, h2, .when, dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
.reach { grid-area: reach; display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; }
.reach li { display: flex; align-items: center; min-block-size: 2.75rem; }
.reach a { display: inline-flex; align-items: center; min-block-size: 2.75rem; }
.spelled { display: none; }
.print { grid-area: print; align-self: start; margin-inline-start: 1.25rem; min-block-size: 2.75rem; padding-inline: 1rem; border: var(--rule) solid var(--line); border-radius: var(--corner); text-align: center; }

.days { margin-block: var(--gap); font-size: 1.2em; }
section, footer { margin-block-start: var(--gap); }
h2 { padding-block: 0.5rem; color: var(--accent); }
section li, footer dl div { padding-block: var(--row); border-block-start: var(--rule) solid var(--line); }
section li:has(.when), section li:has(div) { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 1rem; }
section li > div { grid-column: 2; }
.when, dt { padding-block-start: 0.2em; color: var(--soft); }
h3 { display: inline; margin-inline-end: 0.75rem; font-weight: 600; }
h3 a { font-weight: inherit; }
.where { display: inline-block; color: var(--soft); }
section li p:not(.when, .where) { margin-block-start: 0.125rem; }

footer dl { margin: 0; }
footer dl div { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); column-gap: 1rem; }
dd { margin: 0; }
.own, .ask { margin-block-start: var(--row); margin-inline-start: calc(var(--side) + 1rem); }
.own { color: var(--soft); }

/* On a narrow screen the years go above what they belong to, and the button moves under the links */
@media (max-width: 36rem) {
  main { --side: 0rem; }
  header { grid-template: "me who" auto "reach reach" auto "print print" auto / auto minmax(0, 1fr); }
  .print { justify-self: start; margin-inline-start: 0; }
  section li:has(.when), section li:has(div), footer dl div { display: block; }
  .own, .ask { margin-inline-start: 0; }
}

/* For a moment before it prints, the page turns into the sheet it's about to be: white, whatever the colors */
main.sheet { color-scheme: light; scale: 0.94; background-color: #fff; color: var(--ink); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ink) 12%, transparent), 0 1.5rem 3.5rem -1rem color-mix(in srgb, var(--ink) 30%, transparent); }
main.sheet .print { visibility: hidden; }

@page { margin: 16mm 18mm; }
@media print {
  /* Sizes for paper are in points. Change these three to make the whole sheet larger or smaller */
  main { --side: 30mm; max-inline-size: none; aspect-ratio: auto; margin: 0; padding: 0; font-size: 10pt; line-height: 1.35; }
  main.roomy { font-size: 11pt; }
  main.tight { font-size: 9pt; }
  header { row-gap: 0.5em; padding-block-end: 0.5em; }
  h1 { font-size: 2.4em; }
  .line { margin-block-start: 0.1em; font-size: 1.1em; }
  .me { inline-size: 18mm; }
  .reach, h2, .when, dt { font-size: 0.82em; }
  .reach { gap: 0 1.5em; }
  .reach li, .reach a { min-block-size: 0; }
  .print, .called { display: none; }
  .spelled { display: inline; }
  h3 .spelled { margin-inline-start: 0.5em; color: var(--soft); font-weight: 400; }
  a { text-decoration: none; }
  .days { margin-block: 1em 0; font-size: 1.15em; }
  section, footer { margin-block-start: 1.1em; }
  h2 { padding-block: 0.3em; break-after: avoid; }
  section li, footer dl div { padding-block: 0.4em; break-inside: avoid; }
  .own, .ask { margin-block-start: 0.5em; }
}`
};

// public/js/maker/templates/scrapbook.js
var cls6 = (name) => name && html` class="${name}"`;
var print = (p, name) => html`<figure${cls6(name)}>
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
var marks = [
  "M2 20L12 4L22 20ZM12 5V20M6 14H18",
  "M12 7C5 6 9 10 4 15C-3 25 26 25 20 15C15 10 18 8 12 7ZM12 7Q11 1 17 1M12 6Q4 6 4 1Q10 0 12 6Z",
  "M2 2H22V22H2ZM12 2V22M2 12H22M2 7H12M17 12V22",
  "M12 22V2M12 11Q2 11 2 3Q11 3 12 11M12 18Q22 18 22 10Q13 10 12 18",
  "M12 1V23M1 12H23M4 4L20 20M4 20L20 4M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16",
  "M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M12 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12",
  "M2 20H22M2 16H22M2 12Q12 -5 22 12Z",
  "M12 2L22 12L12 22L2 12ZM12 8L16 12L12 16L8 12Z"
];
var number = (n2) => String(n2).padStart(2, "0");
var shelves = (me) => Array.from({ length: Math.ceil(me.loves.length / 8) }, (_, row3) => {
  const start = row3 * 8, books = me.loves.slice(start, start + 8);
  const stack = books.some((b) => b.name.length > 28 || b.year.length > 6);
  return html`<section class="${stack ? "stack" : "row"}" aria-label="${me.words.loves} ${row3 + 1}">
<div class="books">
${books.map((book, i) => html`<button type="button" aria-controls="note-${start + i}" aria-expanded="${i === 0}">
<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
<path d="${marks[i]}"/>
</svg>
<span>${book.name}</span>
${book.year && html`<small>${book.year}</small>`}
</button>
`)}
</div>
<div aria-live="polite">
${books.map((book, i) => html`<article id="note-${start + i}">
<div>
<small>${number(start + i + 1)} / ${number(me.loves.length)}${book.year && html`<span> · ${book.year}</span>`}</small>
<h2>${named(book)}</h2>
</div>
${book.why && html`<p>${book.why}</p>`}
</article>
`)}
</div>
</section>
`;
});
var plate2 = html`<svg viewBox="0 0 144 82" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
<path d="M8 50Q36 41 72 63Q108 41 136 50V72Q107 65 72 79Q37 65 8 72ZM72 62V79"/>
<path d="M14 49V38Q53 36 72 62Q91 36 130 38V49M25 38V25Q55 26 72 60Q89 26 119 25V38"/>
<path d="${marks[3]}" transform="translate(47 -2) scale(2.1)" stroke-width="1"/>
</svg>`;
var shelf_default = {
  id: "shelf",
  name: "Shelf",
  says: "Each book on your shelf opens to a note about something you love.",
  asks: ["loves"],
  style: { palette: "bindery", type: "almanac", shape: "soft", space: "regular", paper: "fleck" },
  live: ["shelf"],
  page: (me) => html`
<main>
<header class="${me.loves.length ? "owner" : "plate"}">
${!me.loves.length && plate2}
<h1 class="${me.name.length > 20 ? "long" : "name"}">${me.name}</h1>
${(me.days || me.own) && html`<div>
${intro(me)}
</div>`}
</header>
${shelves(me)}
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`,
  css: `
main { max-inline-size: 56rem; padding: var(--gap) var(--gutter); margin-inline: auto; container-type: inline-size; }
.owner, footer, .find { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--row) 2rem; }
header div { max-inline-size: 23rem; line-height: 1.4; }
header p + p { margin-block-start: .4em; }
h1 { font-size: min(5rem, 20vw, var(--display-size)); }
h1.long { font-size: min(3.25rem, var(--display-size)); }
h1::after { content: "."; color: var(--accent); }
.plate { display: grid; justify-items: center; text-align: center; max-inline-size: 33rem; margin: var(--gap) auto; padding: var(--gap) var(--gutter); gap: var(--gap); border: calc(.25rem + var(--rule)) double var(--accent); border-radius: var(--corner); }
.plate svg { inline-size: min(100%, 8rem); color: var(--accent); }
.stack { max-inline-size: 41rem; margin-inline: auto; }
section { container-type: inline-size; margin-block-start: calc(var(--gap) + 1.5rem); }
.books { display: none; align-items: end; justify-content: center; border-block-end: .45rem solid var(--ink); gap: .18rem; box-shadow: 0 .25rem var(--line); }
.ready .books { display: flex; }
button { --height: 16rem; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: .65rem; min-inline-size: 0; max-inline-size: 6.25rem; min-block-size: var(--height); padding: 1rem .25rem; overflow-wrap: anywhere; background: var(--ink); color: var(--paper); border-radius: var(--corner) var(--corner) 0 0; border-inline: .2rem double color-mix(in srgb, currentColor 35%, transparent); transition: translate .21s ease-out; }
button:nth-child(2n) { --height: 18rem; background: var(--accent); }
button:nth-child(3n) { --height: 17rem; background: var(--soft); }
button:nth-child(2), button:nth-child(7) { background: var(--paper); color: var(--ink); border: .22rem double var(--accent); }
button:nth-child(5n) { --height: 15rem; background: var(--ink); }
button:nth-child(6n) { --height: 19rem; background: var(--paper); color: var(--accent); border: .25rem double; }
button svg { inline-size: 1.55rem; flex: none; }
button span { writing-mode: vertical-rl; writing-mode: sideways-rl; font: var(--text-weight) 1.32rem/1.35 var(--text); }
button:nth-child(even) span { font-style: italic; }
button:nth-child(3n) span { font: var(--small-weight) 1rem/1.25 var(--small); text-transform: uppercase; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--accent); overflow-wrap: anywhere; }
button small { color: inherit; padding-block-start: .5rem; border-block-start: .2rem double; }
button[aria-expanded=true] { translate: 0 -1.25rem; }
article { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: var(--row) 2rem; margin-block: var(--gap); break-inside: avoid; }
article h2 { margin-block-start: .4rem; font: italic var(--display-weight) min(2.5rem, var(--display-size))/1.1 var(--display); letter-spacing: var(--display-track); }
article a { display: inline-block; min-inline-size: 2.75rem; min-block-size: 2.75rem; }
footer { border-block-start: var(--rule) solid var(--line); padding-block-start: var(--row); }
.find { gap: 0 1.25rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media screen {
  .ready article:not(.open), .ready article small span { display: none; }
}
@container (max-width: 42rem) {
  section { margin-block-start: 2rem; }
  article { grid-template-columns: minmax(0, 1fr); margin-block: 1.5rem; }

  .books { flex-direction: column; align-items: start; }
  .books button { flex: none; flex-direction: row; justify-content: start; min-block-size: 3rem; inline-size: calc(87% + var(--height) - 16rem); max-inline-size: calc(100% - 1rem); padding: .55rem .7rem; border-radius: var(--corner); }
  .books button span { writing-mode: horizontal-tb; font-size: 1rem; }
  button svg { inline-size: 1.25rem; }
  button small { flex: none; max-inline-size: 36%; padding: 0; border: none; margin-inline-start: auto; }
  button[aria-expanded=true] { translate: 1rem; }
  button:dir(rtl)[aria-expanded=true] { translate: -1rem; }
}
@container (max-width: 18rem) {
  .books button { flex-wrap: wrap; }
  button svg { display: none; }
}
@media print {
  .ready .books { display: none; }
  main { padding: 0; font-size: 1rem; }
  section { margin-block-start: 2rem; }
  article { margin-block: 1rem; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); }
  article h2 { font-size: 1.5rem; }
  h1 { font-size: min(3rem, 20vw); }
  .find a { display: block; }
}`
};

// public/js/maker/templates/sleeve.js
var fnv = (str2) => {
  let h = 2166136261;
  for (let i = 0; i < str2.length; i++) {
    h ^= str2.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 1;
};
var mulberry = (seed) => {
  let a2 = seed >>> 0;
  return () => {
    a2 |= 0;
    a2 = a2 + 1831565813 | 0;
    let t = Math.imul(a2 ^ a2 >>> 15, 1 | a2);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
var f = (v) => Number(v.toFixed(2));
var pad2 = (n2) => String(n2 + 1).padStart(2, "0");
function arcBand(cx, cy, r1, r2, a0, a1) {
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  const x0 = cx + Math.cos(a0) * r2, y0 = cy + Math.sin(a0) * r2;
  const x1 = cx + Math.cos(a1) * r2, y1 = cy + Math.sin(a1) * r2;
  const x2 = cx + Math.cos(a1) * r1, y2 = cy + Math.sin(a1) * r1;
  const x3 = cx + Math.cos(a0) * r1, y3 = cy + Math.sin(a0) * r1;
  return `M${f(x0)} ${f(y0)} A${f(r2)} ${f(r2)} 0 ${large} 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${f(r1)} ${f(r1)} 0 ${large} 0 ${f(x3)} ${f(y3)} Z`;
}
function artPlate(h, rand, seedText) {
  const X = 44, Y = 32, S = 512;
  const kind = h % 6;
  const parts = [];
  if (kind === 0) {
    const cx = rand() > 0.5 ? X + 116 + rand() * 52 : X + S - 116 - rand() * 52;
    const cy = rand() > 0.5 ? Y + 116 + rand() * 52 : Y + S - 116 - rand() * 52;
    const baseAngle = rand() * Math.PI * 2;
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-tint)"/>`);
    const tones = ["var(--s-ink)", "var(--s-paper)", "var(--s-mid)", "var(--s-ink)", "var(--s-accent)", "var(--s-paper)", "var(--s-deep)", "var(--s-ink)", "var(--s-mid)"];
    let r = 34;
    for (let i = 0; i < 9; i++) {
      const w = 22 + Math.floor(rand() * 24);
      const span = Math.PI * (0.72 + rand() * 0.92);
      const start = baseAngle + i * 0.36 + rand() * 0.35;
      parts.push(`<path d="${arcBand(cx, cy, r, r + w, start, start + span)}" fill="${tones[i % tones.length]}"/>`);
      r += w + 8 + Math.floor(rand() * 8);
    }
    for (let i = 0; i < 10; i++) {
      const a2 = baseAngle + i * Math.PI / 5;
      parts.push(`<line x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx + Math.cos(a2) * 680)}" y2="${f(cy + Math.sin(a2) * 680)}" stroke="var(--s-line)" stroke-width="0.9"/>`);
    }
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="16" fill="var(--s-accent)"/>`);
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="5" fill="var(--s-paper)"/>`);
  } else if (kind === 1) {
    const horizon = Y + 264 + Math.floor(rand() * 34);
    const sunX = X + 152 + rand() * 208;
    const sunY = horizon - 92 - rand() * 32;
    const sunR = 84 + Math.floor(rand() * 26);
    const shift = (rand() > 0.5 ? 1 : -1) * (36 + rand() * 26);
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${horizon - Y}" fill="var(--s-tint)"/>`);
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${Math.floor((horizon - Y) * 0.32)}" fill="var(--s-bg)" opacity="0.45"/>`);
    parts.push(`<rect x="${X}" y="${Y + Math.floor((horizon - Y) * 0.32)}" width="${S}" height="${Math.floor((horizon - Y) * 0.24)}" fill="var(--s-bg)" opacity="0.22"/>`);
    for (let i = 1; i <= 4; i++) {
      parts.push(`<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${f(sunR + i * 36)}" fill="none" stroke="var(--s-line)" stroke-width="0.85"/>`);
    }
    parts.push(`<circle cx="${f(sunX)}" cy="${f(sunY)}" r="${sunR}" fill="var(--s-ink)"/>`);
    parts.push(`<circle cx="${f(sunX + shift)}" cy="${f(sunY - 12)}" r="${f(sunR * 0.84)}" fill="var(--s-accent)"/>`);
    parts.push(`<rect x="${X}" y="${horizon}" width="${S}" height="${Y + S - horizon}" fill="var(--s-bg)"/>`);
    parts.push(`<line x1="${X}" y1="${horizon}" x2="${X + S}" y2="${horizon}" stroke="var(--s-ink)" stroke-width="2"/>`);
    const lines3 = 26;
    for (let i = 1; i <= lines3; i++) {
      const t = i / lines3;
      const ly = horizon + Math.pow(t, 1.85) * (Y + S - horizon - 6);
      const sw = f(0.9 + t * 2.1);
      const gap = (1 - t * 0.55) * (sunR * 0.72);
      const leftEnd = Math.max(X, sunX - gap);
      const rightStart = Math.min(X + S, sunX + gap);
      parts.push(`<line x1="${X}" y1="${f(ly)}" x2="${f(leftEnd)}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${sw}"/>`);
      parts.push(`<line x1="${f(rightStart)}" y1="${f(ly)}" x2="${X + S}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${sw}"/>`);
      if (i % 3 === 0) {
        parts.push(`<line x1="${f(leftEnd + 6)}" y1="${f(ly)}" x2="${f(rightStart - 6)}" y2="${f(ly)}" stroke="var(--s-accent)" stroke-width="${sw}"/>`);
      }
    }
  } else if (kind === 2) {
    const n2 = 4, cell = S / n2;
    const accRows = [0, 1, 2, 3].sort(() => rand() - 0.5).slice(0, 3);
    const accents = new Set(accRows.map((ry) => ry * n2 + Math.floor(rand() * n2)));
    for (let gy = 0; gy < n2; gy++) {
      for (let gx = 0; gx < n2; gx++) {
        const idx = gy * n2 + gx;
        const tx = X + gx * cell, ty = Y + gy * cell;
        const type = Math.floor(rand() * 6);
        const rot = Math.floor(rand() * 4);
        const isAcc = accents.has(idx);
        const bg = isAcc ? "var(--s-tint)" : idx % 3 === 0 ? "var(--s-bg)" : "var(--s-paper)";
        const fg = isAcc ? "var(--s-accent)" : rand() > 0.25 ? "var(--s-ink)" : "var(--s-deep)";
        parts.push(`<rect x="${f(tx)}" y="${f(ty)}" width="${f(cell)}" height="${f(cell)}" fill="${bg}" stroke="var(--s-line)" stroke-width="0.75"/>`);
        const cx = tx + cell / 2, cy = ty + cell / 2;
        const g = [];
        if (type === 0) {
          g.push(`<path d="M${f(tx)} ${f(ty)} L${f(tx + cell)} ${f(ty)} A${f(cell)} ${f(cell)} 0 0 1 ${f(tx)} ${f(ty + cell)} Z" fill="${fg}"/>`);
        } else if (type === 1) {
          g.push(`<path d="M${f(tx)} ${f(ty)} L${f(tx + cell)} ${f(ty)} L${f(tx)} ${f(ty + cell)} Z" fill="${fg}"/>`);
          g.push(`<circle cx="${f(tx + cell * 0.72)}" cy="${f(ty + cell * 0.72)}" r="${f(cell * 0.14)}" fill="var(--s-accent)"/>`);
        } else if (type === 2) {
          g.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cell * 0.37)}" fill="${fg}"/>`);
          g.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cell * 0.17)}" fill="${bg}"/>`);
        } else if (type === 3) {
          for (let b = 0; b < 5; b++) {
            const bx = tx + 16 + b * ((cell - 32) / 4);
            g.push(`<line x1="${f(bx)}" y1="${f(ty + 16)}" x2="${f(bx)}" y2="${f(ty + cell - 16)}" stroke="${fg}" stroke-width="4.5"/>`);
          }
        } else if (type === 4) {
          g.push(`<path d="M${f(tx)} ${f(ty + cell)} A${f(cell / 2)} ${f(cell / 2)} 0 0 1 ${f(tx + cell)} ${f(ty + cell)} Z" fill="${fg}"/>`);
          g.push(`<path d="M${f(tx)} ${f(ty)} A${f(cell / 2)} ${f(cell / 2)} 0 0 0 ${f(tx + cell)} ${f(ty)} Z" fill="var(--s-mid)"/>`);
        } else {
          g.push(`<rect x="${f(tx + cell * 0.22)}" y="${f(ty + cell * 0.22)}" width="${f(cell * 0.56)}" height="${f(cell * 0.56)}" fill="${fg}"/>`);
        }
        parts.push(`<g transform="rotate(${rot * 90} ${f(cx)} ${f(cy)})">${g.join("")}</g>`);
      }
    }
  } else if (kind === 3) {
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-bg)"/>`);
    for (let i = 1; i < 6; i++) {
      const gx = X + S * i / 6;
      parts.push(`<line x1="${f(gx)}" y1="${Y}" x2="${f(gx)}" y2="${Y + S}" stroke="var(--s-line)" stroke-width="0.7" stroke-dasharray="2 5"/>`);
    }
    const f1 = 1.6 + seedText.charCodeAt(0) % 5 * 0.45;
    const f2 = 3.1 + rand() * 2.4;
    const f3 = 5.4 + rand() * 3.2;
    const p1 = rand() * 6.28, p2 = rand() * 6.28, p3 = rand() * 6.28;
    const accentRow = 9 + Math.floor(rand() * 8);
    const ridges = 26;
    const steps = 64;
    for (let row3 = 0; row3 < ridges; row3++) {
      const baseY = Y + 92 + row3 * (S - 120) / (ridges - 1);
      const rowEnv = Math.sin((row3 + 1) / (ridges + 1) * Math.PI);
      const pts = [];
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = X + 18 + u * (S - 36);
        const bell = Math.pow(Math.sin(u * Math.PI), 2.1);
        const wave = Math.sin(u * Math.PI * f1 + p1 + row3 * 0.24) * 0.52 + Math.sin(u * Math.PI * f2 + p2 - row3 * 0.31) * 0.31 + Math.cos(u * Math.PI * f3 + p3 + row3 * 0.17) * 0.17;
        const amp = (32 + 44 * rowEnv) * bell * Math.max(0, 0.48 + wave * 0.65);
        pts.push(`${f(x)},${f(baseY - amp)}`);
      }
      const d = `M${X + 18},${f(baseY + 26)} L${pts.join(" L")} L${X + S - 18},${f(baseY + 26)} Z`;
      const isAcc = row3 === accentRow || row3 === accentRow + 1;
      parts.push(`<path d="${d}" fill="var(--s-bg)" stroke="none"/>`);
      parts.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="${isAcc ? "var(--s-accent)" : "var(--s-ink)"}" stroke-width="${isAcc ? "2.2" : "1.35"}" stroke-linejoin="round"/>`);
    }
    const orbX = X + 86 + rand() * (S - 172);
    parts.push(`<circle cx="${f(orbX)}" cy="${Y + 46}" r="14" fill="var(--s-accent)"/>`);
  } else if (kind === 4) {
    const flipX = rand() > 0.5;
    const flipY = rand() > 0.5;
    const vx = X + Math.round(S * (flipX ? 0.382 : 0.618));
    const hy = Y + Math.round(S * (flipY ? 0.382 : 0.618));
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-paper)"/>`);
    parts.push(`<rect x="${flipX ? X : vx}" y="${Y}" width="${flipX ? vx - X : X + S - vx}" height="${S}" fill="var(--s-tint)"/>`);
    const mx = flipX ? vx : X;
    const mw = flipX ? X + S - vx : vx - X;
    parts.push(`<rect x="${mx}" y="${flipY ? hy : Y}" width="${mw}" height="${flipY ? Y + S - hy : hy - Y}" fill="var(--s-ink)"/>`);
    const sr = 148 + Math.floor(rand() * 30);
    parts.push(`<path d="M${vx} ${hy - sr} A${sr} ${sr} 0 0 ${flipX ? 0 : 1} ${vx} ${hy + sr} Z" fill="var(--s-accent)"/>`);
    const sx = flipX ? X + 24 : vx + 24;
    const sy = flipY ? Y + 28 : hy + 28;
    const sw = (flipX ? vx - X : X + S - vx) - 48;
    for (let i = 0; i < 9; i++) {
      const ly = sy + i * 16;
      parts.push(`<line x1="${f(sx)}" y1="${f(ly)}" x2="${f(sx + sw)}" y2="${f(ly)}" stroke="var(--s-ink)" stroke-width="${i % 3 === 0 ? "3" : "1.2"}"/>`);
    }
    parts.push(`<circle cx="${vx}" cy="${hy}" r="54" fill="none" stroke="var(--s-paper)" stroke-width="2"/>`);
    parts.push(`<circle cx="${vx}" cy="${hy}" r="18" fill="var(--s-paper)"/>`);
    parts.push(`<line x1="${vx}" y1="${Y}" x2="${vx}" y2="${Y + S}" stroke="var(--s-line)" stroke-width="1"/>`);
    parts.push(`<line x1="${X}" y1="${hy}" x2="${X + S}" y2="${hy}" stroke="var(--s-line)" stroke-width="1"/>`);
  } else {
    const cx = X + S / 2 + (rand() - 0.5) * 20;
    const cy = Y + S / 2 + (rand() - 0.5) * 20;
    const quadA = rand() * Math.PI * 2;
    parts.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="var(--s-paper)"/>`);
    parts.push(`<path d="${arcBand(cx, cy, 0, 232, quadA, quadA + Math.PI * 0.62)}" fill="var(--s-tint)"/>`);
    for (let i = 1; i <= 11; i++) {
      const r = 24 + i * 19;
      parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="none" stroke="${i === 6 ? "var(--s-ink)" : "var(--s-line)"}" stroke-width="${i === 6 ? "1.6" : "0.9"}"/>`);
    }
    for (let i = 0; i < 8; i++) {
      const a2 = quadA + i * Math.PI / 8;
      parts.push(`<line x1="${f(cx - Math.cos(a2) * 234)}" y1="${f(cy - Math.sin(a2) * 234)}" x2="${f(cx + Math.cos(a2) * 234)}" y2="${f(cy + Math.sin(a2) * 234)}" stroke="var(--s-line)" stroke-width="0.8"/>`);
    }
    const nodes = [];
    for (let i = 0; i < 12; i++) {
      const a2 = quadA + i * 2.39996;
      const r = 42 + i * 15.5;
      nodes.push([cx + Math.cos(a2) * r, cy + Math.sin(a2) * r, i]);
    }
    for (let i = 0; i < 6; i++) {
      const [x1, y1] = nodes[i * 2], [x2, y2] = nodes[(i * 2 + 3) % nodes.length];
      parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="var(--s-ink)" stroke-width="1.15"/>`);
    }
    for (const [nx, ny, i] of nodes) {
      if (i === 4 || i === 9) {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="${i === 9 ? 16 : 11}" fill="var(--s-accent)"/>`);
      } else if (i % 3 === 0) {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="9" fill="var(--s-paper)" stroke="var(--s-ink)" stroke-width="2.2"/>`);
      } else {
        parts.push(`<circle cx="${f(nx)}" cy="${f(ny)}" r="${4 + i % 4 * 2}" fill="var(--s-ink)"/>`);
      }
    }
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="10" fill="var(--s-ink)"/>`);
    parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="3.5" fill="var(--s-paper)"/>`);
  }
  return parts.join("\n");
}
function sleeveSvg(me, h) {
  const rand = mulberry(h);
  const clipId = `plate-${h}`;
  const art2 = artPlate(h, rand, me.full || me.name || "LP");
  const bars = Array.from({ length: 7 }, (_, i) => {
    const bw = 2 + (h >> i * 3 & 3) * 2;
    const bx = 44 + i * 11;
    return `<rect x="${bx}" y="562" width="${bw}" height="12" fill="${i === 2 ? "var(--s-accent)" : "var(--s-ink)"}"/>`;
  }).join("");
  return raw(`<svg class="art" viewBox="0 0 600 600" direction="ltr" aria-hidden="true">
<defs>
<clipPath id="${clipId}"><rect x="44" y="32" width="512" height="512"/></clipPath>
</defs>
<rect width="600" height="600" fill="var(--s-bg)"/>
<g clip-path="url(#${clipId})">
${art2}
</g>
<rect x="44" y="32" width="512" height="512" fill="none" stroke="var(--s-line)" stroke-width="1"/>
<line x1="16" y1="0" x2="16" y2="600" stroke="var(--s-line)" stroke-width="1"/>
<line x1="18" y1="0" x2="18" y2="600" stroke="var(--s-paper)" stroke-width="1" opacity="0.5"/>
<path d="M34 32h6M44 22v6M566 32h-6M556 22v6M34 544h6M44 554v-6M566 544h-6M556 554v-6" stroke="var(--s-ink)" stroke-width="0.9" fill="none"/>
${bars}
<text x="556" y="572" text-anchor="end" direction="ltr" unicode-bidi="isolate" font-family="ui-monospace, Consolas, monospace" font-size="11" letter-spacing="2" fill="var(--s-ink)">33⅓ RPM</text>
</svg>`);
}
function discSvg(me) {
  const [seg] = new Intl.Segmenter(me.lang, { granularity: "grapheme" }).segment(me.name || "A");
  const mark = (seg?.segment ?? "A").toLocaleUpperCase(me.lang);
  const grooves = Array.from({ length: 16 }, (_, i) => {
    const r = 82 + i * 7;
    const op = i % 4 === 0 ? 0.24 : 0.13;
    return `<circle cx="200" cy="200" r="${r}" fill="none" stroke="var(--paper)" stroke-width="0.8" opacity="${op}"/>`;
  }).join("");
  return raw(`<svg class="disc-svg" viewBox="0 0 400 400" direction="ltr" aria-hidden="true" focusable="false">
<circle cx="200" cy="200" r="196" fill="var(--ink)"/>
<path d="M200 200 L358 84 A196 196 0 0 1 384 150 Z M200 200 L42 316 A196 196 0 0 1 16 250 Z" fill="var(--paper)" opacity="0.09"/>
${grooves}
<circle cx="200" cy="200" r="70" fill="var(--accent)"/>
<circle cx="200" cy="200" r="63" fill="none" stroke="var(--paper)" stroke-width="1" opacity="0.7"/>
<text x="200" y="166" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10" letter-spacing="2" fill="var(--paper)">LP</text>
<text x="200" y="246" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="700" font-size="16" fill="var(--paper)">${esc(mark)}</text>
<circle cx="200" cy="200" r="9" fill="var(--paper)"/>
</svg>`);
}
function trackBlock(sideLabel, heading, rows2, offset, field) {
  return html`<section class="side">
<div class="side-head">
<span class="side-tag">${sideLabel}</span>
<h2>${heading}</h2>
</div>
<ol class="tracks">
${rows2.map((r, i) => html`<li>
<div class="track" data-track="${offset + i}">
<button class="track-num" type="button" data-play="${offset + i}" aria-pressed="false">${pad2(offset + i)}</button>
<div class="track-body">
${r.name && html`<p class="track-name">${named(r)}</p>`}
${r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`}
${r[field] && html`<p class="track-note">${r[field]}</p>`}
</div>
${r.year && html`<span class="track-yr">${r.year}</span>`}
</div>
</li>
`)}
</ol>
</section>`;
}
var sleeve_default = {
  id: "sleeve",
  name: "Sleeve",
  says: "A record slides out beside your work and favorites, listed as tracks.",
  asks: ["made", "loves", "hellos", "photo", "deck"],
  style: { palette: "bindery", type: "almanac", shape: "cut", space: "regular", paper: "fleck" },
  live: ["sleeve"],
  page: (me) => {
    const seedText = [me.full, me.days, me.own, me.city, ...me.made.map((r) => r.name), ...me.loves.map((r) => r.name)].join("|");
    const h = fnv(seedText);
    const long = me.name.length > 22;
    const sideA = me.made.length ? { rows: me.made, heading: me.words.made, field: "about" } : me.loves.length ? { rows: me.loves, heading: me.words.loves, field: "why" } : null;
    const sideB = me.made.length && me.loves.length ? { rows: me.loves, heading: me.words.loves, field: "why" } : null;
    return html`
<main class="spread">
<div class="object">
<div class="stage" data-stage>
<div class="disc">${discSvg(me)}</div>
<button class="jacket" type="button" data-pull aria-expanded="false" aria-label="${me.words.pull}">
${sleeveSvg(me, h)}
</button>
</div>
${clock(me)}
</div>

<div class="liner">
<header class="mast${!sideA && !me.photo && !me.deck.length && !me.ask && !me.links.length ? " solo" : ""}">
${photo(me)}
${hello(me)}
<h1${long && raw(' class="long"')}>${me.name}</h1>
${me.days && html`<p class="days">${me.days}</p>`}
${me.own && html`<p class="own">${me.own}</p>`}
</header>

${sideA && trackBlock(me.words.sideA, sideA.heading, sideA.rows, 0, sideA.field)}
${sideB && trackBlock(me.words.sideB, sideB.heading, sideB.rows, sideA.rows.length, sideB.field)}

${(me.deck.length > 0 || me.ask || me.links.length > 0) && html`<footer class="credits">
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</main>`;
  },
  css: `
:root {
  --s-bg: color-mix(in srgb, var(--ink) 5%, var(--paper));
  --s-ink: var(--ink);
  --s-accent: var(--accent);
  --s-mid: color-mix(in srgb, var(--ink) 26%, var(--paper));
  --s-tint: color-mix(in srgb, var(--accent) 18%, var(--paper));
  --s-deep: color-mix(in srgb, var(--accent) 44%, var(--ink));
  --s-paper: var(--paper);
  --s-line: var(--line);
}

main.spread { inline-size: min(100% - 2 * var(--gutter), 76rem); margin-inline: auto; padding-block: clamp(1.75rem, 5vw, 4.5rem) clamp(3rem, 7vw, 5rem); display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(2rem, 5vw, 4.5rem); align-items: start; }
@media (min-width: 58rem) {
  main.spread { grid-template-columns: minmax(21rem, 33rem) minmax(0, 1fr); }
  .object { position: sticky; inset-block-start: 2.5rem; }
}

.object { min-inline-size: 0; }
/* Reserve slide-out room inside the stage so the emerging vinyl disc reveals its center label cleanly */
.stage { --dir: 1; position: relative; inline-size: 100%; max-inline-size: 33rem; padding-inline-end: min(34%, 11.22rem); }
[dir="rtl"] .stage { --dir: -1; }

.jacket { position: relative; z-index: 2; display: block; inline-size: 100%; padding: 0; border: var(--rule) solid var(--line); border-radius: var(--corner); overflow: hidden; box-shadow: 0 1.25rem 2.5rem -1.25rem color-mix(in srgb, var(--ink) 32%, transparent); transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1); }
.jacket .art { display: block; inline-size: 100%; block-size: auto; }
@media (hover: hover) {
  .jacket:hover { transform: translateY(-2px); }
  .stage:not(.is-open):has(.jacket:hover) .disc { transform: translateX(calc(var(--dir) * 20%)) rotate(calc(var(--dir) * 6deg)); }
}

.disc { position: absolute; z-index: 1; inset-block: 3%; inset-inline-start: 0; aspect-ratio: 1; block-size: 94%; transform: translateX(calc(var(--dir) * 14%)); transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1); pointer-events: none; }
.disc-svg { display: block; inline-size: 100%; block-size: 100%; filter: drop-shadow(0 0.75rem 1.25rem color-mix(in srgb, var(--ink) 23%, transparent)); }
.stage.is-open .disc { transform: translateX(calc(var(--dir) * 60%)) rotate(calc(var(--dir) * 32deg)); }

.clock { margin-block-start: 0.75rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); color: var(--soft); font-variant-numeric: tabular-nums; }

.liner { min-inline-size: 0; display: grid; gap: var(--gap); }
.mast { display: flow-root; padding-block-end: 1.5rem; border-block-end: var(--rule) solid var(--ink); }
.mast.solo { border-block-end: 0; padding-block-start: clamp(0.5rem, 3vw, 2rem); }
.mast .hello { display: inline-flex; align-items: center; max-inline-size: 100%; overflow-wrap: anywhere; margin-block-end: 0.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
h1 { font-size: min(var(--display-size), 4.75rem, 20vw); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 2.75rem); line-height: 1.08; }
.days { margin-block-start: 0.875rem; max-inline-size: 38rem; font-size: 1.08em; }
.own { margin-block-start: 0.5rem; max-inline-size: 38rem; color: var(--soft); }

.side { display: grid; gap: 0.75rem; }
.side-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.5rem 1rem; padding-block-end: 0.5rem; border-block-end: var(--rule) solid var(--line); }
.side-tag { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--accent); }
.side-head h2 { color: var(--soft); }

.tracks > li { border-block-end: var(--rule) solid var(--line); }
.track { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) fit-content(25%); overflow-wrap: anywhere; align-items: start; gap: 0.25rem 0.75rem; padding-block: 0.375rem; transition: background-color 160ms ease; }
.track.is-playing { background: color-mix(in srgb, var(--accent) 7%, transparent); }
.track-num { display: inline-flex; align-items: center; justify-content: center; min-inline-size: 2.75rem; min-block-size: 2.75rem; font: var(--small-weight) var(--small-size)/1 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); border-radius: var(--corner); }
.track.is-playing .track-num { color: var(--accent); font-weight: 700; }
.track-body { min-inline-size: 0; padding-block: 0.55rem; }
.track-body img { float: inline-end; inline-size: min(28%, 4rem); margin-inline-start: .5rem; margin-block-start: .25rem; border-radius: var(--corner); }
.track-name { font-weight: 500; }
.track-name a { display: inline-flex; min-block-size: 2.75rem; align-items: center; overflow-wrap: anywhere; }
.track-note { margin-block-start: 0.25rem; color: var(--soft); }
.track-yr { padding-block-start: 0.72rem; padding-inline-end: 0.25rem; font: var(--small-weight) var(--small-size)/1 var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

.credits { padding-block-start: 1.5rem; border-block-start: var(--rule) solid var(--line); display: grid; gap: 1.5rem; }
.me { float: inline-end; inline-size: min(25%, 6.5rem); margin-inline-start: 1rem; margin-block-end: .5rem; aspect-ratio: 1; object-fit: cover; border-radius: var(--corner); }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr)); gap: 1rem 1.5rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.ask { max-inline-size: 38rem; font-size: 1.2em; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }

@media (max-width: 24rem) {
  .track-yr { grid-column: 2 / -1; padding-block: 0 .5rem; }
  .track-body { grid-column: 2 / -1; }
}
@media print {
  main.spread { display: block; }
  .object { max-inline-size: 24rem; margin-block-end: 2rem; break-inside: avoid; }
  .jacket { box-shadow: none; }
  .find a { display: block; }
  .disc { transform: translateX(calc(var(--dir) * 24%)); }
}`
};

// public/js/maker/templates/terminal.js
var terminal_default = {
  id: "terminal",
  name: "Terminal",
  says: "Visitors can type a command or tap it to read your answers.",
  asks: ["made", "lately", "deck", "secret", "says", "hellos"],
  style: { palette: "lichen", type: "signal", shape: "cut", space: "regular", paper: "plain" },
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
    return html`
<main data-secret="${me.secret}" data-says="${me.says}">
<header>
<p class="command" dir="ltr"><span>~ $</span> whoami</p>
${clock(me)}
</header>
<h1 class="${me.name.length > 15 ? "long" : "name"}">${me.name}</h1>
${me.hellos.length > 0 && html`<p data-hellos="${JSON.stringify(me.hellos)}">${me.hellos[0]}</p>`}
${intro(me)}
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
${me.made.map((r) => html`<article>
${shot(r)}
<h3>${named({ ...r, name: r.name || r.alt || me.words.made })}${r.year && html` <small>${r.year}</small>`}</h3>
${r.about && html`<p>${r.about}</p>`}
</article>
`)}
</section>`}
${me.lately.length > 0 && html`<section data-command="lately">
<h2>${me.words.lately}</h2>
${list(me.lately, "lately")}
</section>`}
${me.deck.length > 0 && html`<div data-command="notes">
${deck(me)}
</div>`}
</div>
${(me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
</footer>`}
</main>`;
  },
  css: `
main { inline-size: min(100% - 2 * var(--gutter), 47rem); margin: clamp(2rem, 10svh, 6rem) auto; overflow-wrap: anywhere; container-type: inline-size; font-size: min(var(--text-size), 1.3rem); line-height: max(1.45, var(--text-lead)); }
header { display: flex; flex-wrap: wrap; gap: 0 1rem; justify-content: space-between; align-items: baseline; }
.command span, label, h2, .find, .answer { color: var(--accent); }
.clock, .commands, small, .echo { color: var(--soft); font-size: .9em; }
h1 { font-family: var(--text); font-weight: 700; font-size: clamp(2.5rem, 14cqi, 6.75rem); margin-block: 1.3rem; line-height: 1.1; letter-spacing: -.045em; text-shadow: .025em .025em var(--paper), .055em .055em var(--accent); }
h1.long { font-size: clamp(1.65rem, 8cqi, 3.5rem); text-shadow: none; }
[data-hellos] { color: var(--accent); }
main > p { max-inline-size: 63ch; margin-block-start: .35em; }
.console, footer { margin-block-start: var(--gap); }
.commands, .find { display: flex; flex-wrap: wrap; gap: 0 1.25em; }
.commands button, form button { min-inline-size: 2.75rem; min-block-size: 2.75rem; text-align: center; }
.commands button:hover, .commands [aria-pressed=true] { color: var(--accent); text-decoration: underline; text-underline-offset: .35em; }
form { position: relative; display: flex; gap: .65rem; align-items: center; border-block-end: var(--rule) solid var(--line); }
form:focus-within { border-color: var(--accent); }
form button { color: var(--accent); font-size: 1.35em; }
label { white-space: nowrap; }
input { background: transparent; border: 0; min-inline-size: 0; min-block-size: 2.75rem; color: inherit; font: inherit; padding: 0; flex: 1; caret-color: var(--accent); }
input:focus-visible { outline-offset: 0; }
form:has(input:placeholder-shown:not(:focus)) label::after { content: ""; position: absolute; inline-size: .6em; block-size: 1.18em; margin-inline-start: .65rem; inset-block-start: calc(50% - .59em); background: var(--accent); pointer-events: none; }
.echo, [data-command], .answer { margin-block-start: 1.25rem; }
.echo { direction: ltr; }
.echo + .answer { margin-block-start: .5rem; }
h2, h3 { font: inherit; }
h2 { margin-block-end: var(--row); }
article { display: flow-root; margin-block-start: var(--row); }
article img { float: inline-end; inline-size: min(22%, 5.5rem); margin-inline-start: .75rem; border-radius: var(--corner); }
article a { display: inline-flex; min-block-size: 2.75rem; align-items: center; }
article p { color: var(--soft); }
.lately li::before { content: "+ "; color: var(--accent); }
.deck { margin: 0; display: grid; gap: var(--row); }
.deck > div { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 1rem; }
.find { margin-block-start: .5rem; }
.addresses a { display: flex; min-block-size: 2.75rem; align-items: center; color: var(--accent); }
.find a { max-inline-size: 100%; }
@container (max-width: 26rem) {
  .deck > div { display: block; }
  form { gap: .45rem; }
  .commands, .find { gap: 0 .75em; }
}
@media print {
  [data-hellos] { display: block; }
  main { inline-size: 100%; margin: 0; }
  .console, .echo, .answer, .addresses { display: none; }
  [data-command], .find a { display: block; }
  [data-command] { opacity: 1 !important; }
  h1 { text-shadow: none; font-size: 3rem; }
}`
};

// public/js/maker/templates/trail.js
function terrain() {
  const hills = [
    [67, 78, 110, 80, 5],
    [505, 252, 135, 102, 6],
    [117, 417, 74, 99, 4],
    [355, 530, 133, 80, 3.5],
    [301, 11, 85, 105, 2.5],
    [-30, 309, 145, 94, 3.1]
  ];
  function height(x, y) {
    const land = hills.reduce((z, [a2, b, w, h, peak]) => z + peak * Math.exp(-(((x - a2) / w) ** 2 + ((y - b) / h) ** 2) / 2), 0);
    return 4 * (land + 0.14 * Math.sin(0.049 * x + 0.025 * y) + 0.3 * Math.cos(0.045 * y + 0.01 * x) + 0.04 * Math.sin(0.124 * y + 0.042 * x) + 0.036 * Math.cos(0.136 * x - 0.01 * y));
  }
  const lines3 = ["", ""];
  const grid = Array.from({ length: 57 }, (_, x) => Array.from({ length: 59 }, (_2, y) => height(x * 10, y * 10)));
  for (let x = 0; x < 560; x += 10) {
    for (let y = 0; y < 580; y += 10) {
      const corners = [[x, y], [x + 10, y], [x + 10, y + 10], [x, y + 10]];
      const z = corners.map(([a2, b]) => grid[a2 / 10][b / 10]);
      for (let level = Math.ceil(Math.min(...z)); level <= Math.max(...z); level++) {
        const crossings = [];
        corners.forEach(([a2, b], i) => {
          const j = (i + 1) % 4;
          if (z[i] < level === z[j] < level) return;
          const t = (level - z[i]) / (z[j] - z[i]);
          const px = a2 + t * (corners[j][0] - a2), py = b + t * (corners[j][1] - b);
          crossings.push(+px.toFixed(1) + " " + +py.toFixed(1));
        });
        while (crossings.length >= 2) lines3[level % 5 ? 0 : 1] += "M" + crossings.splice(0, 2).join("L");
      }
    }
  }
  return html`<g id="terrain" opacity=".8" stroke="var(--line)" stroke-linecap="round">
<path d="${lines3[0]}"/>
<path stroke-width="2" d="${lines3[1]}"/>
</g>`;
}
var contours;
var number2 = (n2) => String(n2).padStart(2, "0");
var points = [[65, 488], [285, 352], [209, 171], [443, 80], [488, 246], [404, 437]];
var paths = [
  "M65 488C176 537 221 423 155 401S165 281 285 352",
  "M285 352C366 402 466 333 382 285S185 277 209 171",
  "M209 171C216 115 266 68 316 117S393 83 443 80",
  "M443 80C500 77 523 101 487 142S445 219 488 246",
  "M488 246C550 284 466 317 474 360S490 456 404 437"
];
function map(start, count) {
  const steps = paths.slice(0, Math.max(0, count - 1)), pins = count > 1 ? points.slice(0, count) : [[280, 290]];
  return html`<figure>
<svg viewBox="0 0 560 580" fill="none" aria-hidden="true">
${start ? html`<use href="#terrain"/>` : contours ??= terrain()}
${steps.length > 0 && html`<path d="${steps.join(" ")}" stroke="var(--paper)" stroke-width="11"/>
<path d="${steps.join(" ")}" stroke="var(--ink)" stroke-dasharray="5 9" stroke-linecap="round" stroke-width="3.5"/>
${steps.map((d) => html`<path class="track" stroke="var(--accent)" stroke-linecap="round" stroke-dasharray="1" pathLength="1" stroke-width="6" d="${d}"/>\n`)}`}
${pins.map(([x, y], i) => html`<g class="pin" transform="translate(${x} ${y})">
<circle r="26" stroke="var(--ink)" stroke-width="3" fill="var(--paper)"/>
${count ? html`<text fill="var(--ink)" font-size="22" text-anchor="middle" y="8">${number2(start + i + 1)}</text>` : html`<circle r="15" fill="var(--accent)"/>`}
</g>
`)}
<g transform="translate(502 508)" fill="var(--ink)">
<path d="M0 -36L13 10 0 0 -13 10Z"/>
<path d="M0 -36L0 0 13 10Z" fill="var(--paper)" stroke="var(--ink)"/>
<path d="M-5 35V21L5 35V21" fill="none" stroke="var(--ink)" stroke-width="2"/>
</g>
</svg>
</figure>`;
}
var trail_default = {
  id: "trail",
  name: "Trail",
  says: "A line on a map traces the places you’ve lived.",
  asks: ["stops"],
  style: { palette: "lichen", type: "survey", shape: "cut", space: "regular", paper: "plain" },
  live: ["trail"],
  page: (me) => html`
<main>
${Array.from({ length: Math.ceil(me.stops.length / 6) || 1 }, (_, row3) => {
    const start = row3 * 6, stops = me.stops.slice(start, start + 6);
    return html`<div class="stage">
${map(start, stops.length)}
<div class="journal">
${!row3 && html`<header>
<h1 class="${me.name.length > 20 ? "long" : "name"}">${me.name}</h1>
${intro(me)}
</header>`}
${stops.length > 0 && html`<ol aria-label="${me.words.stops}">
${stops.map((s, i) => html`<li>
<button type="button" aria-expanded="${i === Math.min(1, stops.length - 1)}" aria-controls="stop-${start + i}">
<small>${number2(start + i + 1)}</small>
<span>${s.name}</span>
${s.year && html`<small>${s.year}</small>`}
</button>
<div id="stop-${start + i}">
${s.what && html`<p>${s.what}</p>`}
</div>
</li>
`)}
</ol>`}
${start + stops.length === me.stops.length && (me.ask || me.links.length > 0) && html`<footer>
${me.ask && html`<p>${me.ask}</p>`}
${find(me)}
</footer>`}
</div>
</div>
`;
  })}
</main>`,
  css: `
main { margin-inline: auto; max-inline-size: 82rem; padding: var(--gap) max(var(--gutter), 5%); display: grid; min-block-size: 100svh; align-content: center; gap: var(--gap); container-type: inline-size; }
.stage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6%; align-items: center; }
.journal { display: grid; gap: calc(.65 * var(--gap)); }
.stage figure { outline: var(--rule) solid var(--line); border-radius: var(--corner); overflow: hidden; }
svg { display: block; inline-size: 100%; }
text { font-family: var(--small); letter-spacing: 0; }
.track { stroke-dashoffset: 1; transition: stroke-dashoffset .55s cubic-bezier(.2,.7,.2,1); }
.track.on { stroke-dashoffset: 0; }
.pin.on circle { fill: var(--accent); stroke: var(--accent); }
.pin.on text { fill: var(--paper); }
header { align-self: end; }
h1 { font-size: min(var(--display-size), 6rem); }
h1.long { font-size: min(3.25rem, var(--display-size)); }
header p { max-inline-size: 34ch; margin-block-start: .7em; }
ol { align-self: center; border-block-end: var(--rule) solid var(--line); }
li { border-block-start: var(--rule) solid var(--line); break-inside: avoid; }
button { display: grid; align-items: center; grid-template-columns: auto minmax(0, 1fr) fit-content(28%); gap: 1rem; inline-size: 100%; min-block-size: 2.75rem; padding-block: var(--row); font: var(--display-weight) min(1.6rem, var(--text-size) * 1.2)/1.25 var(--display); letter-spacing: calc(var(--display-track) / 2); overflow-wrap: anywhere; }
small, footer { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); }
button[aria-expanded=true], footer { color: var(--accent); }
li p { margin-block-end: var(--row); margin-inline-start: 2.25rem; color: var(--soft); max-inline-size: 34ch; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.4rem; }
.find a { max-inline-size: 100%; min-inline-size: 2.75rem; }
@media screen {
  .ready button[aria-expanded=false] + div { display: none; }
}
@container (max-width: 47rem) {
  .stage { display: flex; flex-direction: column; gap: 1.65rem; }
  .journal { display: contents; }
  header { order: -1; }
  .stage figure { align-self: center; inline-size: min(100%, 23rem); }
  header, ol { align-self: stretch; }
  button { gap: .6rem; }
  li p { margin-inline-start: 1.7rem; }
}
@media print {
  main, .stage, .journal { display: block; padding: 0; min-block-size: auto; }
  button { padding-block: .5rem; }
  footer { margin-block-start: 1rem; }
  .stage figure { float: inline-end; inline-size: 11rem; margin: 1rem; }
  ol { clear: both; }
  .find a { display: block; }
}`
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
var pad3 = (n2) => String(n2 + 1).padStart(2, "0");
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
    const long = me.name.length > 22;
    const hasFoot = items2.length > 0 && me.own || me.deck.length > 0 || me.ask || me.links.length > 0 || me.city;
    return html`
<main>
<header class="head${!items2.length && !hasFoot ? " solo" : ""}">
<h1${long && raw(' class="long"')}>${me.name}</h1>
${photo(me)}
${me.days && html`<p class="lead">${me.days}</p>`}
${!items2.length && me.own && html`<p class="own">${me.own}</p>`}
</header>
${items2.length > 0 && html`<section class="cases" aria-labelledby="work-head">
<div class="board" style="--rows: ${items2.length + 1}">
<div class="rail-head">
<h2 id="work-head">${title}</h2>
<span class="count" aria-hidden="true">${pad3(0)} / ${pad3(items2.length - 1)}</span>
</div>
${items2.map((r, i) => html`<div class="proj">
<a class="pick" href="#study-${i}" data-pick="${i}"${i === 0 && raw(' aria-current="true"')}>
<span class="num">${pad3(i)}</span>
<span class="name">${r.name || r.alt || title}</span>
${r.year && html`<span class="yr">${r.year}</span>`}
</a>
<article class="study${i === 0 ? " is-on" : ""}" id="study-${i}" data-study="${i}">
<div class="study-head">
<h3>${r.name || r.alt || title}</h3>
${r.year && html`<span class="yr">${r.year}</span>`}
</div>
${r.photo && html`<figure class="plate">
${shot(r)}
</figure>`}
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
</article>
</div>
`)}
</div>
</section>`}
${hasFoot && html`<footer class="foot">
${items2.length > 0 && me.own && html`<p class="own">${me.own}</p>`}
${deck(me)}
${me.ask && html`<p class="ask">${me.ask}</p>`}
${find(me)}
${clock(me)}
</footer>`}
</main>`;
  },
  css: `
main { container-type: inline-size; inline-size: min(100% - 2 * var(--gutter), 72rem); margin-inline: auto; padding-block: clamp(2rem, 6vw, 4.5rem) clamp(3rem, 7vw, 5rem); }
.head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 1.5rem; padding-block-end: var(--gap); border-block-end: var(--rule) solid var(--ink); }
.head.solo { padding-block-start: clamp(2rem, 8vw, 5rem); border-block-start: calc(var(--rule) * 2) solid var(--ink); border-block-end: 0; }
h1 { font-size: min(var(--display-size), 5.25rem); }
h1.long { font-size: clamp(1.75rem, 4.5vw, 3rem); line-height: 1.08; }
.lead, .head .own { grid-column: 1; }
.lead { margin-block-start: 1rem; max-inline-size: 40rem; font-size: 1.125em; }
.own { margin-block-start: 0.625rem; max-inline-size: 42rem; color: var(--soft); }
.me { grid-column: 2; grid-row: 1 / span 3; inline-size: clamp(4rem, 16vw, 8.5rem); aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

@media (max-width: 36rem) {
  .head { column-gap: 1rem; padding-block-end: 1.5rem; }
  .me { grid-row: 1; aspect-ratio: 1; inline-size: min(22vw, 5rem); }
  .lead, .head .own { grid-column: 1 / -1; }
  .lead { font-size: 1em; }
}
@container (max-width: 16rem) {
  .head { column-gap: .5rem; }
  h1, h1.long { font-size: 1.75rem; }
  .pick .yr { grid-column: 2 / -1; }
  .pick .name { grid-column: 2 / -1; }
}
.cases { margin-block-start: var(--gap); }
.rail-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding-block-end: 0.75rem; }
.rail-head h2 { color: var(--accent); text-transform: uppercase; }
.count { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); font-variant-numeric: tabular-nums; color: var(--soft); }

.board { display: block; }
.proj { border-block-start: var(--rule) solid var(--line); }
.proj:last-child { border-block-end: var(--rule) solid var(--line); }

.pick { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) fit-content(28%); align-items: baseline; gap: 0.25rem 0.75rem; min-block-size: 2.75rem; padding-block: var(--row); padding-inline: 0.75rem 0.5rem; border-inline-start: 3px solid transparent; text-decoration: none; transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease; }
.pick .num { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.pick .name { font-weight: 500; overflow-wrap: anywhere; }
.pick .yr { overflow-wrap: anywhere; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }
.pick[aria-current="true"] { border-inline-start-color: var(--accent); background: color-mix(in srgb, var(--ink) 5%, transparent); }
.pick[aria-current="true"] .num { color: var(--accent); }
@media (hover: hover) { .pick:hover { background: color-mix(in srgb, var(--ink) 4%, transparent); color: var(--ink); } }

.study { padding-block: 1rem 1.75rem; padding-inline-start: 1rem; border-inline-start: 3px solid color-mix(in srgb, var(--line) 70%, transparent); }
.board[data-staged] .study:not(.is-on) { display: none; }
.board[data-staged] .study.is-on { animation: work-in 180ms ease both; }
@keyframes work-in { from { opacity: 0; translate: 0 0.25rem; } to { opacity: 1; translate: 0 0; } }

.study-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem 1.5rem; padding-block-end: 0.75rem; border-block-end: var(--rule) solid var(--line); }
.study-head h3 { font: var(--display-weight) clamp(1.25rem, 2.5vw, 2.25rem)/1.12 var(--display); letter-spacing: var(--display-track); }
.study-head .yr { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); font-variant-numeric: tabular-nums; color: var(--soft); }

/* On narrow screens the pick row above already shows the year, so keep the study heading crisp without repeating it */
@media (max-width: 55.99rem) {
  .board[data-staged] .study-head { display: none; }
  .board[data-staged] .study { padding: 0 0 1.5rem; border: 0; }
  .board[data-staged] .plate { margin-block-start: .75rem; }
}

.plate { margin-block-start: 1.25rem; }
.plate img { inline-size: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--corner); border: var(--rule) solid var(--line); }

.notes > div { min-inline-size: 0; }
.notes { display: grid; gap: 1.25rem; margin-block: 1.5rem 0; }
.notes dt { margin-block-end: 0.25rem; font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); text-transform: uppercase; color: var(--soft); }
.notes dd { margin: 0; max-inline-size: 46rem; }
.notes .outcome { padding-block: 0.75rem; padding-inline-start: 1rem; border-inline-start: 3px solid var(--accent); background: color-mix(in srgb, var(--accent) 6%, transparent); }
.notes .outcome dt { color: var(--accent); }
.notes .outcome dd { font-weight: 500; }
.summary { margin-block-start: 1.25rem; max-inline-size: 46rem; }

@media (min-width: 56rem) {
  .board[data-staged] { display: grid; grid-template-rows: repeat(var(--rows), max-content) 1fr; grid-template-columns: minmax(15rem, 21rem) minmax(0, 1fr); column-gap: clamp(2.25rem, 4.5vw, 4.25rem); align-items: start; }
  .board[data-staged] .rail-head { grid-column: 1; grid-row: 1; }
  .board[data-staged] .proj { display: contents; }
  .board[data-staged] .pick { grid-column: 1; border-block-start: var(--rule) solid var(--line); }
  .board[data-staged] .proj:last-child .pick { border-block-end: var(--rule) solid var(--line); }
  .board[data-staged] .study { grid-column: 2; grid-row: 1 / -1; padding-block: 0; padding-inline-start: 0; border-inline-start: 0; }
}

.visit a { display: inline-flex; align-items: center; min-block-size: 2.75rem; margin-block-start: 1rem; font: var(--small-weight) var(--small-size)/1.4 var(--small); color: var(--accent); }
.foot { margin-block-start: var(--gap); padding-block-start: var(--gap); border-block-start: var(--rule) solid var(--line); display: grid; gap: 1.5rem; }
.foot .own { margin-block-start: 0; }
.deck { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem 2rem; margin: 0; }
.deck dt { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); letter-spacing: var(--small-track); margin-block-end: 0.25rem; }
.ask { max-inline-size: 40rem; font-size: 1.25em; }
.find { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
.clock { font: var(--small-weight) var(--small-size)/var(--small-lead) var(--small); color: var(--soft); }

@media print {
  .board[data-staged] { display: block; }
  .board[data-staged] .rail-head { display: none; }
  .board[data-staged] .proj { display: block; break-inside: avoid; border: 0; }
  .board[data-staged] .pick { display: none !important; }
  .board[data-staged] .study { animation: none; display: block !important; padding-block: 1.25rem; padding-inline-start: 0; border: 0; }
  .board[data-staged] .study-head, .board[data-staged] .study-head .yr { display: block !important; }
  .plate img { max-block-size: 16rem; object-fit: contain; border: 0; }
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
  const made = make(a2, pick2, { fontAt: (f2) => fonts2[f2] }), page = pageOf(made, { scripts }), all = inPage(page);
  const note = JSON.stringify({ a: shown(a2, made.template.asks), pick: pick2 }, (k, v) => k === "photo" && typeof v === "string" && v.startsWith("data:") ? all.includes(v) ? `picture ${all.indexOf(v)}` : void 0 : v).replaceAll("<", "\\u003c");
  return page.replace("</body>", () => `<!-- What you answered, so mubbie.dev/make can open this file again. You can delete it -->
<script type="application/json" id="answers">${note}</script>
</body>`);
}
var bytes = (uri) => Uint8Array.from(atob(uri.split(",")[1]), (c) => c.charCodeAt(0));
var typeOf = (uri) => uri.match(/^data:image\/(png|webp)/)?.[1] ?? "jpg";
function filesOf(a2, pick2, { scripts, fonts: fonts2, skill = {} }) {
  const photoAt = {}, files = {}, byUri = /* @__PURE__ */ new Map(), made = make(a2, pick2, { fontAt: (f2) => `fonts/${f2}` });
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
  const letters2 = facesOf(made.style).flatMap((f2) => f2.files.map(([file]) => file));
  for (const f2 of letters2) files[`site/fonts/${f2}`] = bytes(fonts2[f2]);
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
var scripts_default = { card: `export function card(doc) {
  const win = doc.defaultView;
  const show = () => doc.querySelectorAll('[data-address]').forEach((button) => { button.hidden = false; });
  show();
  doc.addEventListener('redraw', show);
  doc.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-address]');
    if (!button || button.hasAttribute('aria-disabled')) return;
    const label = button.querySelector('span'), original = label.textContent;
    button.setAttribute('aria-disabled', 'true');
    try {
      await win.navigator.clipboard.writeText(button.dataset.address);
      button.classList.add('copied');
      label.textContent = button.dataset.done;
    } catch {
      // If the browser won't copy, leave the address selected for a manual copy.
      if (!button.isConnected) return;
      const range = doc.createRange();
      range.selectNodeContents(doc.querySelector('a[href^="mailto:"]'));
      win.getSelection().removeAllRanges();
      win.getSelection().addRange(range);
    }
    win.setTimeout(() => {
      button.removeAttribute('aria-disabled');
      label.textContent = original;
      button.classList.remove('copied');
    }, 1600);
  });
}
`, departures: "export function departures(doc) {\n  const win = doc.defaultView;\n  function flip(row) {\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    for (const tile of row.querySelectorAll('.tile')) {\n      const leaf = doc.createElement('span');\n      leaf.className = 'leaf';\n      leaf.setAttribute('aria-hidden', 'true');\n      leaf.dataset.face = tile.textContent;\n      tile.replaceChildren(tile.textContent, leaf);\n    }\n    row.classList.add('flip');\n    win.setTimeout(() => {\n      row.classList.remove('flip');\n      row.querySelectorAll('.leaf').forEach((leaf) => leaf.remove());\n    }, 475);\n  }\n  function arrange(event) {\n    const letters = new Intl.Segmenter(doc.documentElement.lang);\n    let count = 0;\n    for (const line of doc.querySelectorAll('.split')) {\n      const text = line.textContent;\n      // Keep joining scripts on one plate per word, and long passages in ordinary type.\n      if (text.length > 80 || line.querySelector('.tile') || count > 1400) continue;\n      const parts = text.split(' ').map((word) => {\n        const group = doc.createElement('span');\n        group.className = 'word';\n        const split = !line.matches('.destination') && /^[\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}\\p{M}\\p{N}\\p{P}]+$/u.test(word);\n        const faces = split ? [...letters.segment(word)].map((s) => s.segment) : [word];\n        for (const face of faces) {\n          const tile = doc.createElement('span');\n          tile.className = 'tile';\n          tile.textContent = face;\n          tile.style.setProperty('--wait', (count++ % 12) * 16 + 'ms');\n          group.append(tile);\n        }\n        return group;\n      });\n      // A name or a year should be read in one breath, not spelled out.\n      if (line.matches('h1')) line.setAttribute('aria-label', text);\n      if (line.matches('.year')) {\n        line.setAttribute('role', 'group');\n        line.setAttribute('aria-label', text);\n        parts.forEach((word) => word.setAttribute('aria-hidden', 'true'));\n      }\n      line.replaceChildren(...parts.flatMap((word, i) => i ? [' ', word] : [word]));\n      if (!event && count < 125) flip(line);\n    }\n  }\n  arrange();\n  doc.addEventListener('redraw', arrange);\n  doc.addEventListener('toggle', (e) => {\n    if (e.target.matches('details[open]:not([data-print])')) flip(e.target.querySelector('summary'));\n  }, true);\n  win.addEventListener('beforeprint', () => {\n    for (const row of doc.querySelectorAll('details:not([open])')) { row.dataset.print = ''; row.open = true; }\n  });\n  win.addEventListener('afterprint', () => {\n    for (const row of doc.querySelectorAll('details[data-print]')) { row.open = false; delete row.dataset.print; }\n  });\n}\n", everyday: "// The small things every site can do. Each looks for its own part of the page and leaves the rest alone.\nexport function everyday(doc) {\n  const win = doc.defaultView, root = doc.documentElement;\n\n  // The time where you are. Set data-clock to a time zone such as Europe/Lisbon\n  const clock = () => doc.querySelectorAll('time[data-clock]').forEach((el) => {\n    const say = (timeZone) => new Date().toLocaleTimeString(root.lang || [], { hour: 'numeric', minute: '2-digit', timeZone });\n    try { el.textContent = say(el.dataset.clock || undefined); } catch { el.textContent = say(); }\n  });\n  clock();\n  win.setInterval(clock, 5000);\n  doc.addEventListener('redraw', clock);\n\n  // Light or dark. It follows the computer until someone picks\n  const saved = () => { try { return win.localStorage.getItem('theme'); } catch { return null; } };\n  if (doc.querySelector('[data-light]') && saved()) root.dataset.theme = saved();\n\n  doc.addEventListener('click', async (e) => {\n    // Your hello. Each press says it another way\n    const hello = e.target.closest('[data-ways]');\n    if (hello) { const ways = JSON.parse(hello.dataset.ways); hello.textContent = ways[(ways.indexOf(hello.textContent) + 1) % ways.length]; }\n\n    if (e.target.closest('[data-light]')) {\n      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;\n      root.dataset.theme = dark ? 'light' : 'dark';\n      try { win.localStorage.setItem('theme', root.dataset.theme); } catch { /* it lasts until the page closes */ }\n      doc.dispatchEvent(new win.Event('redraw'));\n    }\n\n    // Copy an email address, and say so on the button for a moment\n    const copy = e.target.closest('[data-copy]');\n    if (copy && !copy.dataset.was) {\n      copy.dataset.was = copy.textContent;\n      try { await win.navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = copy.dataset.done; } catch { copy.textContent = copy.dataset.copy; }\n      win.setTimeout(() => { copy.textContent = copy.dataset.was; delete copy.dataset.was; }, 1600);\n    }\n  });\n}\n", field: "// Move the original drawing so every reference to a leaf stays unique.\nexport function field(doc) {\n  const win = doc.defaultView;\n  win.addEventListener('beforeprint', () => doc.querySelector('dialog[open]')?.close());\n  doc.addEventListener('click', (e) => {\n    if (e.target.matches('dialog, dialog img, dialog svg')) e.target.closest('dialog').close();\n    const button = e.target.closest('[aria-haspopup=dialog]');\n    if (!button) return;\n    const dialog = doc.querySelector('dialog'), picture = button.firstElementChild;\n    const place = picture.getBoundingClientRect();\n    const caption = button.nextElementSibling;\n    const figure = dialog.querySelector('figure');\n    button.style.blockSize = button.offsetHeight + 'px';\n    figure.replaceChildren(picture);\n    if (caption) figure.append(caption.cloneNode(true));\n    dialog.addEventListener('close', () => {\n      button.append(picture);\n      button.style.removeProperty('block-size');\n    }, { once: true });\n    dialog.showModal();\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    const large = picture.getBoundingClientRect();\n    const x = place.x + place.width / 2 - large.x - large.width / 2;\n    const y = place.y + place.height / 2 - large.y - large.height / 2;\n    picture.animate({ transform: ['translate(' + x + 'px,' + y + 'px) scale(' + place.height / large.height + ')', 'none'] },\n      { duration: 320, easing: 'cubic-bezier(.18,.72,.23,1)' });\n  });\n}\n", index: "// Both filter controls follow the same choice as the page changes width.\nexport function index(doc) {\n  function enable() {\n    const tools = doc.querySelector('.tools');\n    if (tools) tools.hidden = false;\n  }\n  function arrange() {\n    const kind = doc.querySelector('select').value;\n    const list = doc.querySelector('ol'), rows = [...list.children];\n    const sort = doc.querySelector('[data-sort][aria-pressed=true]').dataset.sort;\n    doc.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === kind));\n    const order = ['work', 'made', 'writing', 'jobs'];\n    rows.sort((a, b) => {\n      const group = order.indexOf(a.dataset.kind) - order.indexOf(b.dataset.kind);\n      return (sort === 'kind' && group) || a.dataset.order - b.dataset.order;\n    });\n    let n = 0;\n    for (const row of rows) {\n      row.hidden = kind !== 'all' && kind !== row.dataset.kind;\n      if (!row.hidden) row.querySelector('.num').textContent = String(++n).padStart(2, '0');\n      list.append(row);\n    }\n  }\n  enable();\n  doc.addEventListener('redraw', enable);\n  doc.addEventListener('change', (e) => { if (e.target.matches('.tools select')) arrange(); });\n  doc.addEventListener('click', (e) => {\n    const button = e.target.closest('.tools button');\n    if (!button) return;\n    if (button.dataset.filter) doc.querySelector('select').value = button.dataset.filter;\n    else doc.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b === button));\n    arrange();\n  });\n}\n", interview: "// The line lifted out of the interview. Each press swaps in another of their answers.\nexport function interview(doc) {\n  const win = doc.defaultView;\n\n  doc.addEventListener('click', (e) => {\n    const pull = e.target.closest('[data-pulls]');\n    if (!pull || pull.classList.contains('leaving')) return;\n    const all = JSON.parse(pull.dataset.pulls), said = pull.querySelector('.said'), about = pull.querySelector('.about');\n    const [answer, label] = all[(all.findIndex(([a]) => a === said.textContent) + 1) % all.length];\n    const swap = () => { said.textContent = answer; about.textContent = label; pull.classList.remove('leaving'); };\n    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();\n    // Out, then in: the old line fades and drops a little, and the new one rises into its place\n    pull.classList.add('leaving');\n    win.setTimeout(swap, 200);\n  });\n}\n", letter: "// A pen lifts between strokes. Longer strokes take more of the time.\nexport function letter(doc) {\n  const win = doc.defaultView;\n  doc.addEventListener('click', (event) => {\n    const signature = event.target.closest('.signature');\n    if (!signature || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    const paths = [...signature.querySelectorAll('path')];\n    const lengths = paths.map((path) => path.getTotalLength());\n    const total = lengths.reduce((sum, length) => sum + length, 0);\n    if (!total) return;\n    let delay = 0;\n    paths.forEach((path, i) => {\n      const duration = 950 * lengths[i] / total;\n      path.getAnimations().forEach((a) => a.cancel());\n      path.animate({ strokeDasharray: ['1', '1'], strokeDashoffset: [1, 0] }, { duration, delay, fill: 'backwards' });\n      delay += duration;\n    });\n  });\n}\n", loom: "export function loom(doc) {\n  doc.addEventListener('click', (event) => {\n    const button = event.target.closest('button');\n    if (!button) return;\n    const cloth = button.querySelector('.cloth');\n    const next = (+cloth.getAttribute('fill').match(/\\d/)[0] + 1) % 3;\n    const old = cloth.cloneNode();\n    cloth.parentNode.querySelectorAll('.previous').forEach((layer) => layer.remove());\n    old.setAttribute('class', 'previous');\n    cloth.setAttribute('fill', 'url(#cloth-' + next + ')');\n    if (doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    cloth.after(old);\n    old.animate({ clipPath: ['inset(0)', 'inset(100% 0 0)'] }, { duration: 620, easing: 'steps(36)', fill: 'forwards' })\n      .finished.then(() => old.remove());\n  });\n}\n", notebook: "// The ribbon in the margin keeps your place. It slides to the piece of writing you open, and it's\n// still there when you come back another day.\nexport function notebook(doc) {\n  const win = doc.defaultView;\n  const kept = () => { try { return win.localStorage.getItem('place'); } catch { return null; } };\n  const keep = (id) => { try { win.localStorage.setItem('place', id); } catch { /* it lasts until the page closes */ } };\n  let at = kept();\n\n  // Lay the ribbon beside the piece it's keeping, or the first one\n  const lay = () => {\n    const main = doc.querySelector('main'), piece = (at && doc.getElementById(at)) || doc.querySelector('.writing article');\n    if (main && piece) main.style.setProperty('--place', `${piece.offsetTop}px`);\n  };\n  // Pieces opening and closing move everything under them, and the ribbon has to follow\n  const follow = new win.ResizeObserver(lay);\n  const arrive = () => {\n    const piece = at && doc.getElementById(at)?.querySelector('details');\n    if (piece) piece.open = true;\n    follow.disconnect();\n    if (doc.querySelector('main')) follow.observe(doc.querySelector('main'));\n    lay();\n  };\n  arrive();\n  doc.addEventListener('redraw', arrive);\n\n  doc.addEventListener('click', (e) => {\n    const piece = e.target.closest('.writing summary')?.closest('article');\n    if (!piece || piece.querySelector('details').open) return;\n    at = piece.id;\n    keep(at);\n    lay();\n  });\n\n  // Paper can't be pressed, so every piece is opened for the printer and closed again after\n  win.addEventListener('beforeprint', () => doc.querySelectorAll('.writing details:not([open])').forEach((d) => { d.open = true; d.dataset.shut = ''; }));\n  win.addEventListener('afterprint', () => doc.querySelectorAll('.writing details[data-shut]').forEach((d) => { d.open = false; delete d.dataset.shut; }));\n}\n", now: "// On arrival, the things being said no to are crossed out one after another, the way a pen would do it.\nexport function now(doc) {\n  const win = doc.defaultView;\n  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n\n  const lines = [...doc.querySelectorAll('.no li')];\n  // Each line starts out clean, then loses that a little after the one before it\n  lines.forEach((line) => line.classList.add('undrawn'));\n  lines.forEach((line, i) => win.setTimeout(() => line.classList.remove('undrawn'), 500 + i * 380));\n}\n", poster: "export function poster(doc) {\n  doc.addEventListener('click', (event) => {\n    const emblem = event.target.closest('.emblem');\n    if (!emblem) return;\n    const wheel = emblem.querySelector('.turn');\n    wheel.style.rotate = (parseFloat(wheel.style.rotate || '0') + 495) + 'deg';\n  });\n}\n", resume: "// The Print button. For a moment the page turns into the white sheet it's about to be, and then it prints.\nexport function resume(doc) {\n  const win = doc.defaultView;\n\n  // The button only makes sense where there's a script to press it, so it starts out hidden\n  const show = () => doc.querySelectorAll('[data-print]').forEach((button) => { button.hidden = false; });\n  show();\n  doc.addEventListener('redraw', show);\n\n  const back = () => doc.querySelector('main.sheet')?.classList.remove('sheet');\n  win.addEventListener('afterprint', back);\n\n  doc.addEventListener('click', (e) => {\n    if (!e.target.closest('[data-print]')) return back();\n    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;\n    doc.querySelector('main').classList.add('sheet');\n    // Most browsers wait inside print() until the printing is over, so the sheet can be put away right after\n    win.setTimeout(() => { win.print(); win.setTimeout(back, 400); }, still ? 0 : 650);\n  });\n}\n", scrapbook: "// Prints turn over on their own, because each is a <details> and the style sheet animates it opening.\n// A <details> shuts in an instant though, so turning a print back to its photo is done here.\nexport function scrapbook(doc) {\n  const win = doc.defaultView;\n\n  doc.addEventListener('click', (e) => {\n    const print = e.target.closest('figure summary')?.closest('figure'), back = print?.querySelector('details');\n    if (!back?.open || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n    e.preventDefault();\n    if (print.classList.contains('turning')) return;\n    print.classList.add('turning');\n    back.addEventListener('animationend', () => { back.open = false; print.classList.remove('turning'); }, { once: true });\n  });\n}\n", shelf: "// Each row has its own reading space. With the script off all the notes stay in the page.\nexport function shelf(doc) {\n  function open(book, toggle = false) {\n    const row = book.closest('section');\n    const selected = toggle && book.getAttribute('aria-expanded') === 'true' ? null : book;\n    row.querySelectorAll('button').forEach((button) => button.setAttribute('aria-expanded', button === selected));\n    row.querySelectorAll('article').forEach((note) => note.classList.toggle('open', note.id === selected?.getAttribute('aria-controls')));\n    row.classList.add('ready');\n  }\n  const arrange = () => doc.querySelectorAll('.books [aria-expanded=true]').forEach((book) => open(book));\n  arrange();\n  doc.addEventListener('redraw', arrange);\n  doc.addEventListener('click', (event) => {\n    const book = event.target.closest('.books button');\n    if (book) open(book, true);\n  });\n}\n", sleeve: "// Slide the vinyl record out of its sleeve on press, or when choosing a track from the liner notes.\nexport function sleeve(doc) {\n  const toggle = (stage, force) => {\n    const open = force ?? !stage.classList.contains('is-open');\n    stage.classList.toggle('is-open', open);\n    const btn = stage.querySelector('[data-pull]');\n    if (btn) btn.setAttribute('aria-expanded', String(open));\n  };\n\n  doc.addEventListener('click', (e) => {\n    const pull = e.target.closest('[data-pull]');\n    if (pull) {\n      const stage = pull.closest('[data-stage]');\n      if (stage) toggle(stage);\n      return;\n    }\n\n    const play = e.target.closest('[data-play]');\n    if (play) {\n      const spread = play.closest('.spread');\n      const track = play.closest('.track');\n      if (!spread || !track) return;\n      const already = track.classList.contains('is-playing');\n      spread.querySelectorAll('.track').forEach((t) => {\n        t.classList.remove('is-playing');\n        t.querySelector('[data-play]')?.setAttribute('aria-pressed', 'false');\n      });\n      if (!already) {\n        track.classList.add('is-playing');\n        play.setAttribute('aria-pressed', 'true');\n        const stage = spread.querySelector('[data-stage]');\n        if (stage) toggle(stage, true);\n      }\n    }\n  });\n}\n", terminal: "// Buttons and typed commands use the same prompt. Nothing leaves the page.\nexport function terminal(doc) {\n  const win = doc.defaultView;\n  let history = [], at = 0, draft = '';\n  function enable() {\n    const prompt = doc.querySelector('.console');\n    if (!prompt || !prompt.hidden) return;\n    prompt.hidden = false;\n    const hello = doc.querySelector('[data-hellos]');\n    if (hello) hello.hidden = true;\n    doc.querySelectorAll('[data-command]').forEach((section) => { section.hidden = true; });\n    history = [];\n    at = 0;\n  }\n  function run(value) {\n    const typed = value.trim();\n    if (!typed) return;\n    const main = doc.querySelector('main'), input = doc.querySelector('#cmd');\n    const echo = doc.querySelector('.echo'), answer = doc.querySelector('.answer');\n    const commands = [...doc.querySelectorAll('[data-run]')];\n    const key = typed.toLowerCase();\n    const cmd = new Map([['ls', 'help'], ['?', 'help'], ['about', 'whoami'], ['cls', 'clear'], ['deck', 'notes']]).get(key) || key;\n    history.push(typed);\n    at = history.length;\n    input.value = draft = '';\n    echo.hidden = cmd === 'clear';\n    echo.textContent = '~ $ ' + typed;\n    answer.textContent = '';\n    const sections = [...doc.querySelectorAll('[data-command]')];\n    const selected = sections.find((section) => section.dataset.command === cmd);\n    sections.forEach((section) => { section.hidden = section !== selected; });\n    commands.forEach((button) => button.setAttribute('aria-pressed', button.dataset.run === cmd));\n    let result = selected;\n    const addresses = doc.querySelector('.addresses'), hello = doc.querySelector('[data-hellos]');\n    addresses.replaceChildren();\n    if (cmd === 'links' && doc.querySelector('.find')) {\n      for (const link of doc.querySelectorAll('.find a')) {\n        const address = link.cloneNode();\n        address.textContent = link.getAttribute('href');\n        addresses.append(address);\n      }\n      result = addresses;\n    } else if (cmd === 'hello' && hello) {\n      const ways = JSON.parse(hello.dataset.hellos);\n      const index = Number(hello.dataset.index || 0);\n      answer.textContent = ways[index];\n      hello.dataset.index = (index + 1) % ways.length;\n    } else if (cmd === 'whoami') answer.textContent = doc.querySelector('h1').textContent;\n    else if (cmd === 'time' && doc.querySelector('.clock')) answer.textContent = doc.querySelector('.clock').textContent;\n    else if (cmd === 'theme') {\n      const root = doc.documentElement;\n      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : win.matchMedia('(prefers-color-scheme: dark)').matches;\n      root.dataset.theme = dark ? 'light' : 'dark';\n      answer.textContent = root.dataset.theme;\n    } else if (!selected && cmd !== 'clear') {\n      if (main.dataset.secret.toLowerCase() === key && main.dataset.says) answer.textContent = main.dataset.says;\n      else {\n        const words = ['whoami', ...commands.map((b) => b.dataset.run), doc.querySelector('.clock') && 'time', 'theme', 'clear'];\n        answer.textContent = (cmd === 'help' ? '' : '? ') + words.filter(Boolean).join('  ');\n      }\n    }\n    answer.hidden = !answer.textContent;\n    result ||= answer;\n    if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) {\n      result.getAnimations().forEach((a) => a.cancel());\n      result.animate({ opacity: [.15, 1], translate: ['0 .4rem', '0 0'] }, { duration: 170, easing: 'ease-out' });\n    }\n  }\n  enable();\n  doc.addEventListener('redraw', enable);\n  doc.addEventListener('submit', (e) => {\n    e.preventDefault();\n    run(doc.querySelector('#cmd').value);\n  });\n  doc.addEventListener('click', (e) => {\n    const button = e.target.closest('[data-run]');\n    if (button) run(button.dataset.run);\n  });\n  doc.addEventListener('keydown', (e) => {\n    if (!e.target.matches('#cmd') || e.isComposing) return;\n    if (e.key === 'Escape') e.target.value = '';\n    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;\n    e.preventDefault();\n    if (at === history.length) draft = e.target.value;\n    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));\n    e.target.value = history[at] ?? draft;\n  });\n}\n", trail: "export function trail(doc) {\n  function choose(stop, toggle = false) {\n    const stage = stop.closest('.stage');\n    const stops = [...stage.querySelectorAll('button')];\n    const previous = stops.findIndex((button) => button.getAttribute('aria-expanded') === 'true');\n    const index = toggle && stops[previous] === stop ? -1 : stops.indexOf(stop);\n    stops.forEach((button, i) => button.setAttribute('aria-expanded', i === index));\n    stage.querySelectorAll('.pin').forEach((pin, i) => pin.classList.toggle('on', i === index));\n\n    // Trace one stretch at a time, working backwards when retracing the route.\n    const duration = 550 / Math.max(1, Math.abs(index - previous));\n    stage.querySelectorAll('.track').forEach((leg, i) => {\n      const order = index > previous ? i - Math.max(0, previous) : previous - 1 - i;\n      leg.style.transitionDuration = duration + 'ms';\n      leg.style.transitionDelay = Math.max(0, order) * duration + 'ms';\n      leg.classList.toggle('on', i < index);\n    });\n    stage.classList.add('ready');\n  }\n  const draw = () => doc.querySelectorAll('.stage [aria-expanded=true]').forEach((stop) => choose(stop));\n  draw();\n  doc.addEventListener('redraw', draw);\n  doc.addEventListener('click', (event) => {\n    const stop = event.target.closest('.stage button');\n    if (stop) choose(stop, true);\n  });\n}\n", view: "// The view out your window, drawn one square at a time. The sky follows the clock where you are.\nexport function view(doc) {\n  const win = doc.defaultView, still = win.matchMedia('(prefers-reduced-motion: reduce)');\n\n  // Hours since midnight there, 13.5 for half past one\n  const hourThere = (zone) => {\n    const at = (timeZone) => new win.Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).split(':');\n    let [h, m] = at();\n    try { [h, m] = at(zone || undefined); } catch { /* not a real time zone, so the computer's own will do */ }\n    return h % 24 + m / 60;\n  };\n\n  // The sky at each hour, from the top down to the horizon. The hours between are a mix\n  const SKY = [\n    [0, '#0b1030', '#161f4a', '#2b3768'], [5, '#10163c', '#2b3064', '#5b4f82'], [6.5, '#48589a', '#d58fa0', '#ffd6a3'], [8.5, '#58a6e4', '#93cdf4', '#e3f3fb'],\n    [16.5, '#4d9ade', '#92c8ee', '#f3ecd6'], [18.8, '#4a3f86', '#dd6f7c', '#ffb768'], [20.5, '#141a42', '#2d3166', '#59497c'], [24, '#0b1030', '#161f4a', '#2b3768'],\n  ];\n  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));\n  const mix = (a, b, t) => {\n    const end = rgb(b);\n    return '#' + rgb(a).map((v, i) => Math.round(v + (end[i] - v) * t).toString(16).padStart(2, '0')).join('');\n  };\n  const clamp = (v) => Math.max(0, Math.min(1, v));\n  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));\n  // The same \"random\" number for the same n, so trees and windows stay where they are\n  const rand = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };\n  // A rolling line, for hills and ridges\n  const roll = (x, size, seed) => {\n    const i = Math.floor(x / size), t = smooth(x / size - i);\n    return rand(i + seed) * (1 - t) + rand(i + 1 + seed) * t;\n  };\n  // How much of the page counts as bright, 0 to 1, to pick letters that can be read on it\n  const bright = (c) => rgb(c).map((v) => (v / 255) ** 2.2).reduce((n, v, i) => n + v * [.21, .72, .07][i], 0);\n  // The land is always this many squares tall. The sky takes the rest of the window\n  const H = 96;\n\n  // Two sheets, the sky behind the name and the land in front of it\n  function paint(outside, hour, t) {\n    const [back, front] = outside.querySelectorAll('canvas'), { width, height } = outside.getBoundingClientRect();\n    const scale = width < 600 ? 2 : width < 1000 ? 3 : 4, W = Math.ceil(width / scale), up = Math.max(0, Math.ceil(height / scale) - H);\n    for (const [sheet, tall] of [[back, H + up], [front, H]]) {\n      if (sheet.width !== W || sheet.height !== tall) { sheet.width = W; sheet.height = tall; }\n      sheet.style.blockSize = `${tall * scale}px`;\n      sheet.getContext('2d').clearRect(0, 0, W, tall);\n    }\n    let g = back.getContext('2d');\n    const mid = W >> 1;\n    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };\n    g.setTransform(1, 0, 0, 1, 0, up);\n\n    const next = SKY.findIndex(([at]) => at > hour), a = SKY[next - 1], b = SKY[next], k = (hour - a[0]) / (b[0] - a[0]);\n    const [top, middle, low] = [1, 2, 3].map((i) => mix(a[i], b[i], k));\n    const night = hour < 12 ? 1 - smooth((hour - 5) / 2.5) : smooth((hour - 17.8) / 2.6);\n    // Things on the ground go dark at night, and pale with distance\n    const colors = new Map();\n    function lit(c, far = 0) {\n      const key = c + far;\n      if (!colors.has(key)) colors.set(key, mix(mix(c, low, far), '#0c1230', night * .67));\n      return colors.get(key);\n    }\n    const LAMP = '#ffd98a', horizon = 66;\n\n    const letters = (behind) => (bright(behind) > .184 ? '#05070f' : '#ffffff');\n    outside.style.setProperty('--on-top', letters(top));\n    outside.style.setProperty('--on-sky', letters(middle));\n\n    // Sky in soft bands\n    const bands = Array.from({ length: 23 }, (_, n) => n < 12 ? mix(top, middle, n / 12) : mix(middle, low, (n - 12) / 10));\n    for (let y = -up; y < H; y++) {\n      const v = Math.min(1, (y + up) / (horizon + up)), band = Math.floor(v * 22), at = v * 22 - band;\n      box(0, y, W, 1, bands[band]);\n      if (at > 0.5) for (let x = y % 2; x < W; x += 2) box(x, y, 1, 1, bands[band + 1]);\n    }\n    for (let i = 0; i < W * (H + up) / 380; i++) {\n      const glow = night * (0.35 + 0.65 * rand(i * 3)) * (Math.sin(t / 900 + i * 7) > -0.92 ? 1 : 0.3);\n      if (glow > 0.3) {\n        const x = rand(i) * W, y = 3 - up + rand(i + 500) * (up + 49);\n        if (glow > .89) {\n          box(x - 1, y, 3, 1, '#818bc1');\n          box(x, y - 1, 1, 3, '#818bc1');\n        }\n        box(x, y, 1, 1, mix(middle, '#ffffff', glow * .9));\n      }\n    }\n    // The sun crosses by day and the moon by night\n    const day = (hour - 6) / 13.4, dark = ((hour + 24 - 19.4) % 24) / 10.6;\n    const orb = (p, r, c, halo) => {\n      const x = mid + (p - .5) * Math.min(W, 340) * .86, y = horizon + 4 - Math.sin(p * Math.PI) * (48 + up * .72);\n      for (const [grow, amount] of [[8, 0.12], [3, 0.28], [0, 1]]) {\n        for (let j = -r - grow; j <= r + grow; j++) {\n          const half = Math.floor(Math.sqrt((r + grow + 0.4) ** 2 - j * j));\n          g.globalAlpha = amount * (grow ? halo : 1); box(x - half, y + j, half * 2 + 1, 1, c);\n        }\n      }\n      g.globalAlpha = 1;\n      return x;\n    };\n    let light = null;\n    if (day > 0 && day < 1) light = orb(day, 9, mix('#ffcf7a', '#fff7d6', smooth(Math.sin(day * Math.PI) * 1.4)), 0.8);\n    else if (dark > 0 && dark < 1) light = orb(dark, 7, '#f3efdd', 0.35);\n    // A few low banks of cloud. Leave a patch of clear sky around the sun.\n    for (let i = 0; i < Math.ceil(W / 80) + 1; i++) {\n      const wide = 18 + Math.round(rand(i + 40) * 22), x = ((i * 80 + rand(i) * 55 + t / 320) % (W + 80)) - 60, y = 30 - rand(i + 9) * (8 + up * .8);\n      const opacity = light === null ? 1 : smooth((Math.abs(x + wide / 2 - light) - wide / 2) / 11);\n      g.globalAlpha = opacity;\n      const c = mix(middle, mix('#ffffff', '#5a6496', night), .72 - night * .5);\n      box(x, y, wide, 2, c);\n      box(x + 4, y - 2, wide * 0.5 | 0, 2, c);\n      box(x + wide * 0.3, y - 3, wide * 0.3 | 0, 1, c);\n      box(x - 5, y + 2, wide + 3, 1, mix(c, middle, 0.45));\n    }\n\n    g.globalAlpha = 1;\n    if (night < .6) {\n      for (let i = 0; i < 3; i++) {\n        const x = mid - Math.min(85, W * .32) + i * 8 + t / 550, y = 33 - (up * .45 | 0) - (i === 1 ? 4 : 0);\n        const wing = lit('#384974', .25);\n        box(x, y, 1, 1, wing);\n        box(x - 2, y - 1, 2, 1, wing);\n        box(x + 1, y - 1, 2, 1, wing);\n      }\n    }\n\n    // From here on it's the land, on the sheet in front of the name\n    g = front.getContext('2d');\n\n    // Things that grow in more than one view.\n    const fir = (x, y, h, c) => {\n      for (let j = 0; j < h; j++) {\n        const half = Math.floor((j % 4) * 0.5 + j * 0.24);\n        box(x - half, y - h + j, half * 2 + 1, 1, c);\n      }\n      box(x, y, 1, 2, lit('#4a3327'));\n    };\n    const tree = (x, y, r, c) => {\n      for (let j = -r; j <= r; j++) {\n        const half = Math.round(Math.sqrt(r * r - j * j) + rand(x + j) * 1.4);\n        box(x - half, y - r + j, half * 2, 1, j < -r * 0.2 ? mix(c, low, 0.22) : c);\n      }\n      box(x, y, 1, 4, lit('#5a3d2b'));\n    };\n    const ground = (height, colour) => {\n      for (let x = 0; x < W; x++) {\n        const y = Math.round(height(x));\n        box(x, y, 1, H - y, colour);\n      }\n    };\n    const house = (x, y, wall, roof, i) => {\n      box(x, y - 5, 8, 5, lit(wall));\n      for (let j = 0; j < 4; j++) box(x - 1 + j, y - 6 - j, 10 - j * 2, 1, lit(roof));\n      box(x + 2, y - 4, 2, 2, night > 0.25 && rand(i) > 0.2 ? LAMP : lit('#51606e'));\n      box(x + 5, y - 3, 2, 3, lit('#5b4333'));\n    };\n\n    const scenes = {\n      mountains() {\n        ground((x) => 62 - roll(x, 26, 3) * 14 - roll(x, 9, 7) * 4, lit('#6f86a3', 0.42));\n        const peak = (cx, tall, wide, far) => {\n          for (let x = cx - wide; x <= cx + wide; x++) {\n            const y = Math.round(70 - tall * (1 - Math.abs(x - cx) / wide) ** 1.15 - roll(x, 5, cx) * 3), snow = Math.round(tall * 0.36 - Math.abs(x - cx) * 0.34 + roll(x, 3, 60) * 7);\n            box(x, y, 1, H - y, lit(x < cx + roll(x, 4, 9) * 5 ? '#7489a4' : '#4f627f', far));\n            if (snow > 0) box(x, y, 1, snow, lit(x < cx + roll(x, 3, 2) * 4 ? '#ffffff' : '#c3d2e6', far * 0.4));\n          }\n        };\n        peak(mid - 74, 30, 54, .26);\n        peak(mid + 92, 26, 50, .3);\n        peak(mid + 24, 44, 73, .08);\n        ground((x) => 76 - roll(x, 30, 21) * 6, lit('#4d7a5c', 0.12));\n        for (let i = 0; i < W / 5; i++) fir(i * 5 + rand(i) * 4, 82 + rand(i + 3) * 3, 9 + (rand(i + 70) * 8 | 0), lit('#2f6150', 0.06));\n        // A tarn, with ripples catching the last light.\n        box(0, 84, W, 12, lit('#52849a'));\n        for (let i = 0; i < W / 2; i++) box(rand(i) * W, 84 + rand(i + 3) * 11, 4, 1, lit('#a8c6cd'));\n        ground((x) => 97 - Math.abs(x - mid) / 9 - roll(x, 40, 33) * 3, lit('#3c5f43'));\n        for (let i = 0; i < W / 9; i++) if (Math.abs(i * 9 - mid) > 34) fir(i * 9 + rand(i + 20) * 7, 93, 15 + (rand(i + 7) * 16 | 0), lit('#1f4238'));\n      },\n      city() {\n        const block = (x, w, h, c, far, i) => {\n          const y = 82 - h;\n          box(x, y, w, h + 14, lit(c, far));\n          box(x + w - 2, y, 2, h + 14, lit(mix(c, '#1b2340', 0.35), far));\n          if (rand(i + 5) > 0.6) box(x + (w >> 1), y - 5, 1, 5, lit('#4b5872', far));\n          const pane = night > .2 ? mix(lit(c, far), LAMP, .35 + .65 * night) : lit('#dcebf5', far);\n          for (let wy = y + 3; wy < 80; wy += 4) {\n            for (let wx = x + 2; wx < x + w - 3; wx += 3) {\n              if (rand(wx * 3.1 + wy * 7 + i) < .25 + night * .34) box(wx, wy, 1, 2, pane);\n            }\n          }\n        };\n        for (let i = 0, x = -4; x < W; i++) {\n          const w = 9 + (rand(i) * 9 | 0);\n          block(x, w, 14 + rand(i + 30) * 26 + 10 * Math.max(0, 1 - Math.abs(x - mid) / 80), '#8ea2bd', 0.46, i);\n          x += w + 1;\n        }\n        for (let i = 0, x = -9; x < W; i++) {\n          const w = 12 + (rand(i + 90) * 12 | 0), tall = 14 + rand(i + 130) * 22 + 22 * Math.max(0, 1 - Math.abs(x + 6 - mid) / 70);\n          block(x, w, tall, ['#5f7391', '#7d6f7f', '#4c617f', '#8a7468'][i % 4], 0.08, i + 400);\n          x += w + (rand(i + 8) * 9 | 0);\n        }\n        box(0, 84, W, 12, lit('#49525f')); box(0, 84, W, 1, lit('#8d95a0'));\n        for (let i = 0; i < W / 26 + 1; i++) {\n          tree(i * 26 + 7, 83, 4, lit('#3f7350'));\n          box(i * 26 + 18, 75, 1, 10, lit('#2a303c'));\n          box(i * 26 + 17, 74, 3, 1, night > 0.2 ? LAMP : lit('#c9ced6'));\n        }\n        for (let x = 0; x < W; x += 12) box(x, 90, 6, 1, lit('#c9c3a4'));\n        const bus = Math.round((W * .25 + hour * (W + 28) / 24) % (W + 28)) - 26;\n        box(bus, 78, 24, 10, lit('#ca4738'));\n        box(bus, 79, 24, 1, lit('#ffeac3'));\n        for (let x = 1; x < 24; x += 4) box(bus + x, 81, 3, 3, night > .35 ? LAMP : '#4e6574');\n        for (const x of [3, 18]) box(bus + x, 87, 3, 3, '#12192d');\n        box(bus + 23, 85, 1, 2, LAMP);\n      },\n      sea() {\n        ground((x) => 68 - (x > mid + 30 ? roll(x, 30, 5) * 12 * smooth((x - mid - 30) / 60) : 0) - (x < mid - 70 ? roll(x, 24, 8) * 8 * smooth((mid - 70 - x) / 50) : 0), lit('#6f8a97', 0.4));\n        for (let y = 67; y < H; y++) box(0, y, W, 1, mix(mix(low, '#2e6f97', 0.42 + (y - 67) / 60), '#0c1a3c', night * 0.62));\n        const foam = mix(low, night > .5 ? '#33538a' : '#ffffff', .28);\n        for (let i = 0; i < W * 1.1; i++) {\n          const y = 68 + rand(i + 800) ** 1.5 * 27;\n          box((rand(i) * (W + 20) + t / 1800 * (0.4 + y / 90)) % (W + 10) - 5, y, 2 + ((y - 66) / 7 | 0), 1, foam);\n        }\n        if (light !== null) for (let y = 67; y < H; y++) {\n          const w = 1 + rand(y * 3 + (t / 700 | 0)) * (2 + (y - 66) / 3);\n          if (rand(y * 5 + (t / 900 | 0)) > 0.25) box(light - w + (rand(y + (t / 800 | 0)) - 0.5) * 5, y, w * 2 | 0 || 1, 1, night > 0.5 ? '#cfd6ea' : '#fff0c4');\n        }\n        const boat = W * .26 + t / 600, bob = Math.sin(t / 1100) > 0 ? 1 : 0;\n        for (let j = 0; j < 13; j++) {\n          box(boat + 1, 63 + j + bob, 1 + (j * 0.55 | 0), 1, lit('#fbf6ea'));\n          if (j > 3) box(boat - (j * 0.34 | 0), 63 + j + bob, j * 0.34 | 0, 1, lit('#e2684a'));\n        }\n        box(boat - 6, 77 + bob, 15, 1, lit('#7b4a30')); box(boat - 5, 78 + bob, 12, 1, lit('#5b3423'));\n        // The lighthouse stands on the headland.\n        const lx = mid + Math.min(96, mid - 20);\n        for (let x = lx - 26; x < W; x++) {\n          const y = 82 - Math.round(8 * smooth((x - lx + 26) / 20) + roll(x, 6, 4) * 3);\n          box(x, y, 1, H - y, lit('#64594f'));\n          box(x, y, 1, 2, lit('#6d9360'));\n        }\n        for (let j = 0; j < 27; j++) box(lx - 2 - (j / 9 | 0) * 0.5, 45 + j, 5 + (j / 13 | 0), 1, lit((j / 6 | 0) % 2 ? '#d4503f' : '#f7f1e4'));\n        box(lx - 3, 44, 7, 1, lit('#2c3342'));\n        box(lx - 1, 40, 3, 4, night > 0.2 ? '#fff0b8' : lit('#b9cbd6'));\n        box(lx - 2, 39, 5, 1, lit('#c0402f'));\n        if (night > 0.2) {\n          const turn = Math.cos(t / 2600);\n          g.globalAlpha = 0.17 * night;\n          for (let i = 3; i < 90; i++) {\n            const w = 1 + i * 0.13;\n            box(lx + i * turn, 42 - w / 2, 1, w, '#fff0b8');\n          }\n          g.globalAlpha = 1;\n        }\n      },\n      fields() {\n        ground((x) => 65 - roll(x, 40, 2) * 6, lit('#7f9a86', 0.36));\n        for (let i = 0; i < W / 7; i++) if (rand(i + 60) > 0.35) tree(i * 7 + rand(i) * 5, 66, 2 + (rand(i + 4) * 3 | 0), lit('#5c8a63', 0.22));\n        ground((x) => 69 + roll(x, 60, 12) * 2, lit('#d6ae55'));\n        for (let i = -40; i < 40; i++) for (let y = 71; y < H; y++) box(mid + i * (3 + (y - 66) * 0.52), y, 1 + ((y - 66) / 10 | 0), 1, lit(i % 2 ? '#b98a3b' : '#ecca78'));\n        // The white fence, barn and silo.\n        const bx = Math.max(8, mid - 46);\n        for (let x = 0; x < W; x += 9) {\n          box(x, 73, 1, 5, lit('#6d503a'));\n          box(x, 74, 9, 1, lit('#e9dab1'));\n        }\n        box(bx, 58, 18, 13, lit('#ad3a2f'));\n        for (let j = 0; j < 7; j++) box(bx - 1 + j, 57 - j, 20 - j * 2, 1, lit(j > 3 ? '#54404a' : '#6b5058'));\n        box(bx + 6, 64, 6, 7, lit('#5c2420'));\n        box(bx + 7, 54, 4, 3, night > 0.25 ? LAMP : lit('#f5ead6'));\n        box(bx + 21, 51, 6, 20, lit('#d3dade'));\n        box(bx + 25, 51, 2, 20, lit('#98a5b0'));\n        box(bx + 22, 49, 4, 2, lit('#6d7c8c'));\n        house(mid + 52, 71, '#f3ead8', '#5b6b80', 3);\n        tree(mid + 66, 68, 6, lit('#4a7d4e'));\n        tree(mid + 44, 69, 4, lit('#568b55'));\n        for (let i = 0; i < W / 3; i++) {\n          const x = i * 3 + rand(i) * 2, h = 5 + rand(i + 50) * 7 | 0;\n          box(x, H - h, 1, h, lit('#5f8f4a'));\n          if (rand(i + 80) > 0.72) box(x - 1, H - h - 1, 3, 2, lit(['#f2c230', '#e2574c', '#f6f0e2'][i % 3]));\n        }\n      },\n      desert() {\n        ground((x) => 64 - roll(x, 34, 6) * 5, lit('#b98a8d', 0.42));\n        const mesa = (x, w, h, far) => {\n          for (let j = 0; j < h + 12; j++) {\n            const slope = j > h * 0.5 ? (j - h * 0.5) * 0.9 : 0, c = (j / 4 | 0) % 2 ? '#c06a45' : '#a95638';\n            box(x - slope, 72 - h + j, w + slope * 2 | 0, 1, lit(c, far));\n            box(x + w * 0.66 + slope * 0.5, 72 - h + j, w * 0.34 + slope * 0.5 | 0, 1, lit(mix(c, '#5c2c30', 0.36), far));\n          }\n        };\n        mesa(mid - 100, 38, 24, 0.24);\n        mesa(mid + 46, 26, 31, 0.16);\n        mesa(mid + 82, 11, 22, 0.16);\n        mesa(mid - 34, 13, 16, 0.3);\n        ground((x) => 75 - roll(x, 50, 14) * 5, lit('#dc9c63'));\n        ground((x) => 85 - roll(x, 44, 24) * 6, lit('#e8b277'));\n        const cactus = (x, y, h) => {\n          const c = lit('#3f7d57'), s = lit('#2c5f45');\n          box(x, y - h, 3, h, c);\n          box(x + 2, y - h, 1, h, s);\n          box(x - 4, y - h * 0.6, 4, 2, c);\n          box(x - 4, y - h * 0.85, 2, h * 0.27 | 0, c);\n          box(x + 3, y - h * 0.46, 4, 2, c);\n          box(x + 5, y - h * 0.75, 2, h * 0.3 | 0, s);\n        };\n        for (let i = 0; i < W; i++) {\n          const x = rand(i + 23) * W, y = 82 + rand(i) * 14;\n          box(x, y, 2, 1, lit(i % 3 ? '#d99962' : '#f4c585'));\n        }\n        cactus(mid - 62, 90, 24); cactus(mid + 22, 84, 13); cactus(mid + 112, 92, 28); cactus(mid - 128, 85, 15);\n        for (let i = 0; i < W / 11; i++) {\n          const x = rand(i + 31) * W, y = 84 + rand(i + 77) * 11;\n          box(x, y, 3, 1, lit('#7f8f56'));\n          box(x + 1, y - 1, 1, 1, lit('#a3ac6a'));\n        }\n      },\n      hills() {\n        ground((x) => 64 - roll(x, 44, 9) * 12, lit('#83a48f', 0.4));\n        ground((x) => 73 - roll(x, 52, 19) * 13, lit('#6d9f68', 0.18));\n        const near = (x) => 84 - roll(x, 60, 28) * 13;\n        for (let i = 0; i < W / 9; i++) if (rand(i + 14) > 0.4) tree(i * 9 + 3, 72 - roll(i * 9 + 3, 52, 19) * 13, 3 + (rand(i) * 2 | 0), lit('#4b8056', 0.12));\n        ground(near, lit('#5c9450'));\n        for (let i = 0; i < W / 34; i++) {\n          const x = i * 34 + 6 + (rand(i + 2) * 14 | 0), y = Math.round(Math.max(near(x), near(x + 8)));\n          house(x, y + 1, ['#f4ead7', '#e9c9a8', '#dfe5e6', '#f0d9c8'][i % 4], ['#b5523c', '#56697f', '#8a4a3a'][i % 3], i + 9);\n          if (i % 3 === 0) for (let j = 0; j < 6; j++) {\n            g.globalAlpha = 0.5 - j * 0.07;\n            box(x + 7 + Math.round(Math.sin(t / 1300 + j) + j * 0.7), y - 11 - j * 2, 2, 1, mix(low, '#ffffff', 0.5));\n          }\n          g.globalAlpha = 1;\n        }\n        ground((x) => 92 - roll(x, 30, 44) * 3, lit('#44773f'));\n        for (let i = 0; i < W; i += 3) box(i, 92 + rand(i) * 4, 1, 1, lit(i % 2 ? '#aab849' : '#91ae67'));\n        for (let i = 0; i < W / 22; i++) if (rand(i + 41) > 0.25) tree(i * 22 + 12, 90, 6 + (rand(i + 6) * 3 | 0), lit('#35663f'));\n      },\n    };\n    const scene = outside.dataset.view;\n    if (Object.hasOwn(scenes, scene)) scenes[scene]();\n    else scenes.hills();\n  }\n\n  // A quiet view costs one painting a minute. Only a press needs animation frames.\n  let frame = 0, back = 0;\n  function show(hours = 0) {\n    const outside = doc.querySelector('.outside');\n    if (!outside) return;\n    outside.classList.add('ready');\n    paint(outside, (hourThere(outside.dataset.clock) + hours) % 24, 0);\n    outside.querySelector('.day').hidden = false;\n  }\n  function reset() {\n    win.cancelAnimationFrame(frame);\n    win.clearTimeout(back);\n    frame = back = 0;\n    show();\n  }\n  doc.addEventListener('click', (event) => {\n    if (!event.target.closest('.day') || frame) return;\n    if (still.matches) {\n      show(6);\n      win.clearTimeout(back);\n      back = win.setTimeout(reset, 4000);\n      return;\n    }\n    const outside = doc.querySelector('.outside'), hour = hourThere(outside.dataset.clock);\n    const start = win.performance.now();\n    function day(now) {\n      const progress = (now - start) / 4000;\n      if (progress >= 1 || !outside.isConnected || still.matches) return reset();\n      const elapsed = smooth(progress);\n      paint(outside, (hour + 24 * elapsed) % 24, 4000 * Math.sin(elapsed * Math.PI));\n      frame = win.requestAnimationFrame(day);\n    }\n    frame = win.requestAnimationFrame(day);\n  });\n  doc.addEventListener('redraw', reset);\n  win.addEventListener('resize', reset);\n  win.setInterval(() => { if (!frame && !back) show(); }, 60000);\n  show();\n}\n", wall: "// The browser looks after Escape, keeping focus inside and returning it to the print.\nexport function wall(doc) {\n  const win = doc.defaultView;\n\n  // A wide photo gets more of its row than a tall one, which is how they all end up the same height\n  const fit = () => doc.querySelectorAll('.prints img').forEach((img) => {\n    const shape = () => img.naturalHeight && img.closest('figure').style.setProperty('--shape', (img.naturalWidth / img.naturalHeight).toFixed(3));\n    img.loading = 'eager';\n    if (img.complete) shape(); else img.addEventListener('load', shape, { once: true });\n  });\n  fit();\n  doc.addEventListener('redraw', fit);\n\n  const prints = () => [...doc.querySelectorAll('.prints figure')];\n  let at = 0;\n  function hang(i) {\n    at = (i + prints().length) % prints().length;\n    const image = prints()[at].querySelector('img').cloneNode(), words = prints()[at].querySelector('figcaption');\n    image.className = '';\n    doc.querySelector('dialog figure').replaceChildren(image, ...(words ? [words.cloneNode(true)] : []));\n  }\n  doc.addEventListener('click', (event) => {\n    const print = event.target.closest('.prints button'), frame = doc.querySelector('dialog');\n    if (print) {\n      hang(prints().indexOf(print.closest('figure')));\n      frame.showModal();\n      if (!win.matchMedia('(prefers-reduced-motion: reduce)').matches) frame.animate({ opacity: [0, 1] }, { duration: 180, easing: 'ease-out' });\n    } else if (event.target.closest('dialog figure')) frame.close();\n  });\n  // Left and right go along the wall, the way the page reads\n  doc.addEventListener('keydown', (event) => {\n    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];\n    if (!step || !doc.querySelector('dialog')?.open) return;\n    event.preventDefault();\n    hang(at + (doc.documentElement.dir === 'rtl' ? -step : step));\n  });\n}\n", work: "// Switch the large study beside the project list, with arrow keys and instant reduced motion.\nexport function work(doc) {\n  const pad = (n) => String(n + 1).padStart(2, '0');\n\n  const stage = () => {\n    doc.querySelectorAll('.board').forEach((board) => {\n      if (board.dataset.staged) return;\n      board.dataset.staged = '1';\n    });\n  };\n\n  const show = (board, index) => {\n    const picks = [...board.querySelectorAll('.pick')];\n    const studies = [...board.querySelectorAll('.study')];\n    if (!picks.length) return;\n    const at = Math.max(0, Math.min(index, picks.length - 1));\n    picks.forEach((p, i) => {\n      if (i === at) p.setAttribute('aria-current', 'true');\n      else p.removeAttribute('aria-current');\n    });\n    studies.forEach((s, i) => s.classList.toggle('is-on', i === at));\n    // Collapsing the preceding study can take the chosen title off the screen.\n    const pick = picks[at], box = pick.getBoundingClientRect();\n    if (box.top < 0 || box.bottom > doc.defaultView.innerHeight) pick.scrollIntoView({ block: 'nearest' });\n    const count = board.querySelector('.count');\n    if (count) count.textContent = `${pad(at)} / ${pad(picks.length - 1)}`;\n  };\n\n  stage();\n  doc.addEventListener('redraw', stage);\n\n  doc.addEventListener('click', (e) => {\n    const pick = e.target.closest('.board[data-staged] .pick');\n    if (!pick) return;\n    e.preventDefault();\n    show(pick.closest('.board'), Number(pick.dataset.pick));\n  });\n\n  doc.addEventListener('keydown', (e) => {\n    const pick = e.target.closest('.board[data-staged] .pick');\n    if (!pick) return;\n    const board = pick.closest('.board'), picks = [...board.querySelectorAll('.pick')];\n    const i = picks.indexOf(pick);\n    const next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: picks.length - 1 }[e.key];\n    if (next == null) return;\n    e.preventDefault();\n    const clamped = (next + picks.length) % picks.length;\n    picks[clamped].focus();\n    show(board, clamped);\n  });\n}\n" };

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
  const wide2 = (s, w) => s.padEnd(w);
  console.log(`Designs
${TEMPLATES.map((t) => `  ${wide2(t.id, 12)}${t.says}${NEEDS[t.id] ? ` Needs ${NEEDS[t.id][0]}.` : ""}`).join("\n")}
`);
  console.log(Object.entries(LOOKS).map(([k, all]) => `${wide2(k, 9)}${Object.keys(all).join(", ")}`).join("\n"));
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
  const f2 = readFileSync(join2(letters, path));
  return path.endsWith(".txt") ? String(f2) : `data:font/woff2;base64,${f2.toString("base64")}`;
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
