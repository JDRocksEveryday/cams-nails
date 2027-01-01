// ---------------------------------------------------------------
// The one file to open when you want to change names, colors,
// services or times. Nothing private belongs in here.
// ---------------------------------------------------------------
export const APP = {
  name: "Cam's Nails",   // can also be changed in the app's Settings
  owner: 'Camryn',
  place: 'My place'      // filled in for new appointments
};
export const SERVICES = ['Gel', 'Tips', 'Regular polish', 'Nail art', 'Fill'];
export const SHAPES = ['Almond', 'Square', 'Coffin', 'Round'];
// Times offered when Camryn marks a day Open (24-hour clock: 15:00 is 3:00)
export const TIMES = ['09:00', '11:00', '13:00', '15:00', '16:30', '18:00'];

// Monthly looks: month, look name, emoji, big drawing, little drawing, then seven colors:
// [buttons, medium, soft, very pale, dark text, lighter text, page background]
// The last one is the classic pink that stays all year if she picks it.
export const MONTHS = [
['January','Snow day','⛄','snowman','snow',['#1769a8','#a5dcf7','#e0f3fd','#f6fcff','#12324e','#4a6a83','#b4e1f8']],
['February','Sweethearts','💕','heart','heartw',['#cf2370','#ffa9c9','#ffe3ee','#fff5f9','#4b1231','#85506b','#ffb9d3']],
['March','Lucky clover','🍀','clover','clover',['#1c7446','#aee3bb','#e2f5e6','#f6fdf7','#143a26','#4b6d58','#bfe9c9']],
['April','Spring showers','☔','umbrella','drop',['#7446ab','#d6c0f4','#f0e8fc','#fbf8ff','#34204f','#6a5585','#dccaf6']],
['May','Garden party','🌼','daisyS','daisy',['#b83280','#ffc0d9','#ffe8f1','#f7fff9','#47173a','#7d4f70','#bdebd0']],
['June','Beach day','🏖️','chair','sun',['#0a7183','#ffdf6b','#fff3c4','#fffcf0','#3d3205','#70622c','#ffe37d']],
['July','Popsicles','🍦','pop','star',['#c92a3b','#a9d6ff','#e4f2ff','#f7fbff','#16294f','#4d5f85','#b5dcff']],
['August','Sunflowers','🌻','sunfS','sunf',['#a04608','#ffd27a','#fff0cf','#fffbf1','#45260a','#775836','#ffdb92']],
['September','Apple picking','🍎','apple','leaf',['#b3262e','#f7c59a','#fdebd9','#fffaf4','#47201a','#7d5548','#f8d3ae']],
['October','Pumpkin patch','🎃','pumpkin','leaf',['#b8450a','#ffbf85','#ffead6','#fffaf5','#3d1a3a','#74506e','#ffcb9a']],
['November','Cozy leaves','🍂','leaf2','leaf',['#913c26','#ecc09a','#f9e8da','#fffaf5','#42200f','#775543','#efcbaa']],
['December','Holiday sparkle','🎄','tree','snow',['#b3202c','#a9d8b7','#e5f4ea','#f9fdfa','#173a26','#4b6b57','#b5dec1']],
['Always pink','Classic','🎀','polish','heart',['#cf2370','#ffa9c9','#ffe3ee','#fff5f9','#4b1231','#85506b','#ffb9d3']]];
