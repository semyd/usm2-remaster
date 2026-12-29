// Copy only the two supplied audio files. Never execute the demo scripts.
const fs = require("node:fs");
const path = require("node:path");
const demo = fs.readFileSync(process.argv[2] || "assets/openusm/OpenUSM Demo.html", "utf8");
const out = process.argv[3] || "assets/audio/openusm";
const tracks = [
  ["USM2_EMBEDDED_AUDIO", "wav", "main.wav"],
  ["USM2_CHAIRMAN_LOOP", "mpeg", "chairman.mp3"]
].map(([key, type, file]) => {
  const marker = 'window.' + key + '="data:audio/' + type + ';base64,';
  const start = demo.indexOf(marker);
  const end = demo.indexOf('"', start + marker.length);
  if (start < 0 || end < 0) throw Error("Missing audio for " + key);
  const bytes = Buffer.from(demo.slice(start + marker.length, end), "base64");
  if (type === "wav" ? bytes.toString("ascii",8,12) !== "WAVE" :
      bytes.toString("ascii",0,3) !== "ID3" && bytes[0] !== 255) throw Error("Invalid " + file);
  return [file, bytes];
});
fs.mkdirSync(out,{recursive:true});
for (const [file, bytes] of tracks) {
  fs.writeFileSync(path.join(out,file), bytes);
  console.log(file, bytes.length, "bytes");
}
