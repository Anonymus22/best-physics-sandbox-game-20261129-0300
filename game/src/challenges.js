// TOPPLE TOWN - challenges.js
// Goals beyond free play. Three challenge cards watch the world every
// frame: Sky High (hold a part over the star line), Bridge It (park a ball
// in the goal hoop), Crown Down (bring the castle's crown to the ground).
// Each pays one star, once, with confetti and a chime; the HUD card shows
// which are done, so a build can be broken and improved against a target.
'use strict';

window.TT = window.TT || {};

TT.challenges = (function () {
  var ch = TT.config.challenges;
  var state = {
    skyHigh: { done: false, holdTime: 0 },
    bridgeIt: { done: false, holdTime: 0 },
    crownDown: { done: false },
    stars: 0,
  };
  var HOLD_NEEDED = 1.1; // seconds of proof before a star lands

  function complete(key, x, y, label) {
    state[key].done = true;
    state.stars++;
    TT.render.confetti(x, y);
    TT.render.floatingText(x, y - 30, label, '#ffd94d');
    TT.audio.starChime();
    if (TT.onChallengeChange) TT.onChallengeChange(state);
  }

  function update(dt) {
    var bodies = TT.physics.bodies();
    var i, b;

    // Sky High: any part's top edge above the star line, held steady.
    if (!state.skyHigh.done) {
      var high = null;
      for (i = 0; i < bodies.length; i++) {
        b = bodies[i];
        if (b.isStatic || b.kind === 'crown') continue;
        var top = b.shape === 'circle' ? b.y - b.r : b.y - b.h / 2;
        if (top < ch.starLineY) { high = b; break; }
      }
      if (high) {
        state.skyHigh.holdTime += dt;
        if (state.skyHigh.holdTime >= HOLD_NEEDED) complete('skyHigh', high.x, ch.starLineY - 24, 'SKY HIGH STAR!');
      } else state.skyHigh.holdTime = 0;
    }

    // Bridge It: a ball resting inside the goal hoop.
    var hoopHot = false;
    if (!state.bridgeIt.done) {
      for (i = 0; i < bodies.length; i++) {
        b = bodies[i];
        if (b.kind !== 'ball') continue;
        var dx = b.x - ch.hoop.x, dy = b.y - ch.hoop.y;
        var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (dx * dx + dy * dy < ch.hoop.r * ch.hoop.r && speed < 130) {
          hoopHot = true;
          state.bridgeIt.holdTime += dt;
          if (state.bridgeIt.holdTime >= HOLD_NEEDED) complete('bridgeIt', ch.hoop.x, ch.hoop.y - 70, 'BRIDGE IT STAR!');
          break;
        }
      }
      if (!hoopHot) state.bridgeIt.holdTime = 0;
    }

    // Crown Down: the crown's centre at ground level.
    if (!state.crownDown.done) {
      for (i = 0; i < bodies.length; i++) {
        b = bodies[i];
        if (b.kind === 'crown' && b.y > ch.crownY - 20) {
          complete('crownDown', b.x, b.y - 50, 'CROWN DOWN STAR!');
          break;
        }
      }
    }
    return { hoopHot: hoopHot };
  }

  function reset() {
    state.skyHigh.done = false; state.skyHigh.holdTime = 0;
    state.bridgeIt.done = false; state.bridgeIt.holdTime = 0;
    state.crownDown.done = false;
    state.stars = 0;
    if (TT.onChallengeChange) TT.onChallengeChange(state);
  }

  return { update: update, reset: reset, state: state };
})();
