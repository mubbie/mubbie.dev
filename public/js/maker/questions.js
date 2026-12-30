// The questions, in the order they're asked. They were rewritten after trying the first set as five
// different people. Each asks for one real thing, since "what do you do?" gets a title and "last Tuesday" gets a story.
//   ask, note      the question and the small line under it
//   samples        one from each of five ordinary lives, so no example looks like the right answer
//   ways           other ways in, for someone who's stuck
//   kind           line, text, lines (one per line), rows, photo, photos, place, view, sign, choice or date
export const LIVES = 5;
export const QUESTIONS = [
  { id: 'name', kind: 'line', ask: 'What do people call you?', samples: ['Rosa', 'Kofi', 'Margaret', 'Mei', 'Jonas'], fill: 'given-name' },
  { id: 'full', kind: 'line', ask: 'And your full name?', note: 'Only if you want to be found by it.', fill: 'name' },
  { id: 'days', kind: 'text', ask: 'What do you do all day?', note: 'Skip the title. Say what happens.', thin: 'title',
    samples: ['I keep six people alive at a time, nights, at a hospital in Tucson.', 'Second year of biology, and four nights a week making pizza at Sal’s.', 'I taught English at Denfeld High for 34 years. Now I count birds.', 'I photograph about 40 weddings a year, mostly in Lisbon.', 'I look after the system that makes sure money sent is money received.'],
    ways: ['What did you do last Tuesday?', 'What do people come to you for?', 'Where would you be right now if you weren’t here?'] },
  { id: 'own', kind: 'text', ask: 'And when the day is yours?', note: 'One thing, said exactly. Not music. Which band, or which instrument.', thin: 'list',
    samples: ['I hike Mount Lemmon with a dog who hates hiking.', '140 hours into Elden Ring and still scared of the swamp.', 'I quilt. One for each grandchild, seven so far.', 'I walk Lisbon at six, before anyone is up.', 'I climb badly and bake a loaf every Sunday.'],
    ways: ['What did you do last Saturday?', 'What do you lose track of time doing?', 'What’s in your photos from this month that isn’t people?'] },
  { id: 'line', kind: 'line', ask: 'Say who you are in six words or fewer', thin: 'long', samples: ['Night nurse. Slow hiker.', 'Biology by day, dough by night.', 'Retired. Busier than ever.', 'Weddings, and empty streets.', 'Keeps the money moving.'] },
  { id: 'hellos', kind: 'lines', ask: 'How do you say hi?', note: 'One per line. If your family has another language, put that hello in too.', samples: ['Hey\nHola', 'Hey\nEte sen', 'Well, hello there', 'Hi\nOlá\n你好', 'Hi\nHej'] },
  { id: 'place', kind: 'place', ask: 'Where are you?', note: 'Your clock keeps the time there.', samples: ['Tucson', 'Accra', 'Duluth', 'Lisbon', 'Malmö'] },
  { id: 'view', kind: 'view', ask: 'What’s out your window?' },
  { id: 'emblem', kind: 'choice', ask: 'What’s beside your name?', choices: [['', 'Your initial'], ['wheel', 'Wheel'], ['flower', 'Flower'], ['record', 'Record'], ['orbit', 'Orbit'], ['orange', 'Orange'], ['aperture', 'Lens']] },
  { id: 'made', kind: 'rows', ask: 'What have you made, fixed, grown or kept going?', note: 'A cake counts. So does a garden, a team, or a car that should have died years ago.', more: 'Add another',
    fields: [['name', 'What is it?', 'line', ['Night shift notes', 'Sourdough number 41', 'Seven quilts', 'Lisbon at six', 'The porch']], ['about', 'One line about it', 'line', ['What I tell every new nurse on the unit', 'The first one my roommates finished', 'One for each grandchild', 'A book of empty streets', 'Two weekends and one bad cut']], ['year', 'When', 'line', ['2024', '2026', '2011 to now', '2025', '2023']], ['link', 'A link, if it has one', 'link'], ['photo', 'A picture of it', 'photo']],
    ways: ['What do people ask you to bring?', 'What have you done more than a hundred times?', 'What did you finish that you nearly quit?', 'What are you in the middle of?'] },
  { id: 'work', kind: 'rows', ask: 'Which pieces of work would you show a friend?', note: 'Two or three is plenty.', more: 'Add another',
    fields: [['name', 'What is it called?', 'line', ['The handoff sheet', 'Bee count', 'The reading hour', 'Forty first dances', 'The slow payment']], ['about', 'What was the problem, the way you’d tell a cousin?', 'text'], ['did', 'What did you do yourself?', 'text'], ['after', 'What changed after? A number, if you have one', 'line', ['Four units use it now', '212 bees, and one I’m still arguing about', 'Nine of them came back to help', 'Two of the couples hung theirs up', 'Payments that took a day now clear in about four seconds']], ['year', 'When', 'line', ['2025', '2026', '2009', '2022', '2024']], ['link', 'A link, if it has one', 'link'], ['photo', 'A picture of it', 'photo']],
    ways: ['What do people still use that you made?', 'What did you fix that stayed fixed?', 'What would you be asked about in an interview?'] },
  { id: 'jobs', kind: 'rows', ask: 'Where have you worked?', note: 'Newest first.', more: 'Add a job', fields: [['name', 'What you did there', 'line', ['Night charge nurse', 'Pizza cook', 'English teacher', 'Photographer', 'Engineer']], ['where', 'Where', 'line', ['A hospital in Tucson', 'Sal’s', 'Denfeld High', 'On my own', 'A bank you’ve heard of']], ['years', 'Which years', 'line', ['2021 to now', '2025 to now', '1984 to 2018', '2016 to now', '2019 to now']], ['better', 'What did you leave better than you found it?', 'text', ['Handing off a patient takes 12 minutes now. It took 25.', 'The dough gets made the night before, so nobody comes in at 6.', 'A shelf of books nobody has to give back.', 'Every couple gets their photos in two weeks.', 'The 3am phone calls stopped.']]] },
  { id: 'school', kind: 'lines', ask: 'Where did you study?', note: 'One per line, with the year if you like.', samples: ['BSN, University of Arizona, 2015', 'Biology, second year', 'English, University of Minnesota Duluth, 1983', 'Taught myself, mostly at weddings', 'Computer science, Lund University, 2014'] },
  { id: 'writing', kind: 'rows', ask: 'What have you written?', note: 'The first paragraph is enough. So is a title with a link.', more: 'Add another', fields: [['name', 'What’s it called?', 'line', ['What the monitors sound like at 4am', 'I failed organic chemistry', 'The boy who read ahead', 'Rain on a wedding', 'A bug that lived nine years']], ['date', 'When', 'date'], ['text', 'The words', 'long'], ['link', 'A link, if it lives somewhere else', 'link']], ways: ['What do you keep explaining to people?', 'What did you last write a very long message about?'] },
  { id: 'photos', kind: 'photos', ask: 'Which photos would you put on a wall?', note: 'Six to twelve look best. They’re made smaller here, and where you took them is taken out.', fields: [['caption', 'Where was this, and what was just out of frame?', 'line', ['Just before the dog sat down', 'Sal’s at closing, and Sal is behind me', 'My feeder in January, and a cat you can’t see', 'Alfama at six, before the tram', 'The top, with my hands shaking']], ['alt', 'What’s in it, for someone who can’t see it?', 'line', ['A dog on a red rock at sunset', 'A pizza oven glowing in a dark kitchen', 'A red cardinal on a snowy branch', 'An empty street with yellow tram wires', 'A gray cliff over a cold sea']]] },
  { id: 'loves', kind: 'rows', ask: 'What would you press into a friend’s hands?', note: 'Books, records, places, a sandwich. Five is a good shelf.', more: 'Add another', fields: [['name', 'What is it?', 'line', ['The Devil’s Highway', 'Elden Ring', 'Middlemarch', 'Tram 28, first thing', 'A good knife']], ['why', 'Who gave it to you, or where did you find it?', 'line', ['My aunt gave me her copy with the corners folded down', 'My roommate left it running and went to class', 'I taught it 34 times and cried at 30 of them', 'I got on the wrong one, my first week', 'It was my grandfather’s']], ['year', 'Its year, if it has one', 'line', ['2004', '2022', '1871', '1914', '1968']], ['link', 'A link, if you like', 'link']] },
  { id: 'stops', kind: 'rows', ask: 'Where have you lived?', note: 'Start where you were born.', more: 'Add a stop', fields: [['name', 'Where', 'line', ['Nogales', 'Kumasi', 'Duluth', 'Macau', 'Lund']], ['year', 'From when', 'line', ['1991', '2006', '1952', '1994', '1990']], ['what', 'One thing that happened there', 'line', ['Born over a shoe shop', 'Learned to ride a bike on a football pitch', 'My father worked the ore docks', 'Got my first camera', 'Fell out of the same tree twice']]] },
  { id: 'lately', kind: 'lines', ask: 'What are you into this month?', note: 'Reading, watching, cooking, learning, fixing, avoiding. One per line.', samples: ['Reading Pachinko, slowly\nAvoiding the garage', 'Learning to swim', 'Counting warblers', 'Developing film in the bath', 'A loaf that won’t rise'], ways: ['What did you last tell a friend they had to try?', 'Open your photos. What are the last three things you took a picture of?'] },
  { id: 'no', kind: 'lines', ask: 'What are you saying no to?', note: 'One per line.', samples: ['Extra shifts in May', 'Another club', 'A second book group', 'Weddings in August', 'Meetings on Fridays'] },
  { id: 'updated', kind: 'date', ask: 'When did you last change this?', note: 'The page shows it, so an old answer reads as old.' },
  { id: 'to', kind: 'line', ask: 'Who’s your letter to?', samples: ['whoever is up at this hour', 'whoever hires me', 'anyone I taught', 'the two of you', 'neighbor'] },
  { id: 'letter', kind: 'long', ask: 'What should they know by the end?', note: 'Write it the way you’d write to them. Leave an empty line between paragraphs.', ways: ['Start with “The last time I…”', 'What would you say if you had one minute with them?'], samples: ['I work nights in Tucson, which means my morning is your evening and I have opinions about breakfast at 7pm.', 'I’m looking for a lab that will let me wash the glassware and ask too many questions.', 'You won’t remember the book. I hope you remember somebody read it to you.', 'You asked how I stay out of the way. I wear soft shoes and I eat before the speeches.', 'I’m the one with the ladder. Borrow it whenever you like.'] },
  { id: 'bye', kind: 'line', ask: 'How do you sign off?', samples: ['Yours, half asleep,', 'See you around,', 'Warmly,', 'Um abraço,', 'All the best,'] },
  { id: 'ps', kind: 'line', ask: 'And a P.S.?', samples: ['The dog says hello. He doesn’t mean it.', 'Sal says the oven is not a toy.', 'The warblers came back on Tuesday, three days earlier than last year.', 'Bring an umbrella anyway.', 'There’s bread.'] },
  { id: 'signature', kind: 'sign', ask: 'Sign it', note: 'Use a finger or the mouse. Your nickname or a squiggle is safer than the one you put on checks.' },
  { id: 'deck', kind: 'deck', ask: 'One from the deck', note: 'Answer it, or deal another. Up to three.' },
  { id: 'secret', kind: 'line', ask: 'Pick a secret word', note: 'Nobody is told. Whoever types it gets your answer below.', samples: ['dog', 'pineapple', 'warbler', 'pastel', 'fika'] },
  { id: 'says', kind: 'line', ask: 'What do they get back?', samples: ['He’s asleep. Try later.', 'It belongs on pizza. I will not be taking questions.', 'You heard it before you saw it, didn’t you?', 'Get the ones from the place on the corner.', 'Sit down. I’ll put the coffee on.'] },
  { id: 'photo', kind: 'photo', ask: 'A photo, if you like', note: 'You, or something that’s yours. Your hands at work, your desk, your dog.' },
  { id: 'ask', kind: 'text', ask: 'Someone likes your page. What should they do next?', note: 'One thing. It’s your last line.', thin: 'ask', samples: ['If you’re new to nights and it’s going badly, write to me.', 'Tell me what you’re playing.', 'Tell me what you’re reading.', 'I have eleven Saturdays left this year. Ask about yours.', 'If you work on payments and want to compare notes, my email is above.'] },
  { id: 'links', kind: 'links', ask: 'Where can people find you?', note: 'One per line. An email or a link.', samples: ['rosa@example.com\nexample.com/rosa', 'kofi@example.com\nexample.com/kofi', 'margaret@example.com', 'mei@example.com\nexample.com/weddings', 'jonas@example.com\nexample.com/bread'] },
];
// Asked whatever the template. The rest depend on what it can show
export const EVERYDAY = ['name', 'full', 'days', 'own', 'place', 'ask', 'links'];

