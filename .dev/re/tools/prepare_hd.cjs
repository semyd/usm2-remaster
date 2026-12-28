// Extract only still images from a local OpenUSM demo. Never execute its scripts.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(process.argv[2] || 'assets/openusm/OpenUSM Demo.html','utf8');
const out = process.argv[3] || 'assets/hd/openusm';
const rooms = new Map();
const icons = new Map();
for (const [,name,data] of source.matchAll(/"(main|manager|locker-room|chairman|bank)":"data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g)) {
  rooms.set(name, data);
}
for (const [,id,type,data] of source.matchAll(/data-number="(\d+)"><img src="data:image\/(png|webp);base64,([A-Za-z0-9+/=]+)"/g)) {
  if (+id >= 1 && +id <= 24) icons.set(+id, {type,data});
}
if (rooms.size !== 5 || icons.size !== 24) throw Error('Expected five rooms and 24 toolbar icons');
fs.mkdirSync(out,{recursive:true});
function save(file,data) {
  fs.writeFileSync(path.join(out,file),Buffer.from(data,'base64'));
  return 'url('+file+')';
}
const screens = {main:'start',manager:'manascr',bank:'bankscr',chairman:'chairscr','locker-room':'benchscr'};
let css = '';
for (const [name,data] of rooms) {
  css += 'html[data-mode=hd] #screenBg[src$="/'+screens[name]+'.png"] {content:'+save(name+'.webp',data)+'}\n';
}
for (const [id,{type,data}] of icons) {
  css += 'html[data-mode=hd] #toolbar [data-tool="'+(id-1)+'"]::before {background-image:'+save('tool-'+id+'.'+type,data)+'}\n';
}
fs.writeFileSync(path.join(out,'pack.css'),css);
console.log('Prepared',rooms.size,'scenes and',icons.size,'toolbar icons in',out);
