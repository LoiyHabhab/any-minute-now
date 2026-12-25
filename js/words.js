// All the words. {n} = a name, {c} = the chaser, {e} = the thing we are waiting for.
const EVENTS = [
  { id: 'food', chip: 'Food arrives', ask: 'When does the food arrive?', shout: "IT'S HERE!", thing: 'The food', took: 'The food took', span: 40 },
  { id: 'meeting', chip: 'Meeting ends', ask: 'When does this meeting end?', shout: "IT'S OVER!", thing: 'The meeting', took: 'The meeting took another', span: 60 },
  { id: 'there', chip: 'We get there', ask: 'When do we get there?', shout: "WE'RE HERE!", thing: 'Getting there', took: 'Getting there took', span: 60 },
  { id: 'dad', chip: 'This story ends', ask: 'When does this story end?', shout: 'THE END!', thing: 'The story', took: 'The story took', span: 20 },
  { id: 'bus', chip: 'Bus comes', ask: 'When does the bus come?', shout: 'BUS!', thing: 'The bus', took: 'The bus took', span: 20 },
  { id: 'late', chip: 'Our late friend turns up', ask: 'When does our late friend turn up?', shout: 'FINALLY!', thing: 'Our friend', took: 'Our friend took', span: 45 },
  { id: 'baby', chip: 'Baby falls asleep', ask: 'When does the baby fall asleep?', shout: 'SHHH! ASLEEP!', thing: 'The baby', took: 'The baby took', span: 45 },
  { id: 'text', chip: 'They text back', ask: 'When do they text back?', shout: 'THEY LIVE!', thing: 'The reply', took: 'The reply took', span: 60 },
  { id: 'update', chip: 'Update finishes', ask: 'When does the update finish?', shout: 'IT WORKED!', thing: 'The update', took: 'The update took', span: 30 },
  { id: 'doctor', chip: 'Doctor calls us in', ask: 'When does the doctor call us in?', shout: "THAT'S US!", thing: 'The doctor', took: 'The doctor took', span: 45 },
  { id: 'cat', chip: 'Cat gets off my lap', ask: 'When does the cat get off my lap?', shout: 'FREEDOM!', thing: 'The cat', took: 'The cat stayed for', span: 60 },
  { id: 'guests', chip: 'Guests go home', ask: 'When do the guests go home?', shout: "THEY'RE GONE!", thing: 'The goodbye', took: 'Saying goodbye took', span: 60 },
  { id: 'cry', chip: 'Someone cries at the movie', ask: 'When does someone cry at this movie?', shout: 'TEARS!', thing: 'The first tear', took: 'The first tear took', span: 90 },
  { id: 'kettle', chip: 'Kettle boils', ask: 'When does the kettle boil?', shout: 'TEA TIME!', thing: 'The kettle', took: 'The kettle took', span: 8 }
];
const DARES = ['do the dishes', 'talk like a pirate for ten minutes', 'give everyone a very serious handshake', 'moo every time someone says “the”', 'make one hand a puppet and let it do the talking', 'make the tea', 'narrate everything they do for five minutes', 'apologize to a chair, sincerely', 'wave at everything like royalty for five minutes', 'swap socks with the person on their left', 'sing the next thing they want to say', 'be a statue for one whole minute', 'bow whenever they leave a room today', 'compliment a vegetable for thirty seconds', 'walk like a crab to the kitchen and back', 'do their best chicken impression', 'speak only in questions for five minutes', 'describe a spiral staircase without using their hands', 'laugh like a villain on request, all evening', 'get the drinks', 'give a victory speech for the winner', 'end every sentence with “allegedly” for ten minutes', 'invent a dance and name it', 'stare at a wall and say “fascinating” three times', 'call everyone “Your Majesty” for ten minutes', 'let the winner pick the next song', 'draw the winner in thirty seconds', 'whisper for five minutes'];
const NAMES = ['Sir Waits-a-Lot', 'Captain Soon', 'Nugget', 'Big Kev', 'Wobbles', 'Professor Oops', 'Beans', 'Lady Biscuit', 'Turbo Nan', 'Mild Steve', 'Crumbs', 'Noodle', 'Dr. Maybe', 'Pudding', 'Lord Lateness', 'Kevin', 'Also Kevin', 'Sprout', 'Gravy', 'Uncle Glen', 'Mr. Pants', 'Waffles', 'Tina Turnip', 'Damp Trevor', 'Baron Von Nap', 'Snack', 'Cheese Dave', 'Miss Fortune', 'Bumble', 'The Intern'];
const LINES = {
  start: ['Here comes {c}. Act natural.', 'The clock is running. Nobody else should be.', 'And we wait. Bravely. With snacks, ideally.', '{c} is coming. {c} brought no snacks.', 'Off we go! Slowly!'],
  idle: ['Nothing has happened. Thrilling.', 'Experts agree: this is waiting.', '{c} is thinking about lunch.', 'Any minute now…', 'Has anyone checked? Check. No, don\'t check.', 'You could learn the banjo. There is time.', 'This is the most exciting nothing of the year.', 'Somewhere, a potato is having a better day.', 'Fun fact: you are older than when you started.', '{e}? Never heard of it.', 'If you stare at it, it takes longer.', 'Breaking news: still no news.', 'Everyone looks great. Especially {n}.', 'Waiting: now with ten percent more waiting.', '{c} has started a podcast about this.', 'Please remain seated. Or don\'t. We can\'t see you.', 'This wait is brought to you by chairs.', '{n} is winning at sitting down.', 'Scientists have asked us to stop.', 'A cloud went past. It was the good bit.', '{c} just checked their watch. Rude.', 'We could all just go home. Unless we are home.', 'Remember when we were young? Eleven minutes ago.', 'Current mood: waiting room fish.', 'The suspense is mild.', 'Not to alarm anyone, but time is passing.', '{n} blinked. Write that down.', 'Your patience is important to us.', 'Update: the update has been delayed.', '{e} is on its way. Or is it? Yes. Maybe.', 'Everyone breathe in. Good. Now keep doing that.', 'A watched pot is just a pot with an audience.', '{c} is humming. Nobody asked.', 'This is going in the group diary.', 'If anyone needs us, we are right here.', 'Everything is fine. Suspiciously fine.', '{n} has a plan. The plan is sitting.', 'Somebody should say something. Not you.', 'Historians will skip this bit.', 'We have reached the middle. Possibly.'],
  near: ['Look out, {n}!', '{n}, it has been an honor.', 'Bend your knees, {n}!', '{n} is about to become a rug.', 'Say something nice about {n}. Quickly.', '{c} has made eye contact with {n}.'],
  splat: ['{n} is now a pancake.', 'Goodbye, {n}. You were three-dimensional.', '{n} has been gently ironed.', 'Splat! {n} was too hopeful.', '{n} is resting. Flatly.', '{n} can now fit under a door.', 'We will remember {n} as taller.', '{n} has joined the carpet.', 'That was {n}. That was all of {n}.'],
  both: ['{n} went down together. Romantic.', '{n} are now one big pancake.', 'A group discount for {n}.', 'Splat, splat. Goodbye, {n}.'],
  both: ['{n} went down together. Romantic.', '{n} are now one big pancake.', 'A group discount for {n}.', 'Splat, splat. Goodbye, {n}.'],
  all: ['Everyone is flat. The wait has won.', 'No survivors. {c} is a bit lonely now.', 'You are all pancakes. {e} remains unbothered.', 'All flat! {c} is taking a victory lap.'],
  last: ['It\'s all up to {n} now.', '{n} stands alone. Smugly.', 'Only {n} still believes.'],
  sayP: ['I can smell it.', 'My legs are tiny.', 'Are we famous?', 'I regret this hat.', 'Is it behind me?', 'I am calm. I AM CALM.', 'Tell my plants I love them.', 'I was a bean once.', 'Does this make me look flat?', 'I need a snack.', 'I could outrun it. I just won\'t.', 'Who drew me like this?', 'I chose this number emotionally.', 'Trust the process.', 'I have a coupon.', 'Nobody move.', 'My guess was a typo.', 'I left the oven on.', 'What if it\'s nice?', 'Is this a job interview?', 'Do I look taller?', 'I named my left foot Greg.', 'I can hear it breathing.', 'Has anyone got a mint?', 'I should have said forty.', 'My nose itches. I have no nose.', 'Is this live?', "I'm only here for the snacks.", "Quiet. I'm being brave.", 'I think I sat on something.', 'Who invited the clock?', 'Nobody told me about the squashing.', 'One of my shoes is painted on.', 'I would like to phone a friend.', 'I feel very round today.', "Don't look down. I looked down.", 'That cloud looks like a different cloud.', 'Can I change my number? No? Cool.', "I'm not sweating. It's glaze.", 'Do pancakes dream?', "I can do this all day. Please don't make me.", "I licked it, so it's mine."],
  sayScared: ['MOMMY.', 'Not the face!', 'I changed my mind!', 'Take {n} instead!', 'I\'m too pretty!', 'Nope nope nope nope', 'I have a dentist appointment!', 'We can talk about this!', 'Not today, thanks!', "Pretend I'm a rock!", 'I bruise easily!', 'Can we do Tuesday?'],
  sayFlat: ['ow', 'I\'m fine.', 'the floor is nice', 'roll me up', 'worth it', 'is it over', 'hello from down here', 'I can see your shoes', 'I can taste carpet', 'tell them I was tall', 'this is my life now', "I'm a rug, legally", 'bit draughty', 'I found a coin'],
  sayC: ['Tick tock, snacks.', 'I\'m not angry. This is my face.', 'I skipped leg day.', 'Has anyone seen my keys?', 'Coming through. Eventually.', 'I do weddings too.', 'Oh, I\'m sorry, was that your whole body?', 'Left. Right. The other left.', 'Do you validate parking?', 'I had a yogurt earlier.', 'Beep beep.', "Nobody asked if I'm okay.", 'I peaked in 1987.', 'My other job is also this.', 'Is it lunch? It feels like lunch.', 'I have never won a race.', "Don't rush me. Actually, do.", 'I was told there would be cake.', 'Mind your toes.', 'Every day is stomping day.', 'Do these legs look new?', "I'm not lost. I'm exploring slowly.", 'I left my good shoes at home.'],
  pokeC: ['Excuse you.', 'That tickles.', 'I\'m working here!', 'Do that again. No, don\'t.', 'I felt that in my bones. Do I have bones?', 'I\'m telling my mom.', 'Oi.'],
  pokeP: ['Hey!', 'Boop.', 'Rude.', 'Again! Again!', 'That\'s my good side.', 'I\'m ticklish there!', 'Unhand me.', 'Hehe.'],
  banana: ['Potassium wins again.', 'Nobody saw that. Everybody saw that.', 'Ten out of ten for the landing.', 'That banana had one job. It did it.', '{c} has discovered bananas.'],
  pie: ['Dessert has been served.', 'Direct hit!', '{c} did not order that.'],
  fart: ['Nobody say anything.', 'It was {n}. We all know it was {n}.', 'The wallpaper is peeling.', 'Whoever denied it, supplied it.'],
  hat: ['{c} found a hat. It changes nothing.', 'New hat for {c}. Same terrible plan.', '{c} has accessorized.', '{c} is wearing that now, apparently.', 'Look what {c} found in a bush.'],
  beard: ['Everyone has started growing a beard.', 'The beards are coming in nicely.', 'We have been here a while. See: beards.'],
  over: ['Overtime! The pancakes have joined the parade.', 'We live here now.', '{c} is running out of road.', 'Nobody said a number this big. Cowards.', 'The pancakes have started a band.', 'Overtime is just time with a hat on.', '{e} has never heard of us.', 'Somebody should call somebody.', 'At this point, it\'s a holiday.', 'The pancakes would like a word with {c}.', '{c} has adopted everyone.', 'Tell our families we were stubborn.', 'This is our culture now.', 'Still nothing. Impressive, really.'],
  sayParade: ['wait for me', 'I have tiny legs again', 'are we there yet', 'this is worse than being flat', 'left, right, flop', 'who is steering', 'I was a person once', 'nice hat', 'carry me', 'I\'m still winning, right?', 'my back hurts. all of me is back', 'conga!'],
  joy: ['This is my jam.', 'I love this bit.', 'Is this a parade?', 'Wheee.', 'Look at me go!', 'Best Tuesday ever.'],
  revenge: ['{c} has started throwing things back.', '{c} saved you a slice.', 'Pie goes both ways, {n}.'],
  oops: ['False alarm. Carry on being nervous.', 'We had you there.', 'As you were.'],
  horn: ['Everybody up!', 'Three neighbors just stood to attention.', 'A goose in Belgium heard that.', 'Somewhere, a dog is confused.', 'That was a B flat. Barely.']
};
// Lines only one chaser would say, and news about the thing you are actually waiting for.
const OWN = {
  clock: ['Tick. Tock. Repeat.', 'I\'ve got all day. Literally.', 'My hands are full.', 'I wake people up for fun.', 'Quarter past squash.', 'I run on batteries and spite.'],
  snail: ['Sorry I\'m late. I\'m always late.', 'That\'s not slime. It\'s ambition.', 'I started this walk in March.', 'My house is on my back. So is the rent.', 'Speed is a feeling.', 'Zoom. In my heart.'],
  dino: ['RAWR. Sorry. Rawr.', 'I am only 22 pixels wide.', 'My arms cannot reach my dreams.', 'I survived a meteor for this.', 'Please insert coin.', 'High score in stomping.'],
  monster: ['I\'m only big because of the fur.', 'Who left socks under my bed?', 'I had a lovely bath last year.', 'Boo. Was that good?', 'I knit, you know.', 'These teeth are just for show. And biting.'],
  foot: ['Where is the rest of me?', 'I have never met Left.', 'Size 900. Wide.', 'Do not tickle the big one.', 'Toe-tally sorry.', 'Has anyone seen a shoe?'],
  goose: ['HONK. That\'s the whole message.', 'I bite for free.', 'I have your keys.', 'This pond is mine. So is this one.', 'I fear nothing. Except swans.', 'Bread. Now.']
};
const NEWS = {
  food: ['The driver has gone to the wrong Steve.', 'Your fries are getting to know each other.', 'The food is two streets away. It has been for years.', 'Somebody is eating one of your chips. Just one.', 'The driver is petting a dog. Understandable.'],
  meeting: ['Someone just said “circle back”.', 'You are on mute. In life, too.', 'Someone has “just one more thing”.', 'This could have been a sticky note.', 'Somebody is sharing the wrong screen.'],
  there: ['Are we there yet? No.', 'That cow again. We are lost.', 'Recalculating. Always recalculating.', 'Somebody needs the toilet. Somebody always does.', 'The snacks ran out. Morale is low.'],
  dad: ['The story has a second part.', '“Anyway, where was I?”', 'A new character has entered the story.', 'He is doing the voices now.', 'Nobody remembers how it began.'],
  bus: ['Three buses are coming. In a different town.', 'The bus is hiding behind another bus.', 'The sign says 2 minutes. It always says 2 minutes.', 'That was a truck. Sit down.'],
  late: ['“Five minutes away” means they are in the shower.', 'They have just put on one shoe.', 'They are “just parking”. At home.', 'They sent a thumbs up. That is all we know.'],
  baby: ['One eye is still open.', 'Do not sneeze. Do not even think of sneezing.', 'The baby knows. The baby always knows.', 'Song number nine. Same song.'],
  text: ['Three dots. No dots. Three dots.', 'They have seen it. They have SEEN it.', 'Maybe they dropped their phone in soup.', 'You checked. We saw you check.'],
  update: ['99 percent. It has been 99 percent.', 'Do not turn off your computer. Or look at it.', 'Installing: more installing.', 'It is restarting. Emotionally.'],
  doctor: ['Someone just coughed with confidence.', 'That magazine is from 2009.', 'They called a Steven. Nobody is Steven.', 'The fish tank has no fish. Discuss.'],
  cat: ['The cat has become heavier.', 'Your legs have gone to sleep without you.', 'The cat owns you now. Sign here.', 'Do not move. It can sense moving.'],
  guests: ['They stood up. They sat down again.', 'They are saying goodbye in the hallway. Phase two.', 'Someone said “well…” and slapped both knees.', 'Hide the good biscuits.'],
  cry: ['The music has gone quiet. Brace yourselves.', 'There is a dog in this movie. Oh no.', 'Somebody has “something in their eye”.', 'Dad is staring at the ceiling. Interesting.'],
  kettle: ['The kettle is thinking about it.', 'It made a noise. A small one.', 'Is it plugged in? Asking for everyone.']
};
const AWARDS = {
  win: ['Human Stopwatch', 'Certified Time Wizard', 'Basically Psychic', 'Suspiciously Good at This', 'Boss of Minutes'],
  first: ['Professional Optimist', 'Pancake of the Day', 'Peaked Too Soon', 'Early Bird, Flat Bird'],
  late: ['Expects the Worst', 'Trust Issues', 'Would Still Be Waiting', 'Professional Doubter'],
  near: ['So Close It Hurts', 'Robbed', 'Silver Medal in Minutes'],
  mid: ['Also Here', 'Took Part, Technically', 'Solidly Medium', 'Was Not Listening', 'Vibes Only']
};
const _bags = {}; // draws without repeats until a list runs out
const say = (key, list = LINES[key]) => { const b = _bags[key]?.length ? _bags[key] : (_bags[key] = [...list].sort(() => Math.random() - .5)); return b.pop(); };
const fill = (s, v) => { const r = s.replace(/\{(\w)\}/g, (_, k) => v[k] ?? ''); return r[0].toUpperCase() + r.slice(1); };
