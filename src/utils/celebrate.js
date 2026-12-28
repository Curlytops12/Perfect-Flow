// A short burst of emoji confetti and a cheer when a task is finished.
const SETS = [
  ['🎉', '✨', '🎊'], ['🚀', '⭐', '🌙'], ['🎸', '🎶', '🥁'],
  ['☕', '🧁', '🍩'], ['🏆', '👏', '💪'], ['🌸', '🦋', '🌈'],
];
const LINES = [
  'Boom! One down.', 'Look at you go!', 'Crushed it!', 'Ang galing mo!',
  'That one never saw you coming.', 'Chef\u2019s kiss.', 'The crowd goes wild!', 'Lighter already.',
];
const any = (list) => list[Math.floor(Math.random() * list.length)];

export function celebrate() {
  const stage = document.createElement('div');
  stage.className = 'party';
  stage.setAttribute('role', 'status');
  const set = any(SETS);
  for (let i = 0; i < 36; i++) {
    const bit = document.createElement('i');
    bit.textContent = any(set);
    const angle = Math.random() * Math.PI * 2;
    const reach = 80 + Math.random() * 180;
    bit.style.setProperty('--x', `${Math.cos(angle) * reach}px`);
    bit.style.setProperty('--y', `${Math.sin(angle) * reach}px`);
    bit.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    bit.style.animationDelay = `${Math.random() * 0.15}s`;
    stage.append(bit);
  }
  const line = document.createElement('b');
  line.textContent = any(LINES);
  stage.append(line);
  document.body.append(stage);
  setTimeout(() => stage.remove(), 1900);
}
