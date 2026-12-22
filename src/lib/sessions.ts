import type { Meditation } from './meditations';

/**
 * Meditation sessions, all written for this app. None of it is NA literature.
 * Guided steps spread evenly over whatever length the person picks.
 */
export type SessionKind = 'breath' | 'calm' | 'hard' | 'body' | 'heart' | 'sleep';
export interface Breath {
  in: number;
  hold: number;
  out: number;
  rest: number;
}
export interface Session {
  id: string;
  kind: SessionKind;
  title: string;
  blurb: string;
  lengths: number[];
  /** Index into lengths to start on */
  usual: number;
  steps: string[];
  breath?: Breath;
}

export const SESSION_KINDS: { id: SessionKind; label: string; hint: string }[] = [
  { id: 'hard', label: 'Hard moments', hint: 'When you need something right now' },
  { id: 'breath', label: 'Breathing', hint: 'Follow a rhythm' },
  { id: 'calm', label: 'Quiet mind', hint: 'Settle and pay attention' },
  { id: 'body', label: 'Body', hint: 'Get out of your head' },
  { id: 'heart', label: 'Heart', hint: 'Kindness and thanks' },
  { id: 'sleep', label: 'Sleep', hint: 'Put the day down' },
];

export const SESSIONS: Session[] = [
  {
    id: 'craving', kind: 'hard', title: 'Ride out a craving', blurb: 'A craving rises, peaks and falls. Stay with it until it passes.',
    lengths: [5, 10, 15], usual: 1,
    steps: [
      'You are here, and that was the right move. Sit down somewhere, or lean on a wall. You only have to do the next few minutes.',
      'Take one full breath in. Let it out slowly, longer than it went in.',
      'Say it plainly to yourself: this is a craving. It is a feeling. It is not an order.',
      'Find where it lives in your body. Your chest, your stomach, your hands, your jaw. Just locate it.',
      'Give it a shape. Is it tight or hollow? Hot or cold? Still or moving? You are looking at it now, instead of from inside it.',
      'Picture it as a wave coming up the bay. It is getting taller. You do not have to stop it. You only have to float.',
      'Breathe in as it lifts you. Breathe out and stay on top of the water.',
      'It may feel like it will keep climbing forever. It will not. Waves cannot do that.',
      'Check the place in your body again. Has anything changed, even slightly? Stronger, weaker, somewhere else?',
      'Let your shoulders come down. Let your hands open. Keep breathing out slowly.',
      'Think of one person you could tell about this. You do not have to have it figured out before you call.',
      'Notice that you are still here and you have not acted on it. That is what getting through one looks like.',
      'Feel your feet on the floor. Look around and name where you are.',
      'When this ends, do one next thing. Drink some water. Call someone. Go where people are.',
    ],
  },
  {
    id: 'ground', kind: 'hard', title: 'Five, four, three, two, one', blurb: 'Use your senses to come back when your mind is racing.',
    lengths: [3, 5], usual: 0,
    steps: [
      'Put both feet on the floor. You are going to use what is around you to come back to now.',
      'Look for five things you can see. Name each one slowly. Pick something small, like a scratch or a shadow.',
      'Now four things you can feel. Your sleeve. The chair. The air on your face. The ground.',
      'Three things you can hear. One close. One far away. One you had not noticed.',
      'Two things you can smell, or two smells you like.',
      'One thing you can taste. Or just take one slow sip of air.',
      'Look around the room once more. You know where you are. You know what day it is.',
      'Breathe out all the way. You are here.',
    ],
  },
  {
    id: 'anger', kind: 'hard', title: 'Before you answer', blurb: 'For anger, a hard text, or a conversation that went wrong.',
    lengths: [3, 5, 8], usual: 1,
    steps: [
      'Whatever it is, it can wait a few minutes. Put the phone face down, or turn away from the door.',
      'Breathe in through your nose. Breathe out as if you were fogging a window.',
      'Notice the heat. Your face, your neck, your hands. Anger is energy, and it is allowed to be here.',
      'Loosen your jaw. Drop your shoulders. Unlock your knees.',
      'Say what happened in one sentence, with only what a camera would have seen.',
      'Now ask what is under the anger. Hurt, maybe. Fear. Being tired. You do not have to share it with anyone.',
      'Ask what you want an hour from now. Not to win. What do you actually want?',
      'Picture yourself saying one true, calm thing. Or saying nothing yet, and that being fine.',
      'Take three more slow breaths. The answer will still be there when you are ready to give it.',
    ],
  },
  {
    id: 'longout', kind: 'breath', title: 'Long exhale', blurb: 'In for 4, out for 6. A good one to start with.',
    lengths: [2, 5, 10], usual: 1, steps: [], breath: { in: 4, hold: 0, out: 6, rest: 0 },
  },
  {
    id: 'box', kind: 'breath', title: 'Box breathing', blurb: 'Four even sides: in, hold, out, hold. Steadies you before something hard.',
    lengths: [2, 4, 8], usual: 1, steps: [], breath: { in: 4, hold: 4, out: 4, rest: 4 },
  },
  {
    id: '478', kind: 'breath', title: 'Four, seven, eight', blurb: 'Slow and sleepy. Go back to normal breathing if you get lightheaded.',
    lengths: [2, 4], usual: 0, steps: [], breath: { in: 4, hold: 7, out: 8, rest: 0 },
  },
  {
    id: 'even', kind: 'breath', title: 'Even breath', blurb: 'In for 5, out for 5. Smooth, like oars in the water.',
    lengths: [3, 5, 10], usual: 1, steps: [], breath: { in: 5, hold: 0, out: 5, rest: 0 },
  },
  {
    id: 'river', kind: 'calm', title: 'Leaves on the river', blurb: 'Let thoughts float past without climbing in after them.',
    lengths: [5, 10, 15], usual: 1,
    steps: [
      'Sit so you can be still without working at it. Close your eyes, or rest them on one spot.',
      'Picture yourself on the bank of a wide, slow river. The Susquehanna on a quiet morning, if you like.',
      'Leaves are coming down on the current. One, then another. None of them are in a hurry.',
      'When a thought shows up, set it on a leaf. Any thought. Good, bad or boring.',
      'Watch it move downstream at its own speed. You do not need to push it.',
      'If you find that you have climbed onto a leaf and floated away with it, that is all right. Come back to the bank.',
      'Another thought. Another leaf.',
      'Some thoughts come around again. Give them another leaf. The river has plenty.',
      'If there is nothing, watch the water.',
      'Notice who is doing the watching. That part of you stays dry.',
      'A few more leaves. A few more breaths.',
      'Let the river go quiet in your mind. Feel the seat under you, and the room around you.',
    ],
  },
  {
    id: 'count', kind: 'calm', title: 'Count to ten', blurb: 'The simplest sitting practice there is. Start over as often as you need.',
    lengths: [5, 10, 20], usual: 0,
    steps: [
      'Sit up in a way that feels awake but not stiff. Let your hands rest.',
      'Breathe normally. At the end of each breath out, count. One. Then two.',
      'When you reach ten, go back to one.',
      'If you lose the count, or find yourself at fourteen, just start again at one. Everyone does.',
      'Nothing to achieve here. Only this breath, and its number.',
      'Check your shoulders. Check your jaw. Then back to one.',
      'Starting over is the exercise. Each time is one more repetition.',
      'Let the counting get quieter, like someone counting in the next room.',
      'Now let the numbers go. Just breathe.',
      'Take one deeper breath, and come back.',
    ],
  },
  {
    id: 'listen', kind: 'calm', title: 'Quiet time', blurb: 'Room for prayer, listening or plain silence, in whatever way fits you.',
    lengths: [5, 10, 20], usual: 1,
    steps: [
      'This time is yours. Use whatever words you use, or none at all.',
      'Begin by setting down what you have been trying to manage. You can pick it up later if you still want it.',
      'If there is something greater than you that you turn to, turn that way now. If you are not sure, turn toward the quiet.',
      'Ask for what you need today. Keep it simple.',
      'Now stop talking, and listen. There may not be an answer. Listening is enough.',
      'Stay with the silence. You do not have to fill it.',
      'If something comes to mind, someone to call or something to make right, just notice it.',
      'Ask to be useful to someone today.',
      'Rest here a little longer.',
      'Say thank you, in your own way, and come back.',
    ],
  },
  {
    id: 'morning', kind: 'calm', title: 'Start the day', blurb: 'A few minutes before the phone and the news get to you.',
    lengths: [3, 5, 10], usual: 1,
    steps: [
      'Good morning. Before anything else, take one breath that belongs to nobody but you.',
      'Notice how you woke up. Rested, sore, worried, fine. No need to change it.',
      'Think through the day ahead once, quickly, like looking at a map. Then fold it up.',
      'Which part of it are you dreading? Breathe out, and let it be only one part.',
      'Which part might be good? Let yourself look forward to it.',
      'Pick one way you want to be today. Patient. Honest. Steady. Just one.',
      'Picture a moment when that will be hard, and picture yourself doing it anyway, imperfectly.',
      'All you have to stay clean for is today. The rest is not here yet.',
      'One more breath. Then stand up and begin.',
    ],
  },
  {
    id: 'scan', kind: 'body', title: 'Body scan', blurb: 'Travel slowly from your feet to the top of your head.',
    lengths: [8, 15, 20], usual: 0,
    steps: [
      'Lie down, or sit back so that something is holding you. Let your weight go into it.',
      'Start with your feet. Your toes, your heels, the arches. Feel whatever is there, even if it is nothing much.',
      'Move up to your ankles and calves. If you find a tight place, breathe toward it.',
      'Your knees, and the long muscles of your thighs. Let them be heavy.',
      'Your hips and lower back. A lot gets stored here. Give it a slow breath out.',
      'Your stomach. Let it be soft. Nobody is looking.',
      'Your chest. Feel it rise. Feel it fall. It has been doing that all day without being asked.',
      'Your hands. Each finger. Then your wrists, your forearms, your elbows.',
      'Your shoulders. Let them slide down, away from your ears.',
      'Your neck and throat. Swallow once, and let it loosen.',
      'Your face. Your jaw, your tongue, the skin around your eyes, your forehead.',
      'The top of your head. Then all of you at once, breathing.',
      'This is the body that got you here. It has been on your side longer than you have been on its side. Thank it.',
      'Wiggle your fingers and toes. Come back when you are ready.',
    ],
  },
  {
    id: 'walk', kind: 'body', title: 'Walking', blurb: 'For when you cannot sit still. Turn the voice on and put the phone in your pocket.',
    lengths: [5, 10, 20], usual: 1,
    steps: [
      'Walk at whatever speed you like. Keep your eyes up and watch for traffic. This one is done with your eyes open.',
      'Feel each foot as it lands. Heel, then toe. Left, then right.',
      'Let your arms swing. Let your hands be loose.',
      'Notice the air. Is it cold on your face? Is it moving?',
      'Look for something you have never noticed on this street or trail.',
      'If your mind has gone off ahead of you, slow down until it catches up.',
      'Try matching your breath to your steps. In for three or four. Out for four or five.',
      'Listen to the farthest sound. Then to your own footsteps.',
      'Think of how many times walking has carried you out of something.',
      'You are not walking away from anything right now. You are just walking.',
      'Slow down a little for this last stretch.',
      'Stop, if it is safe to. Feel both feet on the ground. That was enough.',
    ],
  },
  {
    id: 'release', kind: 'body', title: 'Tense and let go', blurb: 'Squeeze each muscle group, then release. Good for nerves and restless legs.',
    lengths: [5, 10], usual: 0,
    steps: [
      'Get comfortable. You are going to tighten one part at a time, then let it drop. Skip anything that hurts.',
      'Curl your toes and squeeze your feet. Hold. And let go.',
      'Tighten your legs, all the way up. Hold. And let go. Feel the difference.',
      'Pull your stomach in. Hold. And let go.',
      'Make fists. Squeeze. Hold. And open your hands.',
      'Lift your shoulders up to your ears. Hold them there. And drop them.',
      'Scrunch up your whole face. It looks ridiculous. Hold. And let go.',
      'Now everything at once, gently. Hold. And let it all go.',
      'Stay loose. Let the chair or the floor do the work.',
      'Breathe slowly, and notice how quiet your muscles are.',
    ],
  },
  {
    id: 'kind', kind: 'heart', title: 'Loving-kindness', blurb: 'Wish yourself and other people well, including the difficult ones.',
    lengths: [5, 10, 15], usual: 1,
    steps: [
      'Settle in. Put a hand on your chest if that feels all right.',
      'Begin with someone easy. A friend, a kid, a dog. Picture them glad to see you.',
      'Silently wish them well. May you be safe. May you be well. May you have some peace today.',
      'Now turn the same words toward yourself. May I be safe. May I be well. May I have some peace today.',
      'If that feels strange or undeserved, say it anyway. You do not have to believe it yet.',
      'Think of someone from your meetings. Someone whose name you may not even know. Wish them the same.',
      'Think of someone who is still out there using. May you be safe tonight. May you find the door.',
      'Now someone who is a little hard to like. Only a little. May you be well. That does not make what they did all right.',
      'Come back to yourself once more. May I be patient with this person I am becoming.',
      'Let it spread out as far as it wants to go. This street. This county. Everyone up and down the river.',
      'Rest your hand. Take a breath, and come back.',
    ],
  },
  {
    id: 'thanks', kind: 'heart', title: 'Gratitude', blurb: 'Specific, small and true. Works even on a bad day.',
    lengths: [3, 5, 10], usual: 1,
    steps: [
      'Get comfortable. This does not require a good day.',
      'Start with something you can touch right now that you are glad to have.',
      'Think of something you ate or drank today. Someone grew it, packed it and drove it to you.',
      'Think of a person who picked up when you called, or who would have.',
      'Remember a moment this week when you laughed, or nearly did.',
      'Think of something you have now that you did not have when you were using.',
      'And something you no longer have to do.',
      'Think of one thing about yourself that you are glad of. Take your time. There is one.',
      'Pick the one of these that felt the most real. Stay with it for a few breaths.',
      'Is there someone you could thank today? A text would do.',
    ],
  },
  {
    id: 'forgive', kind: 'heart', title: 'Putting down a resentment', blurb: 'Loosen your grip on it. You do not have to forgive anyone today.',
    lengths: [6, 12], usual: 0,
    steps: [
      'Choose a small resentment. Not the biggest one you have. Save that for a person you trust.',
      'Picture carrying it in one hand, like a stone. Notice how heavy it is, and how long you have been holding it.',
      'Let yourself be honest. It hurt, or it was unfair. You are allowed to say so.',
      'Look at what holding it has cost you. Sleep, maybe. An evening. Room in your head.',
      'Has it cost the other person anything at all?',
      'Without excusing it, wonder what might have been going on in their life that day.',
      'Is there any part of it that was yours? Look at it the way you would look at a friend’s part, without cruelty.',
      'Now imagine opening your hand. You are not throwing the stone. You are only setting it on the ground.',
      'You may pick it up again tomorrow. That happens. You will know how to set it down.',
      'Shake out your hand. Breathe. Notice what is different, if anything is.',
    ],
  },
  {
    id: 'winddown', kind: 'sleep', title: 'Put the day down', blurb: 'For lying in bed with a busy head. No need to finish it.',
    lengths: [10, 15, 20], usual: 0,
    steps: [
      'Lie down and get as comfortable as you can. There is nothing left to do today.',
      'Let your body get heavy. Let the bed hold all of it.',
      'Breathe in quietly. Breathe out slowly. Let the out breath be the long one.',
      'Let the day go by once, like a train you are not getting on. Morning. Afternoon. Tonight.',
      'If something went wrong, it can wait until morning. Put it on the table beside the bed.',
      'If something went right, let that be the last thing you look at.',
      'You did not use today, or you are here trying again. Either one is worth resting on.',
      'Let your forehead go smooth. Let your eyes sink back.',
      'Picture the river at night. No wind. One light on the far bank.',
      'Each breath out, the water gets a little more still.',
      'There is nowhere to be. Nobody needs an answer.',
      'Rest. I will stop talking now.',
    ],
  },
  {
    id: 'awake', kind: 'sleep', title: 'Awake at 3 AM', blurb: 'When you wake in the night and your mind starts up.',
    lengths: [5, 10], usual: 1,
    steps: [
      'You are awake, and that is all that is happening. Lots of people are awake right now.',
      'Do not look at the time again. It will not help.',
      'Turn your pillow over to the cool side. Settle in as if for the first time.',
      'Problems look bigger in the dark. You do not have to solve any of them from here.',
      'If a worry insists, tell it: I will look at you in daylight.',
      'Feel the places where the bed is holding you up. Heels. Hips. Shoulders. Head.',
      'Resting counts, even without sleep. You can stop trying.',
      'Breathe in, and think: here. Breathe out, and think: rest.',
      'Here. And rest.',
      'Let the words come apart, and just breathe.',
    ],
  },
];

