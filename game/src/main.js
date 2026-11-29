// TOPPLE TOWN - main.js
// Boot and glue: builds the toolbar wiring, runs the fixed-step loop,
// feeds impacts to sound and particles, applies screen shake, and - for
// the maker's screenshots - composes deterministic scenes when the page
// is opened with ?shot=cover|collapse|flight|bridge.
'use strict';

window.TT = window.TT || {};

(function () {
  var cfg = TT.config;
  var canvas = document.getElementById('yard');
  var ctx = canvas.getContext('2d');

  var S = {
    tool: 'spawn',
    part: 'crate',
    material: 'pine',
    selected: null,
    ghost: null,
    ghostAngle: 0,
    mouse: { x: 0, y: 0 },
    paused: false,
    slowmo: false,
    shake: 0,
    hoopHot: false,
    gravityPercent: cfg.gravity.defaultPercent,
    wind: 0,
  };

  TT.physics.setupBounds();
  TT.tools.init(canvas, S);

  // ---- toolbar wiring ---------------------------------------------------

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function refreshToolbar() {
    each(document.querySelectorAll('[data-tool]'), function (el) {
      el.classList.toggle('active', el.getAttribute('data-tool') === S.tool);
    });
    each(document.querySelectorAll('[data-part]'), function (el) {
      el.classList.toggle('active', el.getAttribute('data-part') === S.part);
    });
    each(document.querySelectorAll('[data-material]'), function (el) {
      el.classList.toggle('active', el.getAttribute('data-material') === S.material);
    });
    document.getElementById('pauseBtn').textContent = S.paused ? 'Play' : 'Pause';
    document.getElementById('slowBtn').classList.toggle('active', S.slowmo);
  }

  function refreshHud() {
    var n = TT.physics.bodies().filter(function (b) { return !b.isStatic; }).length;
    document.getElementById('partCount').textContent = String(n);
    document.getElementById('starCount').textContent = String(TT.challenges.state.stars);
  }

  function refreshChallenges() {
    var st = TT.challenges.state;
    document.getElementById('chal-sky').classList.toggle('done', st.skyHigh.done);
    document.getElementById('chal-bridge').classList.toggle('done', st.bridgeIt.done);
    document.getElementById('chal-crown').classList.toggle('done', st.crownDown.done);
    refreshHud();
  }

  TT.onToolChange = refreshToolbar;
  TT.onPartsChange = refreshHud;
  TT.onChallengeChange = refreshChallenges;
  TT.onShake = function (m) { S.shake = Math.max(S.shake, m); };
  TT.onMuteChange = function (muted) {
    document.getElementById('muteBtn').textContent = muted ? 'Unmute (M)' : 'Sound (M)';
  };

  each(document.querySelectorAll('[data-tool]'), function (el) {
    el.addEventListener('click', function () { S.tool = el.getAttribute('data-tool'); TT.audio.click(); refreshToolbar(); });
  });
  each(document.querySelectorAll('[data-part]'), function (el) {
    el.addEventListener('click', function () { S.part = el.getAttribute('data-part'); S.tool = 'spawn'; TT.audio.click(); refreshToolbar(); });
  });
  each(document.querySelectorAll('[data-material]'), function (el) {
    el.addEventListener('click', function () { S.material = el.getAttribute('data-material'); TT.audio.click(); refreshToolbar(); });
  });
  each(document.querySelectorAll('[data-scene]'), function (el) {
    el.addEventListener('click', function () {
      var name = el.getAttribute('data-scene');
      var x = 240 + Math.random() * 760;
      if (name === 'tower') TT.parts.buildTower(x);
      else if (name === 'castle') TT.parts.buildCastle(x);
      else if (name === 'pyramid') TT.parts.buildPyramid(x);
      else if (name === 'car') TT.parts.buildCar(x, TT.parts.groundTop - 70);
      else if (name === 'bridge') TT.parts.buildBridgeBanks();
      TT.audio.pop();
      refreshHud();
    });
  });

  document.getElementById('pauseBtn').addEventListener('click', function () { S.paused = !S.paused; refreshToolbar(); });
  document.getElementById('slowBtn').addEventListener('click', function () { S.slowmo = !S.slowmo; refreshToolbar(); });
  document.getElementById('clearBtn').addEventListener('click', function () {
    TT.physics.clearDynamic(); S.selected = null; TT.challenges.reset(); refreshHud();
  });
  document.getElementById('muteBtn').addEventListener('click', function () { TT.onMuteChange(TT.audio.toggleMute()); });

  var gravitySlider = document.getElementById('gravitySlider');
  gravitySlider.addEventListener('input', function () {
    S.gravityPercent = Number(gravitySlider.value);
    document.getElementById('gravityVal').textContent = S.gravityPercent + '%';
    applyGravity();
  });
  document.getElementById('flipGravityBtn').addEventListener('click', function () {
    S.gravityPercent = -S.gravityPercent;
    gravitySlider.value = String(Math.abs(S.gravityPercent));
    document.getElementById('gravityVal').textContent = S.gravityPercent + '%';
    applyGravity();
    wakeAll();
  });
  document.getElementById('moonBtn').addEventListener('click', function () { setGravityPercent(Math.round(100 * cfg.gravity.moon / cfg.gravity.earth)); });
  document.getElementById('earthBtn').addEventListener('click', function () { setGravityPercent(100); });

  function setGravityPercent(p) {
    S.gravityPercent = p;
    gravitySlider.value = String(Math.abs(p));
    document.getElementById('gravityVal').textContent = p + '%';
    applyGravity();
    wakeAll();
  }

  function applyGravity() {
    TT.physics.setGravity(0, cfg.gravity.earth * S.gravityPercent / 100);
  }

  function wakeAll() {
    TT.physics.bodies().forEach(function (b) { TT.physics.wake(b); });
  }

  var windSlider = document.getElementById('windSlider');
  windSlider.addEventListener('input', function () {
    S.wind = Number(windSlider.value);
    document.getElementById('windVal').textContent = (S.wind > 0 ? '+' : '') + S.wind;
    TT.physics.setWind(S.wind * 9);
    wakeAll();
  });

  // ---- the loop -----------------------------------------------------------

  var STEP = 1 / cfg.physics.stepHz;
  var acc = 0;
  var lastTs = 0;

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.06, (ts - lastTs) / 1000);
    lastTs = ts;
    if (!S.paused) {
      acc += dt * (S.slowmo ? 0.35 : 1);
      var steps = 0;
      while (acc >= STEP && steps < 10) {
        TT.physics.step(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps > 0) {
        var impacts = TT.physics.impacts();
        if (impacts.length) {
          TT.render.impactParticles(impacts);
          var strongest = 0;
          for (var i = 0; i < impacts.length; i++) strongest = Math.max(strongest, impacts[i].strength);
          if (strongest > 0.2) TT.audio.thud(strongest);
        }
        var res = TT.challenges.update(dt);
        S.hoopHot = res.hoopHot;
      }
      TT.tools.frame(dt);
      TT.render.updateFx(dt);
    }
    S.shake *= 0.88;
    if (S.shake < 0.1) S.shake = 0;
    ctx.save();
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    TT.render.draw(ctx, S);
    ctx.restore();
  }

  // ---- staged scenes for screenshots --------------------------------------

  function runSteps(n) {
    for (var i = 0; i < n; i++) TT.physics.step(STEP);
  }

  function shotScene(name) {
    var gt = TT.parts.groundTop;
    if (name === 'cover') {
      TT.parts.buildCastle(320);
      TT.parts.buildTower(640);
      TT.parts.buildCar(1010, gt - 70);
      var ball = TT.parts.spawnPart('ball', 'rubber', 830, gt - 260, 0);
      ball.vx = -300; ball.vy = 40;
      runSteps(42);
    } else if (name === 'collapse') {
      TT.parts.buildCastle(430);
      TT.parts.buildPyramid(830);
      TT.parts.buildTower(1015);
      TT.physics.explode(400, gt - 30);
      TT.render.explosionParticles(400, gt - 30);
      runSteps(46);
      TT.render.updateFx(0.3);
    } else if (name === 'flight') {
      TT.parts.buildRamp(140);
      var car = TT.parts.buildCar(430, gt - 330);
      for (var i = 0; i < car.length; i++) { car[i].vx = 560; car[i].vy = -60; }
      TT.parts.buildCastle(1010);
      runSteps(36);
    } else if (name === 'bridge') {
      TT.parts.buildTower(300);
      // Banks, a centre pier, and a two-plank deck butted over the pier:
      // every span is supported, so the bridge stands for its portrait.
      var bankTop = gt - TT.config.parts.block.h * 2;
      TT.parts.spawnPart('block', 'stone', 720, gt - 22, 0);
      TT.parts.spawnPart('block', 'stone', 720, bankTop + 22, 0);
      TT.parts.spawnPart('block', 'stone', 990, gt - 22, 0);
      TT.parts.spawnPart('block', 'stone', 990, bankTop + 22, 0);
      TT.parts.spawnPart('block', 'stone', 855, gt - 22, 0);
      TT.parts.spawnPart('block', 'stone', 855, bankTop + 22, 0);
      TT.parts.spawnPart('plank', 'pine', 772, bankTop - 13, 0);
      TT.parts.spawnPart('plank', 'pine', 938, bankTop - 13, 0);
      TT.parts.spawnPart('ball', 'rubber', 855, bankTop - 56, 0);
      runSteps(50);
    }
    TT.render.draw(ctx, S);
    refreshHud();
    refreshChallenges();
    var done = document.createElement('div');
    done.id = 'shot-ready';
    done.style.display = 'none';
    document.body.appendChild(done);
    window.__shotReady = true;
  }

  // ---- start ---------------------------------------------------------------

  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) {
    shotScene(shot);
  } else {
    TT.parts.buildCastle(350);
    TT.parts.buildTower(700);
    TT.parts.buildPyramid(1010);
    refreshToolbar();
    refreshHud();
    refreshChallenges();
    requestAnimationFrame(frame);
  }
})();