// The deck: a question, and the label its answer gets on the page
export const DECK = [
  ['What are you oddly good at?', 'Oddly good at'], ['What do you know by heart?', 'Know by heart'], ['What’s your order?', 'The usual'], ['What could you teach for an hour with no warning?', 'Could teach'],
  ['What’s the best thing within ten minutes of your door?', 'Ten minutes from my door'], ['What’s the oldest thing you own and still use?', 'Oldest thing I use'], ['What’s always in your bag?', 'Always in my bag'],
  ['Who taught you the thing you’re best at?', 'Taught by'], ['What are you bad at and do anyway?', 'Bad at, do anyway'], ['What do people thank you for?', 'People thank me for'], ['What will you argue about at dinner?', 'Will argue about'],
  ['What did you last change your mind about?', 'Changed my mind about'], ['What song do you know every word of?', 'Every word of'], ['What do you wish people asked you about?', 'Ask me about'], ['What’s a mistake you’d make again?', 'Would do again'],
  ['What do people get wrong about what you do?', 'People think'],
];

// A thin answer gets one quiet nudge. It never stops anyone
const words = (t) => t.split(/\s+/).filter(Boolean);
const SHRUG = /^(nothing|none|n\/?a|idk|not much|no|-+|nothing really)\.?$/i;
export const shrug = (text) => SHRUG.test(text.trim());
export function nudge(thin, text) {
  const t = text.trim();
  if (!t) return '';
  if (/\b(passionate|driven|creative|dedicated|results|enthusiast|lover of|innovative|ninja|guru)\b/i.test(t)) return 'What did you last do that shows it?';
  if (thin === 'title' && (words(t).length < 6 || /^i[’']?m an? \S+\.?$/i.test(t))) return 'Where, and for how long?';
  if (thin === 'list' && /^(i (like|love|enjoy) )?(music|travel(ing)?|food|reading|movies|films|friends|family|gym|gaming|games|sports|cooking|hiking)\.?$/i.test(t)) return 'Which one? Name it.';
  if (thin === 'list' && t.split(',').length > 2 && t.split(',').every((p) => words(p).length < 3)) return 'Pick one of those and say a little more.';
  if (thin === 'ask' && /^(please )?(contact( me)?|get in touch|reach out|say (hi|hello)|email me|message me)[.!]?$/i.test(t)) return 'About what? Give them a reason to write.';
  if (thin === 'long' && words(t).length > 8) return 'Shorter.';
  return '';
}
