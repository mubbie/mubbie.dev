// ─── `credits`: whose ideas and maps this site borrowed ───

// Each did something first that this site does its own way
const INSPIRED = [
  [['Vitoria Lima', 'https://www.vitorialima.com/'], 'for the dock'],
  [['Dani Bauer', 'https://www.danizer.es/'], 'for the season on my photo, and the stickers and the postcard on /places'],
  [['Hal Lee', 'https://hallee.me/'], 'for the receipt, and the hop on the waterfront'],
  [['Andrew Nedimyer', 'https://www.nedimyer.xyz/'], 'for the pictures over my intro, the copy button by my email, mubbie.md, and chat reactions that move'],
  [['Thiago Costa', 'https://tcosta.com/'], 'for signing my photo'],
  [['Jermaine Antwi', 'https://antwi.dev/'], 'for the hellos from home'],
  [['Lando Norris', 'https://landonorris.com/'], 'for the fan of photos on /connect'],
  [['Zara Zhang', 'https://www.zarazhang.com/'], 'for seven books to read'],
  [['Calissa', 'https://calissa.ai/'], 'for five more'],
  [['Fortune Emmanuel-King', 'https://fortuneking.dev/'], 'for git log and make site'],
  [['T3 Code', 'https://t3.codes/'], 'for steal'],
  [['Raycast', 'https://www.raycast.com/'], 'for confetti'],
  [['Lanternwick', 'https://lanternwick.framer.website/'], 'for windows that light up at night'],
  [['The Solenne', 'https://solenne-tower-demo.vercel.app/'], 'for more of the same'],
  [['Bao To', 'https://www.baothiento.com/'], 'for the ducks'],
  [['Dan Hollick', 'https://www.makingsoftware.com/'], 'for pulling a picture into its layers'],
  [['Josh Cornfield', 'https://weather.com/2026/11/18/news/weather/gta-6-weather-forecast'], 'at weather.com, for a story about the weather in GTA VI'],
  [['Grand Theft Auto VI', 'https://www.rockstargames.com/VI'], 'for the chase behind two of my essays'],
  [['The Space Needle', 'https://www.spaceneedle.com/newyears'], 'for New Year’s Eve on the waterfront'],
  [['Modern Font Stacks', 'https://modernfontstacks.com/'], 'for the letters in the site-making skill'],
  [['Sam Rose', 'https://read.samwho.dev/'], 'for the reading app that inspired Read'],
];
const STUDIED = [
  ['Felix Rieseberg', 'https://felixrieseberg.com/'],
  ['Lochie Axon', 'https://lochie.me/'],
  ['Brice Deguigne', 'https://bricelab.dev/'],
  ['Georgi Valkov', 'https://koigeorgi.com/'],
  ['Giulio Amato', 'https://giulioamato.dev/'],
  ['Arun Kumaar Sreenivasan', 'https://kiruk.in/'],
  ['Anil Kody', 'https://vnil.site/'],
  ['Suraj Nukala', 'https://lucidmach.com/'],
  ['Puru Raj Singh', 'https://pururajsingh.com/'],
  ['Daniel Zhang', 'https://yuxuanz.xyz/'],
  ['Bruno Simon', 'https://bruno-simon.com/'],
  ['Rauno Freiberg', 'https://rauno.me/'],
  ['David Ukauwa', 'https://commissioner.design/'],
  ['Manas J. Saloi', 'https://manassaloi.com/'],
  ['Cindy Ly', 'https://cindyly.design/'],
  ['Tom Johnson', 'https://tomjohn.design/'],
  ['Melike Turgut', 'https://meliketurgut.com/'],
  ['Yogi Suria', 'https://ysuriadesign.com/'],
  ['Pieter Levels', 'https://levels.io/'],
  ['Marc Lou', 'https://marclou.com/'],
  ['Jesse Zhou', 'https://jesse-zhou.com/'],
  ['Henry Heffernan', 'https://henryheffernan.com/'],
  ['Blood', 'https://blood-lang.org/'],
  ['Mayowa Alabi', 'https://shutabug.com/'],
  ['Sen Zheng', 'https://about.senbuzy.com/'],
  ['Lottie', 'https://lottie-portfolio.framer.website/'],
  ['Sébastien Neil', 'https://sebneil.com/'],
  ['Quang Dinh', 'https://www.quangdinh.im/'],
  ['Sagar K. Ghosh', 'https://codeofsagar.in/'],
  ['Janus Tiu', 'https://www.janustiu.com/'],
  ['Julia Alvarenga', 'https://www.juliaalvarenga.com/'],
  ['Danilo De Marco', 'https://www.danilodemarco.com/'],
  ['Arthur Chen', 'https://arthurchen.net/'],
  ['Urja Srivastava', 'https://www.urjasrivastava.com/'],
];
const FOUND = [
  ['portfolios.here', 'https://portfolios.here/'],
  ['Kathy Liu’s thread', 'https://x.com/kathyyyyliu/status/2127253765044728090'],
  ['Brian Lovin’s list', 'https://brianlovin.com/sites'],
  ['KP’s list', 'https://thisiskp.com/essays/favorite-personal-sites-from-my-followers/'],
  ['99 Sites', 'https://99sites.netlify.app/'],
];
const OSM = ['OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'];

const link = ([text, href]) => ({ text, href });
// "A, B and C", with each a link, and no name split over two lines
const listed = (people) => people.flatMap((p, i) => [i === 0 ? '' : i === people.length - 1 ? ' and ' : ', ', link([p[0].replaceAll(' ', '\u00a0'), p[1]])]);

export function printCredits(out, trimmed) {
  // The same headings as help's
  const heading = (text) => out.addNode(Object.assign(document.createElement('div'), { className: 'terminal-help-head', textContent: text }), `# ${text}`);
  out.addLine('$', trimmed, null);
  heading('thank you to');
  for (const [who, what] of INSPIRED) out.addLinks([link(who), ` ${what}`]);
  heading('sites I studied');
  out.addLinks(listed(STUDIED));
  heading('where I found them');
  out.addLinks(listed(FOUND));
  heading('maps');
  out.addLinks(['the roads on /places are © ', link(OSM), ' and Natural Earth, routed with OSRM']);
  out.addLinks(['the Sunday run on /connect is © ', link(OSM), ', with the route from my own Strava runs']);
  out.addLinks(['the race hills on /connect come from courses on ', link(['Ride with GPS', 'https://ridewithgps.com/']), ', and from the Shamrock Run’s own map']);
}
