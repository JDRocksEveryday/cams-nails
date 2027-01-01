// Drawings and monthly colors, straight from the approved mockup.
import { MONTHS } from '../config.js';
const rot=(n,f)=>Array.from({length:n},(_,i)=>f(i*360/n,i)).join('');
const hrt=f=>`<path d="M0 11C-17-1-10-13 0-5C10-13 17-1 0 11Z" fill="${f}"/>`;
const stem='<path d="M0 6Q2 20 0 34" stroke="#3f9a55" stroke-width="3" fill="none"/><path d="M1 24Q10 14 15 18Q11 27 1 26Z" fill="#5cb870"/>';
const M={
snow:`<g stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none">${rot(6,a=>`<path transform="rotate(${a})" d="M0 0V-11M-3.5-9.5L0-6L3.5-9.5"/>`)}</g>`,
snowman:'<circle cy="6" r="11" fill="#fff"/><circle cy="-9" r="8" fill="#fff"/><path d="M-8-3Q0 1 8-3L8 0Q0 4-8 0Z" fill="#1769a8"/><path d="M4-1L7 8L3 8Z" fill="#1769a8"/><circle cx="-3" cy="-11" r="1.2" fill="#12324e"/><circle cx="3" cy="-11" r="1.2" fill="#12324e"/><path d="M0-9L7-7L0-6.5Z" fill="#ff8b3d"/><path d="M-6-15H6V-23H-6Z" fill="#12324e"/><path d="M-9-15H9" stroke="#12324e" stroke-width="2.5" stroke-linecap="round"/><circle cy="4" r="1.2" fill="#12324e"/><circle cy="9" r="1.2" fill="#12324e"/>',
heart:hrt('#e63b7a')+'<path d="M-7-4Q-7-7-4-7" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>',heartw:hrt('#fff'),
clover:`<path d="M0 2Q3 10 1 17" stroke="#2c7d49" stroke-width="2.5" fill="none"/>${rot(4,a=>`<path transform="rotate(${a+45}) translate(0 -7)" d="M0 7C-10 0-6-9 0-4C6-9 10 0 0 7Z" fill="#3fa663"/>`)}`,
umbrella:'<path d="M0-12V13Q0 17 4 17Q8 17 8 13" stroke="#5b3a86" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M-16 1A16 15 0 0 1 16 1Q12-3 8 1Q4-3 0 1Q-4-3-8 1Q-12-3-16 1Z" fill="#ff8fb8"/><path d="M-8 1Q-6-12 0-14Q6-12 8 1Q4-3 0 1Q-4-3-8 1Z" fill="#ffd166"/>',
drop:'<path d="M0-9Q8 2 0 7Q-8 2 0-9Z" fill="#8fc9f2"/>',
daisy:rot(8,a=>`<ellipse transform="rotate(${a})" cy="-8" rx="3.6" ry="6" fill="#fff"/>`)+'<circle r="4.6" fill="#ffc62e"/>',
chair:'<path d="M9-24V16" stroke="#a9713f" stroke-width="2"/><path d="M-10-12A19 15 0 0 1 28-12Z" fill="#ff7a8a"/><path d="M3-12Q4-24 9-27Q14-24 15-12Z" fill="#fff"/><path d="M-19-4L-8 9H8" stroke="#0a7a8c" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M-16-1L-14 1M-11 5L-9 7M0 9H3" stroke="#fff" stroke-width="5"/><path d="M-10 9L-14 17M4 9L8 17M-4 9L-1 17" stroke="#a9713f" stroke-width="2.2" stroke-linecap="round"/>',
sun:`<g stroke="#ffb020" stroke-width="2.4" stroke-linecap="round">${rot(8,a=>`<path transform="rotate(${a})" d="M0-9V-12"/>`)}</g><circle r="6.5" fill="#ffb020"/>`,
pop:'<rect x="-2.5" y="8" width="5" height="13" rx="2.5" fill="#d8a871"/><path d="M-9 10V-9A9 9 0 0 1 9-9V10Q9 12 7 12H-7Q-9 12-9 10Z" fill="#fff"/><path d="M-9-4V-9A9 9 0 0 1 9-9V-4Z" fill="#e5434f"/><path d="M-9 4H9V10Q9 12 7 12H-7Q-9 12-9 10Z" fill="#3d7fd6"/><path d="M-4-10V2" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>',
star:'<path d="M0-11L3-3.5L11-3L5 2L7 10L0 5.5L-7 10L-5 2L-11-3L-3-3.5Z" fill="#fff"/>',
sunf:rot(12,a=>`<ellipse transform="rotate(${a})" cy="-10" rx="3.3" ry="6.5" fill="#ffb300"/>`)+'<circle r="6.5" fill="#6d3b17"/><circle r="3" fill="#8d5228"/>',
apple:'<path d="M0-6C-8-12-15-5-12 5C-10 13-4 15 0 12C4 15 10 13 12 5C15-5 8-12 0-6Z" fill="#d6323b"/><path d="M0-6Q0-12 2-15" stroke="#6b3d1e" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M2-11Q8-18 13-14Q9-8 2-11Z" fill="#5aa84f"/><path d="M-8-2Q-9 2-7 6" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>',
leaf:'<path d="M0 13Q-13 3-7-7L-4-5L0-14L4-5L7-7Q13 3 0 13Z" fill="#dd7230"/><path d="M0-8V18M0 3L-5-1M0 7L5 2" stroke="#8f3f18" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
leaf2:'<path d="M0 13Q-13 3-7-7L-4-5L0-14L4-5L7-7Q13 3 0 13Z" fill="#b93c2b"/><path d="M0-8V18M0 3L-5-1M0 7L5 2" stroke="#701d14" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
pumpkin:'<path d="M0-9Q-1-15 4-17" stroke="#4f8a3d" stroke-width="3.5" stroke-linecap="round" fill="none"/><ellipse cx="-9" cy="2" rx="8" ry="10.5" fill="#e8741a"/><ellipse cx="9" cy="2" rx="8" ry="10.5" fill="#e8741a"/><ellipse cy="2" rx="8" ry="12" fill="#ff9233"/><path d="M-3-6Q-5 0-4 6" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>',
tree:'<path d="M-3 12H3V19H-3Z" fill="#8a5a33"/><path d="M0-10L15 13Q0 17-15 13Z" fill="#237a48"/><path d="M0-17L12 3Q0 7-12 3Z" fill="#2f9459"/><path d="M0-24L8-7Q0-4-8-7Z" fill="#3faa6b"/><circle cx="-5" cy="1" r="2" fill="#e8394a"/><circle cx="5" cy="9" r="2" fill="#ffd34d"/><circle cx="-7" cy="11" r="2" fill="#ffd34d"/><circle cx="2" cy="-9" r="1.8" fill="#e8394a"/><path d="M0-31L2-26L7-26L3-23L4-18L0-21L-4-18L-3-23L-7-26L-2-26Z" fill="#ffd34d"/>',
polish:'<rect x="-5" y="-22" width="10" height="17" rx="3" fill="#4b1231"/><path d="M-10 0Q-10-6-4-6H4Q10-6 10 0V10Q10 15 5 15H-5Q-10 15-10 10Z" fill="#e63b7a"/><path d="M-6 0V8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'};
M.daisyS=stem+M.daisy;M.sunfS=stem+M.sunf;
const at=(k,x,y,z,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">${M[k]}</g>`;
const PAT=MONTHS.map(m=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="210" height="210"><g opacity=".5">${at(m[4],36,40,1.25,-12)}${at(m[4],142,86,.85,16)}${at(m[4],62,156,.8,10)}${at(m[4],182,182,1.15,-8)}</g></svg>`)}")`);
export const paint = i => {
  const el = document.documentElement;
  ['hot','mid','soft','pale','ink','ink2','page'].forEach((k, j) => el.style.setProperty('--' + k, MONTHS[i][5][j]));
  el.style.setProperty('--pat', PAT[i]);
  document.querySelector('meta[name=theme-color]').content = MONTHS[i][5][1];
};
export const scene=i=>{const m=MONTHS[i],c=m[5];return `<svg viewBox="0 0 374 150" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><rect width="374" height="150" fill="${c[1]}"/>${at(m[4],248,26,.9,-10)}${at(m[4],290,58,.7,12)}${at(m[4],216,60,.55,8)}<path d="M0 138Q90 112 190 128T374 104V150H0Z" fill="${c[2]}"/><path d="M110 150Q250 112 374 128V150Z" fill="${c[3]}"/>${at(m[3],258,110,1.15,i>7?-6:0)}${at(m[3],322,100,1.75)}</svg>`};
export const tile=i=>{const m=MONTHS[i],c=m[5];return `<svg viewBox="0 0 110 62" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true"><rect width="110" height="62" fill="${c[1]}"/>${at(m[4],22,18,.75)}${at(m[4],90,42,.6)}<path d="M0 54Q55 42 110 52V62H0Z" fill="${c[0]}"/>${at(m[3],54,34,.95)}</svg>`};
