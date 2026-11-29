// Ember Duel — world events to particles and sound.
// One file, one job: the live loop and the staged screenshot scenes share this,
// so a hit looks (and sounds) the same in both.

import { VIEW } from './config.js';
import { sfx } from './audio.js';
import { spawnBlockSparks, spawnDust, spawnHitSparks } from './particles.js';

/**
 * Turn the events stepWorld recorded this frame into sparks, dust and sound.
 * `sound` is false for staged screenshots (no audio context there yet).
 */
export function handleWorldEvents(world, { sound = true } = {}) {
  for (const e of world.events) {
    if (e.type === 'hit') {
      const foe = world.fighters[1 - (e.x < VIEW.width / 2 ? 0 : 1)];
      const color = foe.id === 0 ? '#ff5a2a' : '#2ad4c4';
      spawnHitSparks(world, e.x, e.y, color, e.strong);
      if (sound) sfx(e.strong ? 'hitStrong' : 'hit');
    } else if (e.type === 'block') {
      spawnBlockSparks(world, e.x, e.y);
      if (sound) sfx('block');
    } else if (e.type === 'blast') {
      if (sound) sfx('blast');
    } else if (e.type === 'ko') {
      spawnHitSparks(world, e.x, e.y, '#ffd24a', true);
      spawnDust(world, e.x, 600, 10);
      if (sound) sfx('ko');
    } else if (e.type === 'bell') {
      if (sound) sfx('bell');
    } else if (e.type === 'dash') {
      spawnDust(world, e.x, 600, 5);
      if (sound) sfx('dash');
    } else if (e.type === 'nometer') {
      if (sound) sfx('deny');
    }
  }
}
