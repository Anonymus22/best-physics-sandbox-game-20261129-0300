// TOPPLE TOWN - tools.js
// Mouse and keyboard control: spawn parts with a live ghost preview, grab
// and throw bodies, rotate them in place, drop bombs, erase mistakes.
// Precise placement is the game's promise, so the ghost snaps to the
// pointer exactly and a held part follows the hand, not a spring.
'use strict';

window.TT = window.TT || {};

TT.tools = (function () {
  var S = null;      // shared game state, owned by main.js
  var canvas = null;
  var drag = null;   // {body, dx, dy, lastX, lastY, vx, vy, samples:[...]}
  var rotator = null; // {body, startAngle, startX}
  var lastBomb = 0;

  function toWorld(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (TT.config.world.width / rect.width),
      y: (ev.clientY - rect.top) * (TT.config.world.height / rect.height),
    };
  }

  function init(canvasEl, state) {
    canvas = canvasEl;
    S = state;
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function onDown(ev) {
    TT.audio.unlock();
    var p = toWorld(ev);
    S.mouse.x = p.x; S.mouse.y = p.y;
    if (ev.button === 2) { // right click always grabs, whatever the tool
      startGrab(p);
      return;
    }
    if (S.tool === 'spawn') {
      var b = TT.parts.spawnPart(S.part, S.material, p.x, p.y, S.ghostAngle);
      if (b) {
        TT.audio.pop();
        TT.render.burst(p.x, p.y, { count: 6, speed: 90, size: 3, colors: ['#ffffff', '#ffe9a8'], ttl: 0.35 });
        S.selected = b;
        if (TT.onPartsChange) TT.onPartsChange();
      }
    } else if (S.tool === 'grab') {
      startGrab(p);
    } else if (S.tool === 'rotate') {
      var rb = TT.physics.bodyAt(p.x, p.y);
      if (rb) { rotator = { body: rb, startAngle: rb.angle, startX: p.x }; TT.physics.wake(rb); S.selected = rb; }
    } else if (S.tool === 'bomb') {
      dropBomb(p);
    } else if (S.tool === 'erase') {
      var eb = TT.physics.bodyAt(p.x, p.y);
      if (eb) {
        TT.render.burst(eb.x, eb.y, { count: 14, speed: 150, size: 4, colors: ['#cfd6dd', '#ffffff'], ttl: 0.4 });
        TT.physics.removeBody(eb);
        if (S.selected === eb) S.selected = null;
        TT.audio.click();
        if (TT.onPartsChange) TT.onPartsChange();
      }
    }
  }

  function startGrab(p) {
    var b = TT.physics.bodyAt(p.x, p.y);
    if (!b) { S.selected = null; return; }
    TT.physics.wake(b);
    b.grabbed = true;
    b.vx = 0; b.vy = 0; b.va = 0;
    drag = { body: b, dx: b.x - p.x, dy: b.y - p.y, px: p.x, py: p.y, vx: 0, vy: 0 };
    S.selected = b;
  }

  function onMove(ev) {
    var p = toWorld(ev);
    S.mouse.x = p.x; S.mouse.y = p.y;
    if (S.tool === 'spawn') S.ghost = { part: S.part, material: S.material, x: p.x, y: p.y, angle: S.ghostAngle };
    else S.ghost = null;
    if (rotator) {
      rotator.body.angle = rotator.startAngle + (p.x - rotator.startX) * 0.012;
      rotator.body.va = 0;
    }
  }

  function onUp() {
    if (drag) {
      var b = drag.body;
      b.grabbed = false;
      // The throw: the hand's recent velocity becomes the body's.
      b.vx = clampVel(drag.vx); b.vy = clampVel(drag.vy);
      b.va = clampVel(drag.vx) * 0.0015;
      drag = null;
    }
    rotator = null;
  }

  function clampVel(v) { return Math.max(-1500, Math.min(1500, v)); }

  function dropBomb(p) {
    var now = performance.now();
    if (now - lastBomb < TT.config.bomb.cooldownMs) return;
    lastBomb = now;
    TT.physics.explode(p.x, p.y);
    TT.render.explosionParticles(p.x, p.y);
    TT.audio.boom();
    if (TT.onShake) TT.onShake(14);
  }

  // Called once per rendered frame by main.js: a held part tracks the hand
  // and remembers the hand's velocity for the throw.
  function frame(dt) {
    if (!drag || dt <= 0) return;
    var b = drag.body;
    var tx = S.mouse.x + drag.dx, ty = S.mouse.y + drag.dy;
    var nx = b.x + (tx - b.x) * 0.6;
    var ny = b.y + (ty - b.y) * 0.6;
    drag.vx = drag.vx * 0.6 + ((nx - b.x) / dt) * 0.4;
    drag.vy = drag.vy * 0.6 + ((ny - b.y) / dt) * 0.4;
    b.vx = drag.vx; b.vy = drag.vy;
    b.x = nx; b.y = ny;
    b.va = 0;
  }

  function onKey(ev) {
    var k = ev.key.toLowerCase();
    var partKeys = ['crate', 'plank', 'beam', 'block', 'ball', 'wheel'];
    if (k >= '1' && k <= '6') { S.part = partKeys[Number(k) - 1]; S.tool = 'spawn'; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'g') { S.tool = 'grab'; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'r') { S.tool = 'rotate'; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'b') { S.tool = 'bomb'; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'x') { S.tool = 'erase'; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'q') { S.ghostAngle -= Math.PI / 12; if (S.selected) { TT.physics.wake(S.selected); S.selected.angle -= Math.PI / 12; } }
    else if (k === 'e') { S.ghostAngle += Math.PI / 12; if (S.selected) { TT.physics.wake(S.selected); S.selected.angle += Math.PI / 12; } }
    else if (k === ' ') { ev.preventDefault(); S.paused = !S.paused; if (TT.onToolChange) TT.onToolChange(); }
    else if (k === 'm') { var m = TT.audio.toggleMute(); if (TT.onMuteChange) TT.onMuteChange(m); }
    else if (k === 'c') { TT.physics.clearDynamic(); S.selected = null; TT.challenges.reset(); if (TT.onPartsChange) TT.onPartsChange(); }
  }

  return { init: init, frame: frame, dropBomb: dropBomb };
})();
