/**
 * Original short meditations written for this app. They are not NA literature
 * and are not taken from any NA book.
 */
export interface Meditation {
  title: string;
  text: string;
  thought: string;
}

export const MEDITATIONS: Meditation[] = [
  { title: 'Where the river is', text: 'Picture a wide river in the morning. It is not hurrying toward the bay and it is not holding on to the hills behind it. Let your breath move the same way, arriving and leaving without being pushed.', thought: 'I only have to be where I am.' },
  { title: 'Set it on the bank', text: 'Name one thing you have been carrying since you woke up. Imagine setting it down on the riverbank beside you. It will still be there if you need it. For these few minutes your hands are empty.', thought: 'I can put this down for now.' },
  { title: 'Both feet', text: 'Feel the floor under your feet. Notice the weight in your heels, then your toes. Whatever your mind is doing, your feet are already here, holding you up without being asked.', thought: 'The ground is still under me.' },
  { title: 'The quiet after', text: 'Listen for the farthest sound you can hear. Then the closest. Then the quiet in between. That quiet was there the whole time, under everything.', thought: 'There is quiet here if I listen for it.' },
  { title: 'One honest sentence', text: 'Finish this sentence silently: right now I feel. Do not fix it or explain it. Let the answer be true for one breath, then ask again.', thought: 'I can tell the truth about today.' },
  { title: 'Fog on the water', text: 'Some mornings you cannot see the other side. The far shore has not gone anywhere. Breathe slowly and let not knowing be all right for a few minutes.', thought: 'I do not need to see the whole way across.' },
  { title: 'Loosen the grip', text: 'Close your hands into fists as you breathe in. Open them as you breathe out. Do it again, more slowly. Notice which one takes more work.', thought: 'Letting go can be this small.' },
  { title: 'Someone who stayed', text: 'Bring to mind one person who has been kind to you in recovery. See their face. On each breath out, send them a simple wish that their day goes well.', thought: 'I did not get here alone.' },
  { title: 'The next right thing', text: 'The day may look like a long list. Let it blur. Ask only what comes next after you stand up. Hold that one thing gently and leave the rest.', thought: 'One thing, then the next.' },
  { title: 'Weather', text: 'A feeling is weather and you are the valley it passes over. Notice what is overhead right now. Give it room. Weather has never once stayed.', thought: 'This feeling is moving, even now.' },
  { title: 'Soft shoulders', text: 'Let your shoulders fall away from your ears. Unclench your jaw. Rest your tongue. Your body may have been bracing for something that is not happening.', thought: 'I am safe enough to soften.' },
  { title: 'Bridge', text: 'A bridge does not carry the whole river, only the people crossing it. Think of what is actually yours to carry today. Breathe, and let the water go underneath.', thought: 'Some of this was never mine to hold.' },
  { title: 'Begin again', text: 'Your attention will wander. When it does, come back to one breath. Coming back is not a failure of the practice. It is the practice.', thought: 'I can start over at any minute of the day.' },
  { title: 'Three good things', text: 'Find three things that are all right in this moment. A warm room. A phone that works. A meeting tonight. Let each one take a full breath.', thought: 'There is enough good here to notice.' },
  { title: 'The pause', text: 'At the top of each breath in, wait for a moment. At the bottom of each breath out, wait again. Get to know that small space. You can find it in an argument, too.', thought: 'I have a moment before I answer.' },
  { title: 'Kind witness', text: 'Look at yourself this morning the way you would look at a newcomer walking through the door. Tired, maybe. Here, definitely. What would you say to them?', thought: 'I can offer myself that same welcome.' },
  { title: 'Slack tide', text: 'Between the tide coming in and the tide going out there is a stretch when the water simply rests. Let this be that stretch. Nothing needs to turn yet.', thought: 'Rest is part of the movement.' },
  { title: 'Old stories', text: 'When a thought about the past shows up, greet it by name: there is that old story. You do not have to argue with it or read it to the end.', thought: 'I can remember without going back.' },
  { title: 'Asking', text: 'Think of something you could use help with. Imagine saying it aloud to someone you trust. Notice where your body tightens, and breathe there.', thought: 'Asking for help is something I can practice.' },
  { title: 'Small lights', text: 'Picture a lighthouse at dusk. It does not go looking for boats. It stays lit where it is. Let your breath be steady, on and off, on and off.', thought: 'Being steady is a way of helping.' },
  { title: 'Enough', text: 'Breathe in and think: I have enough for this minute. Breathe out and think: I am enough for this minute. Stay with minutes. They add up without your counting.', thought: 'This minute, I am enough.' },
  { title: 'Forgive the morning', text: 'Maybe the day has already gone sideways. Let the hours behind you be finished. The day has not made up its mind about you, and you can still walk into the rest of it.', thought: 'What is left of today is still mine.' },
  { title: 'Hands', text: 'Look at your hands. Think of everything they have done, and everything they do now: hold a cup, hold a door, hold a chair for someone late. Thank them quietly.', thought: 'My hands can do something good today.' },
  { title: 'Upstream', text: 'Fish that swim against the current rest behind rocks along the way. Find your rock for a few minutes. The river will still be there when you go on.', thought: 'Stopping to rest is not turning back.' },
  { title: 'Listening', text: 'For the next few breaths, be only a listener. Sounds arrive, sounds leave. No one is waiting for your reply.', thought: 'Today I can listen first.' },
  { title: 'A wider room', text: 'Imagine the room you are in growing larger with every breath out. The worry is the same size it was. The room around it is not.', thought: 'I am bigger than what I am worried about.' },
  { title: 'Plain thanks', text: 'Say thank you, and do not decide who it is for. Say it again. Let it be as plain as a nod across a room.', thought: 'Thank you is a complete prayer.' },
  { title: 'Roots', text: 'Sycamores along the river lean out over the water and do not fall. What holds them is out of sight. Think of what holds you: people, a phone number, a chair in a circle.', thought: 'What holds me is stronger than it looks.' },
  { title: 'Slow yes', text: 'Think of something you said yes to too quickly. Breathe. Now picture answering, let me get back to you. Feel how much room there is in that sentence.', thought: 'I am allowed to take my time.' },
  { title: 'The empty chair', text: 'Hold in mind someone who is still out there, by name or not. No plan for them, no worry about them. Just keep a chair open and breathe.', thought: 'There is a seat for whoever comes next.' },
  { title: 'Evening light', text: 'Whatever time it is, picture the last light on the water. The day did not have to be perfect to end well. Breathe out longer than you breathe in.', thought: 'A whole day clean is a good day\u2019s work.' },
];

/** Changes at midnight and never repeats within a month. */
export function meditationFor(date: Date): Meditation {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return MEDITATIONS[day % MEDITATIONS.length];
}
