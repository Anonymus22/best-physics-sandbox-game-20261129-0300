// TOPPLE TOWN - audio.js
// Every sound is synthesized live with WebAudio: a filtered thud for hard
// landings, a pop when a part spawns, a noise boom for the bomb, a little
// arpeggio when a challenge star lands. No audio files, no network.
'use strict';

window.TT = window.TT || {};

TT.audio = (function () {
  var ctx = null;
  var muted = false;
  var lastThud = 0;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqFrom, freqTo, dur, type, gain) {
    var ac = ensure(); if (!ac || muted) return;
    var t = ac.currentTime;
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq) {
    var ac = ensure(); if (!ac || muted) return;
    var t = ac.currentTime;
    var len = Math.floor(ac.sampleRate * dur);
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    var g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start(t);
  }

  return {
    unlock: function () { ensure(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    click: function () { tone(660, 520, 0.06, 'square', 0.05); },
    pop: function () { tone(300, 640, 0.09, 'sine', 0.14); },
    thud: function (strength) {
      var now = performance.now();
      if (now - lastThud < 55) return; // one voice per bang, not a machine gun
      lastThud = now;
      noise(0.12 + strength * 0.1, 0.10 + strength * 0.22, 300 + strength * 500);
      tone(120 - strength * 40, 45, 0.14, 'sine', 0.12 + strength * 0.15);
    },
    boom: function () {
      noise(0.55, 0.5, 900);
      tone(160, 30, 0.5, 'sine', 0.4);
    },
    spring: function () { tone(200, 900, 0.16, 'sine', 0.10); },
    starChime: function () {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) {
        (function (f, delay) {
          setTimeout(function () { tone(f, f, 0.22, 'triangle', 0.16); }, delay);
        })(notes[i], i * 85);
      }
    },
  };
})();
