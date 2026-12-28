/* Where a visit starts: a place that was picked, or any one of them */
export const RANDOM = 'random';

/** The choice that was kept: the id of a spawn, or random */
export const savedChoice = (spawns, stored) => (spawns.some(({ id }) => id == stored) ? stored : RANDOM);

/** The spawns to try, one after the other, until one has a street: the picked one first, then the others in random order */
export const spawnOrder = (spawns, choice, random = Math.random) => {
  const picked = spawns.filter(({ id }) => id == choice),
    others = spawns.filter(({ id }) => id != choice);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return [...picked, ...others];
};
