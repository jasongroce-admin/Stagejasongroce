// The player's own choice counts. Without one, new soldiers, unless this computer was found too slow for them.
export const look = () => localStorage.getItem('ava.men') || (localStorage.getItem('ava.slow') ? 'old' : 'new');
// Flags, leaves and nets on springs. The lightest graphics level always leaves them out.
export const sway = () => localStorage.getItem('ava.sway') || 'on';
