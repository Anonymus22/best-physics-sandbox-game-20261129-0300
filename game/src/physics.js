// TOPPLE TOWN - physics.js
// A small rigid-body engine: boxes and circles, gravity and wind, impulse
// contacts with friction and restitution, and sleeping so tall stacks can
// settle and stay settled. No library: every line is the game's own.
'use strict';

window.TT = window.TT || {};

TT.physics = (function () {
  var cfg = TT.config.physics;
  var world = TT.config.world;

  var bodies = [];
  var nextId = 1;
  var gravityX = 0;
  var gravityY = TT.config.gravity.earth;
  var windX = 0; // px/s^2 sideways push, set from the wind slider
  var impactEvents = []; // {x, y, strength, material} filled during solve

  function makeBody(shape, x, y, opts) {
    var mat = TT.config.materials[opts.material];
    var b = {
      id: nextId++,
      shape: shape,
      x: x, y: y, vx: 0, vy: 0,
      angle: opts.angle || 0, va: 0,
      w: opts.w || 0, h: opts.h || 0, r: opts.r || 0,
      material: opts.material,
      kind: opts.kind || 'part', // part | crown | hoop-ball marker etc.
      isStatic: !!opts.isStatic,
      friction: mat.friction,
      restitution: mat.restitution,
      sleepy: 0, sleeping: false,
      grabbed: false,
    };
    var area = shape === 'circle' ? Math.PI * b.r * b.r : b.w * b.h;
    b.mass = opts.isStatic ? Infinity : Math.max(0.05, area * mat.density / 1000);
    b.invMass = opts.isStatic ? 0 : 1 / b.mass;
    if (shape === 'circle') b.inertia = 0.5 * b.mass * b.r * b.r;
    else b.inertia = b.mass * (b.w * b.w + b.h * b.h) / 12;
    b.invInertia = opts.isStatic ? 0 : 1 / b.inertia;
    bodies.push(b);
    return b;
  }

  function addBox(x, y, w, h, material, opts) {
    opts = opts || {};
    opts.w = w; opts.h = h; opts.material = material;
    return makeBody('box', x, y, opts);
  }

  function addCircle(x, y, r, material, opts) {
    opts = opts || {};
    opts.r = r; opts.material = material;
    return makeBody('circle', x, y, opts);
  }

  function removeBody(b) {
    var i = bodies.indexOf(b);
    if (i >= 0) bodies.splice(i, 1);
  }

  function clearDynamic() {
    bodies = bodies.filter(function (b) { return b.isStatic; });
  }

  function wake(b) { b.sleeping = false; b.sleepy = 0; }

  function applyImpulse(b, ix, iy, px, py) {
    if (b.invMass === 0) return;
    wake(b);
    b.vx += ix * b.invMass;
    b.vy += iy * b.invMass;
    var rx = px - b.x, ry = py - b.y;
    b.va += (rx * iy - ry * ix) * b.invInertia;
  }

  function explode(x, y) {
    var bomb = TT.config.bomb;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (b.invMass === 0 || b.grabbed) continue;
      var dx = b.x - x, dy = b.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > bomb.radius) continue;
      var fall = 1 - d / bomb.radius;
      var power = bomb.power * fall * fall;
      var nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
      applyImpulse(b, nx * power * b.mass * 0.62, (ny - 0.35) * power * b.mass * 0.62, b.x, b.y);
      b.va += (Math.random() - 0.5) * 9 * fall;
    }
  }

  // ---- geometry helpers -------------------------------------------------

  function corners(b) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle);
    var hw = b.w / 2, hh = b.h / 2;
    var pts = [];
    var local = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    for (var i = 0; i < 4; i++) {
      pts.push({
        x: b.x + local[i][0] * c - local[i][1] * s,
        y: b.y + local[i][0] * s + local[i][1] * c,
      });
    }
    return pts;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // Each collide* returns null or {nx, ny, depth, px, py} with the normal
  // pointing from a to b and a contact point on the touching faces.
  function collideCircleCircle(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var rr = a.r + b.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return null;
    var d = Math.sqrt(d2) || 0.001;
    var nx = dx / d, ny = dy / d;
    return { nx: nx, ny: ny, depth: rr - d, px: a.x + nx * a.r, py: a.y + ny * a.r };
  }

  function collideCircleBox(circle, box, flip) {
    var c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    var dx = circle.x - box.x, dy = circle.y - box.y;
    var lx = dx * c - dy * s, ly = dx * s + dy * c;
    var hw = box.w / 2, hh = box.h / 2;
    var qx = clamp(lx, -hw, hw), qy = clamp(ly, -hh, hh);
    var ex = lx - qx, ey = ly - qy;
    var d2 = ex * ex + ey * ey;
    if (d2 > circle.r * circle.r) return null;
    var nlx, nly, depth, px, py;
    if (d2 > 0.0001) {
      var d = Math.sqrt(d2);
      nlx = ex / d; nly = ey / d; depth = circle.r - d; px = qx; py = qy;
    } else {
      // Circle centre inside the box: push out through the nearest face.
      var left = lx + hw, right = hw - lx, top = ly + hh, bottom = hh - ly;
      var m = Math.min(left, right, top, bottom);
      if (m === left) { nlx = -1; nly = 0; depth = circle.r + left; px = -hw; py = ly; }
      else if (m === right) { nlx = 1; nly = 0; depth = circle.r + right; px = hw; py = ly; }
      else if (m === top) { nlx = 0; nly = -1; depth = circle.r + top; px = lx; py = -hh; }
      else { nlx = 0; nly = 1; depth = circle.r + bottom; px = lx; py = hh; }
    }
    var wc = Math.cos(box.angle), ws = Math.sin(box.angle);
    var nx = nlx * wc - nly * ws, ny = nlx * ws + nly * wc;
    var wx = box.x + px * wc - py * ws, wy = box.y + px * ws + py * wc;
    if (flip) { nx = -nx; ny = -ny; }
    return { nx: nx, ny: ny, depth: depth, px: wx, py: wy };
  }

  function collideBoxBox(a, b) {
    var pa = corners(a), pb = corners(b);
    var axes = [];
    var i, j;
    var ca = Math.cos(a.angle), sa = Math.sin(a.angle);
    var cb = Math.cos(b.angle), sb = Math.sin(b.angle);
    axes.push({ x: ca, y: sa }, { x: -sa, y: ca }, { x: cb, y: sb }, { x: -sb, y: cb });
    var best = null;
    for (i = 0; i < 4; i++) {
      var ax = axes[i];
      var minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (j = 0; j < 4; j++) {
        var da = pa[j].x * ax.x + pa[j].y * ax.y;
        if (da < minA) minA = da; if (da > maxA) maxA = da;
        var db = pb[j].x * ax.x + pb[j].y * ax.y;
        if (db < minB) minB = db; if (db > maxB) maxB = db;
      }
      var overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
      if (overlap <= 0) return null;
      if (!best || overlap < best.depth) {
        var dir = (b.x - a.x) * ax.x + (b.y - a.y) * ax.y >= 0 ? 1 : -1;
        best = { nx: ax.x * dir, ny: ax.y * dir, depth: overlap };
      }
    }
    // Contact point: the deepest vertex of either box inside the other.
    var px = 0, py = 0, count = 0;
    function inside(p, box, pts) {
      var c = Math.cos(-box.angle), s = Math.sin(-box.angle);
      var dx = p.x - box.x, dy = p.y - box.y;
      var lx = dx * c - dy * s, ly = dx * s + dy * c;
      return Math.abs(lx) <= box.w / 2 + 0.5 && Math.abs(ly) <= box.h / 2 + 0.5;
    }
    for (i = 0; i < 4; i++) if (inside(pb[i], a, pa)) { px += pb[i].x; py += pb[i].y; count++; }
    for (i = 0; i < 4; i++) if (inside(pa[i], b, pb)) { px += pa[i].x; py += pa[i].y; count++; }
    if (count === 0) { px = (a.x + b.x) / 2; py = (a.y + b.y) / 2; }
    else { px /= count; py /= count; }
    best.px = px; best.py = py;
    return best;
  }

  function collide(a, b) {
    if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
    if (a.shape === 'circle' && b.shape === 'box') return collideCircleBox(a, b, true);
    if (a.shape === 'box' && b.shape === 'circle') return collideCircleBox(b, a, false);
    return collideBoxBox(a, b);
  }

  // ---- solver -----------------------------------------------------------

  function solveContact(a, b, hit) {
    var nx = hit.nx, ny = hit.ny;
    var rax = hit.px - a.x, ray = hit.py - a.y;
    var rbx = hit.px - b.x, rby = hit.py - b.y;
    var rvx = (b.vx - b.va * rby) - (a.vx - a.va * ray);
    var rvy = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
    var velAlongNormal = rvx * nx + rvy * ny;
    var invMassSum = a.invMass + b.invMass +
      a.invInertia * Math.pow(rax * ny - ray * nx, 2) +
      b.invInertia * Math.pow(rbx * ny - rby * nx, 2);
    if (invMassSum <= 0) return;

    var restitution = Math.max(a.restitution, b.restitution);
    if (velAlongNormal > -60) restitution = 0; // no bounce on gentle touches
    var jimp = -(1 + restitution) * velAlongNormal / invMassSum;
    if (jimp > 0) {
      applyPair(a, b, nx * jimp, ny * jimp, hit.px, hit.py);
      if (velAlongNormal < -170) {
        impactEvents.push({
          x: hit.px, y: hit.py,
          strength: Math.min(1, -velAlongNormal / 900),
          material: -velAlongNormal > 0 && a.mass >= b.mass ? a.material : b.material,
        });
      }
    }
    // Friction, recomputed with the post-bounce relative velocity.
    rvx = (b.vx - b.va * rby) - (a.vx - a.va * ray);
    rvy = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
    var tx = rvx - (rvx * nx + rvy * ny) * nx;
    var ty = rvy - (rvx * nx + rvy * ny) * ny;
    var tl = Math.sqrt(tx * tx + ty * ty);
    if (tl > 0.001) {
      tx /= tl; ty /= tl;
      var invMassTan = a.invMass + b.invMass +
        a.invInertia * Math.pow(rax * ty - ray * tx, 2) +
        b.invInertia * Math.pow(rbx * ty - rby * tx, 2);
      var jt = -(rvx * tx + rvy * ty) / invMassTan;
      var mu = Math.sqrt(a.friction * b.friction);
      var maxFriction = Math.abs(jimp) * mu + 0.4;
      jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
      applyPair(a, b, tx * jt, ty * jt, hit.px, hit.py);
    }
    // Positional correction: split the penetration by inverse mass.
    var percent = cfg.baumgarte;
    var corr = Math.max(hit.depth - cfg.slop, 0) * percent / (a.invMass + b.invMass);
    if (a.invMass > 0 && !a.grabbed) { a.x -= nx * corr * a.invMass; a.y -= ny * corr * a.invMass; }
    if (b.invMass > 0 && !b.grabbed) { b.x += nx * corr * b.invMass; b.y += ny * corr * b.invMass; }
  }

  function applyPair(a, b, ix, iy, px, py) {
    if (a.invMass > 0) {
      wake(a);
      a.vx -= ix * a.invMass; a.vy -= iy * a.invMass;
      var rax = px - a.x, ray = py - a.y;
      a.va -= (rax * iy - ray * ix) * a.invInertia;
    }
    if (b.invMass > 0) {
      wake(b);
      b.vx += ix * b.invMass; b.vy += iy * b.invMass;
      var rbx = px - b.x, rby = py - b.y;
      b.va += (rbx * iy - rby * ix) * b.invInertia;
    }
  }

  function step(dt) {
    impactEvents.length = 0;
    var i, j, b;
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b.invMass === 0 || b.sleeping || b.grabbed) continue;
      b.vx += (gravityX + windX) * dt;
      b.vy += gravityY * dt;
      var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (sp > cfg.maxVelocity) { b.vx *= cfg.maxVelocity / sp; b.vy *= cfg.maxVelocity / sp; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.va * dt;
      b.va *= 0.999;
    }
    // Contacts: iterate so stacks settle instead of jittering apart.
    var iter;
    for (iter = 0; iter < cfg.velocityIterations; iter++) {
      for (i = 0; i < bodies.length; i++) {
        for (j = i + 1; j < bodies.length; j++) {
          var a = bodies[i], c = bodies[j];
          if (a.invMass === 0 && c.invMass === 0) continue;
          if (a.sleeping && c.sleeping) continue;
          if (a.grabbed && c.invMass === 0) continue;
          // Cheap broadphase on bounding circles.
          var dx = c.x - a.x, dy = c.y - a.y;
          var ra = a.shape === 'circle' ? a.r : Math.sqrt(a.w * a.w + a.h * a.h) / 2;
          var rc = c.shape === 'circle' ? c.r : Math.sqrt(c.w * c.w + c.h * c.h) / 2;
          if (dx * dx + dy * dy > (ra + rc) * (ra + rc)) continue;
          var hit = collide(a, c);
          if (!hit) continue;
          if (a.sleeping && !c.sleeping) wake(a);
          if (c.sleeping && !a.sleeping) wake(c);
          solveContact(a, c, hit);
        }
      }
    }
    // Sleep bookkeeping.
    for (i = 0; i < bodies.length; i++) {
      b = bodies[i];
      if (b.invMass === 0 || b.grabbed) continue;
      var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (speed < cfg.sleepSpeed && Math.abs(b.va) < cfg.sleepAngular) {
        b.sleepy += dt;
        if (b.sleepy > cfg.sleepTime) { b.sleeping = true; b.vx = 0; b.vy = 0; b.va = 0; }
      } else b.sleepy = 0;
    }
  }

  function bodyAt(x, y) {
    for (var i = bodies.length - 1; i >= 0; i--) {
      var b = bodies[i];
      if (b.invMass === 0) continue;
      var c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      var dx = x - b.x, dy = y - b.y;
      var lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (b.shape === 'circle') { if (lx * lx + ly * ly <= b.r * b.r) return b; }
      else if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return b;
    }
    return null;
  }

  return {
    bodies: function () { return bodies; },
    addBox: addBox,
    addCircle: addCircle,
    removeBody: removeBody,
    clearDynamic: clearDynamic,
    explode: explode,
    step: step,
    bodyAt: bodyAt,
    wake: wake,
    applyImpulse: applyImpulse,
    setGravity: function (gx, gy) { gravityX = gx; gravityY = gy; },
    setWind: function (wx) { windX = wx; },
    impacts: function () { return impactEvents; },
    setupBounds: function () {
      var g = world.height - world.groundHeight;
      addBox(world.width / 2, g + 40, world.width + 400, 80, 'stone', { isStatic: true, kind: 'ground' });
      addBox(-30, world.height / 2, 60, world.height * 2, 'stone', { isStatic: true, kind: 'wall' });
      addBox(world.width + 30, world.height / 2, 60, world.height * 2, 'stone', { isStatic: true, kind: 'wall' });
    },
  };
})();
