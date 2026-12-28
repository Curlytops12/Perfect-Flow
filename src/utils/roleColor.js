// Side-border colour for each task category.
const FIXED = { coffee: '#00D1FF', roofsizer: '#FF9500', roofing: '#FF3B30', self: '#34C759' };
// Any other category gets one of these, picked from its name so it looks the same on every device.
const SPARE = ['#A855F7', '#FF5FA2', '#FFD60A', '#3D6BFF', '#C08457', '#B8C0CC'];

export const roleName = (role) => (role === 'roofing' ? 'Motion Roofing' : role);

export function roleColor(role) {
  if (FIXED[role]) return FIXED[role];
  let n = 0;
  for (const c of String(role)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return SPARE[n % SPARE.length];
}
