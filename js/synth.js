/* =========================================================
   Síntese de som (usada pelo sequenciador e pelo player MIDI)
   ========================================================= */

/* Uma nota: oscilador + envelope simples (ataque, decaimento, liberação) */
function voice(a, dest, midi, t, dur, vel, type) {
  const o = a.createOscillator(), g = a.createGain(), pk = .2 * vel;
  o.type = type;
  o.frequency.value = mf(midi);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(pk, t + .01);
  g.gain.setTargetAtTime(pk * .6, t + .01, .15);
  g.gain.setTargetAtTime(0, t + dur, .05);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + .4);
}

/* Buffer de ruído branco reaproveitado pela bateria */
let NB;
function noiseBuf(a) {
  if (!NB || NB.sampleRate !== a.sampleRate) {
    NB = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = NB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return NB;
}

/* Percussão do canal 10 (General MIDI): bumbo/tons com oscilador, o resto com ruído filtrado */
function drum(a, dest, n, t, vel) {
  const g = a.createGain();
  g.connect(dest);

  if (n === 35 || n === 36 || n === 41 || n === 43 || n === 45) {
    const o = a.createOscillator(), f0 = n < 40 ? 150 : n * 4;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 / 3.5, t + .15);
    g.gain.setValueAtTime(.8 * vel, t);
    g.gain.exponentialRampToValueAtTime(.001, t + .3);
    o.connect(g);
    o.start(t);
    o.stop(t + .32);
    return;
  }

  const hat = [42, 44, 46, 49, 51, 52, 55, 57, 59].includes(n);
  const len = [49, 52, 55, 57].includes(n) ? .9 : n === 46 ? .3 : hat ? .06 : .18;
  const s = a.createBufferSource(), f = a.createBiquadFilter();
  s.buffer = noiseBuf(a);
  f.type = hat ? 'highpass' : 'bandpass';
  f.frequency.value = hat ? 7000 : 1800;
  g.gain.setValueAtTime(.45 * vel, t);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f).connect(g);
  s.start(t);
  s.stop(t + len + .02);
}
