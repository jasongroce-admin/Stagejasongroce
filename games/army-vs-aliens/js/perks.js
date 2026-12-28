// Survival: the lasting upgrades bought with medals between tries. The start page reads this too, so it loads nothing heavy.
export const WAVES = 20;
// cost: medals for each step. add: what one step gives, see `begin` in survival.js
export const PERKS = {
  hands: { name: 'Extra workers', desc: 'Start with 2 more workers', cost: [4, 8, 14] },
  stores: { name: 'Fuller stores', desc: 'Start with 150 more of every supply', cost: [4, 8, 14] },
  squad: { name: 'Extra squad', desc: 'Start with 3 more troops', cost: [5, 10, 16] },
  drill: { name: 'Hard drill', desc: 'Everyone does 5% more damage', cost: [6, 12, 20] },
  walls: { name: 'Strong walls', desc: 'Your buildings take 10% less damage', cost: [5, 10, 16] },
  camp: { name: 'Standing camp', desc: 'Start with a Workshop or a Splicing Lab', cost: [12] },
  choice: { name: 'Fourth choice', desc: 'Pick from 4 bonuses in place of 3', cost: [15] },
};
/** Medals for a try: one for each wave beaten, 5 more at wave 10 and 10 more for all of them. */
export const medals = beaten => beaten + (beaten >= 10 ? 5 : 0) + (beaten >= WAVES ? 10 : 0);