export const TIMER: Session = {
  id: 'timer', kind: 'calm', title: 'Silent timer', blurb: 'A bell to begin, a bell to end, and nothing in between.',
  lengths: [5, 10, 15, 20, 30, 45], usual: 1, steps: [],
};

export function dailySession(m: Meditation): Session {
  return {
    id: 'daily', kind: 'calm', title: m.title, blurb: m.thought, lengths: [3, 5, 10], usual: 0,
    steps: ['Get settled. Let your breath be whatever it is.', m.text, 'Stay with that. There is no hurry.', m.thought, 'Let the words go and keep the feeling of them.', m.thought],
  };
}

export type PhaseName = 'in' | 'hold' | 'out' | 'rest';
export const PHASE_TEXT: Record<PhaseName, string> = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out', rest: 'Hold' };

/** Where a breathing rhythm is after so many seconds. */
export function breathAt(b: Breath, elapsed: number): { name: PhaseName; length: number; left: number; index: number } {
  const phases = (['in', 'hold', 'out', 'rest'] as const).filter((p) => b[p] > 0);
  const cycle = phases.reduce((n, p) => n + b[p], 0);
  let t = elapsed % cycle;
  let index = Math.floor(elapsed / cycle) * phases.length;
  for (const name of phases) {
    if (t < b[name]) return { name, length: b[name], left: Math.ceil(b[name] - t), index };
    t -= b[name];
    index++;
  }
  return { name: phases[0], length: b[phases[0]], left: b[phases[0]], index };
}

/** Which guided step to show. The first ones come a little quicker, so nobody sits waiting at the start. */
export function stepAt(steps: number, elapsed: number, total: number): number {
  if (steps < 2) return 0;
  const p = Math.min(0.9999, Math.max(0, elapsed / total));
  return Math.min(steps - 1, Math.floor(p ** 0.9 * steps));
}
