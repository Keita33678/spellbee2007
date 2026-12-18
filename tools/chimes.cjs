// Render two short, soft mallet sounds. Only the WAV files ship with the site.
const fs = require('node:fs');
const path = require('node:path');
const output = path.join(__dirname, '../dist/sounds');
fs.mkdirSync(output, {recursive:true});
const rate = 44100;
function render(name, notes, duration) {
  const count = Math.round(rate * duration);
  const bytes = Buffer.alloc(44 + count * 2);
  bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length-8,4);
  bytes.write('WAVEfmt ',8); bytes.writeUInt32LE(16,16);
  bytes.writeUInt16LE(1,20); bytes.writeUInt16LE(1,22);
  bytes.writeUInt32LE(rate,24); bytes.writeUInt32LE(rate*2,28);
  bytes.writeUInt16LE(2,32); bytes.writeUInt16LE(16,34);
  bytes.write('data',36); bytes.writeUInt32LE(count*2,40);
  for(let i=0;i<count;i++) {
    let sample=0;
    for(const [start,hz,level] of notes) {
      const t=i/rate-start;
      if(t<0)continue;
      const phase=2*Math.PI*hz*t;
      const envelope=Math.min(1,t/.008)*Math.exp(-12*t)*Math.min(1,(duration-i/rate)/.045);
      sample+=level*envelope*(Math.sin(phase)+.18*Math.sin(2*phase)*Math.exp(-13*t)+.08*Math.sin(3*phase)*Math.exp(-24*t));
    }
    bytes.writeInt16LE(Math.round(32767*sample),44+2*i);
  }
  fs.writeFileSync(path.join(output,name+'.wav'),bytes);
}
render('correct',[[0,523.25,.34],[.083,659.25,.31],[.16,783.99,.35]],.46);
render('incorrect',[[0,349.23,.36],[.13,261.63,.38]],.40);
