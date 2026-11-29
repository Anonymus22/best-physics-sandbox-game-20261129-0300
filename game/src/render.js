// TOPPLE TOWN - render.js
// All drawing: the yard, the challenge furniture (star line and goal hoop),
// every body textured by its material, and the particle layer that sells
// weight - dust on landings, splinters off pine, sparks off stone, confetti
// when a challenge falls. Art is drawn in code; the game has no images.
'use strict';

window.TT = window.TT || {};

TT.render = (function () {
  var W = TT.config.world;
  var particles = [];
  var floaters = [];

  function burst(x, y, opts) {
    var n = opts.count || 10;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (opts.speed || 160) * (0.3 + Math.random() * 0.9);
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.lift || 60),
        life: 0, ttl: (opts.ttl || 0.6) * (0.6 + Math.random() * 0.7),
        size: (opts.size || 4) * (0.6 + Math.random() * 0.9),
        color: opts.colors[(Math.random() * opts.colors.length) | 0],
        gravity: opts.gravity != null ? opts.gravity : 500,
        shape: opts.shape || 'rect',
      });
    }
    if (particles.length > 700) particles.splice(0, particles.length - 700);
  }

  function impactParticles(events) {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.strength < 0.16) continue;
      var mat = TT.config.materials[e.material] || TT.config.materials.pine;
      burst(e.x, e.y, {
        count: Math.round(4 + e.strength * 12),
        speed: 90 + e.strength * 240,
        size: 3 + e.strength * 3,
        colors: [mat.base, mat.light, '#d8cfc0'],
        ttl: 0.5,
      });
    }
  }

  function explosionParticles(x, y) {
    burst(x, y, { count: 42, speed: 520, size: 6, colors: ['#ffb347', '#ff7847', '#ffd98a', '#6b6f76'], ttl: 0.8, shape: 'circle' });
    burst(x, y, { count: 20, speed: 140, size: 12, colors: ['#9aa0a8', '#c7ccd4'], ttl: 1.1, gravity: -60, shape: 'circle' });
  }

  function confetti(x, y) {
    burst(x, y, { count: 60, speed: 380, size: 5, colors: ['#ffd94d', '#ff6b5e', '#5ec8ff', '#7be495', '#ff9ff3'], ttl: 1.4, gravity: 300 });
  }

  function floatingText(x, y, text, color) {
    floaters.push({ x: x, y: y, text: text, color: color || '#fff', life: 0 });
  }

  function updateFx(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (i = floaters.length - 1; i >= 0; i--) {
      var f = floaters[i];
      f.life += dt; f.y -= 34 * dt;
      if (f.life > 1.5) floaters.splice(i, 1);
    }
  }

  // ---- scene ------------------------------------------------------------

  function drawBackground(ctx) {
    var sky = ctx.createLinearGradient(0, 0, 0, W.height);
    sky.addColorStop(0, '#79b5e0');
    sky.addColorStop(0.55, '#bfe3f7');
    sky.addColorStop(1, '#e8f6ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W.width, W.height);
    // Sun and soft clouds.
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(1120, 92, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    cloud(ctx, 210, 84, 1); cloud(ctx, 560, 130, 0.7); cloud(ctx, 880, 66, 0.85);
    // Distant hills.
    ctx.fillStyle = '#9ccb8e';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(240, 470, 520, 545);
    ctx.quadraticCurveTo(820, 610, 1040, 520);
    ctx.quadraticCurveTo(1180, 480, 1280, 540);
    ctx.lineTo(1280, W.height); ctx.lineTo(0, W.height);
    ctx.closePath(); ctx.fill();
    // Ground: grass strip over packed dirt.
    var g = W.height - W.groundHeight;
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, g, W.width, W.groundHeight);
    ctx.fillStyle = '#58a34c';
    ctx.fillRect(0, g, W.width, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (var x = 24; x < W.width; x += 90) ctx.fillRect(x, g + 34, 26, 6);
  }

  function cloud(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(28, -8, 32, 0, Math.PI * 2);
    ctx.arc(60, 0, 24, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }

  function drawChallengeFurniture(ctx, state) {
    var ch = TT.config.challenges;
    // Sky High star line.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,180,0,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(0, ch.starLineY); ctx.lineTo(W.width, ch.starLineY); ctx.stroke();
    ctx.setLineDash([]);
    star(ctx, 56, ch.starLineY - 22, 17, '#ffcf3d', '#d99a00');
    ctx.fillStyle = '#7a5200';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('STAR LINE', 84, ch.starLineY - 15);
    ctx.restore();
    // Bridge It goal hoop: a golden ring on a post at the right bank.
    ctx.save();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(ch.hoop.x, W.height - W.groundHeight); ctx.lineTo(ch.hoop.x, ch.hoop.y + ch.hoop.r); ctx.stroke();
    ctx.strokeStyle = state.hoopHot ? '#ffd94d' : '#e8a91c';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(ch.hoop.x, ch.hoop.y, ch.hoop.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7a5200';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL', ch.hoop.x, ch.hoop.y - ch.hoop.r - 12);
    ctx.restore();
  }

  function star(ctx, x, y, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.45;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // ---- bodies -----------------------------------------------------------

  function drawBody(ctx, b, selected) {
    var mat = TT.config.materials[b.material];
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    if (b.kind === 'crown') { drawCrown(ctx); ctx.restore(); return; }
    if (b.shape === 'circle') drawCircle(ctx, b, mat);
    else drawBox(ctx, b, mat);
    if (selected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      if (b.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, b.r + 5, 0, Math.PI * 2); ctx.stroke(); }
      else ctx.strokeRect(-b.w / 2 - 5, -b.h / 2 - 5, b.w + 10, b.h + 10);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawBox(ctx, b, mat) {
    var w = b.w, h = b.h;
    ctx.fillStyle = mat.base;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3);
    ctx.save();
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
    if (b.material === 'pine') {
      ctx.strokeStyle = 'rgba(122,74,26,0.4)';
      ctx.lineWidth = 2;
      var rows = Math.max(1, Math.round(h / 16));
      for (var i = 1; i < rows; i++) {
        ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + i * (h / rows));
        ctx.bezierCurveTo(-w / 4, -h / 2 + i * (h / rows) + 3, w / 4, -h / 2 + i * (h / rows) - 3, w / 2, -h / 2 + i * (h / rows));
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(122,74,26,0.5)';
      ctx.beginPath(); ctx.arc(w / 4, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    } else if (b.material === 'stone') {
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      var seed = b.id * 37;
      for (var j = 0; j < 9; j++) {
        var sx = ((seed * (j + 3)) % 97) / 97 * w - w / 2;
        var sy = ((seed * (j + 7)) % 89) / 89 * h - h / 2;
        ctx.fillRect(sx, sy, 4, 3);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.moveTo(-w / 2 + 6, h / 4); ctx.lineTo(-w / 6, 0); ctx.lineTo(w / 5, h / 3); ctx.stroke();
    } else if (b.material === 'rubber') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-w / 2 + 5, -h / 2 + 5, w - 10, 6);
    } else if (b.material === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w / 3, h / 2); ctx.lineTo(-w / 6, -h / 4); ctx.lineTo(w / 5, -h / 2);
      ctx.moveTo(0, h / 2); ctx.lineTo(w / 6, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-w / 2 + 4, -h / 2 + 4, 10, 5);
    }
    ctx.restore();
  }

  function drawCircle(ctx, b, mat) {
    ctx.fillStyle = mat.base;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, b.r - 1.5, 0, Math.PI * 2); ctx.stroke();
    if (b.kind === 'wheel') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 6;
      for (var i = 0; i < 4; i++) {
        var a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * (b.r - 5), -Math.sin(a) * (b.r - 5));
        ctx.lineTo(Math.cos(a) * (b.r - 5), Math.sin(a) * (b.r - 5));
        ctx.stroke();
      }
      ctx.fillStyle = '#5b3a1e';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(-b.r * 0.35, -b.r * 0.38, b.r * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0.3, 2.2); ctx.stroke();
    }
  }

  function drawCrown(ctx) {
    ctx.fillStyle = '#ffcf3d';
    ctx.strokeStyle = '#c78f00';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-23, 14);
    ctx.lineTo(-23, -12); ctx.lineTo(-11, 2); ctx.lineTo(0, -16);
    ctx.lineTo(11, 2); ctx.lineTo(23, -12); ctx.lineTo(23, 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5e5e';
    ctx.beginPath(); ctx.arc(0, 6, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5ec8ff';
    ctx.beginPath(); ctx.arc(-13, 6, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, 6, 3.4, 0, Math.PI * 2); ctx.fill();
  }

  function drawGhost(ctx, ghost) {
    if (!ghost) return;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle || 0);
    var def = TT.config.parts[ghost.part];
    var fake = {
      shape: def.shape, w: def.w || 0, h: def.h || 0, r: def.r || 0,
      material: ghost.material, kind: ghost.part === 'wheel' ? 'wheel' : 'part', id: 3,
    };
    if (fake.shape === 'circle') drawCircle(ctx, fake, TT.config.materials[ghost.material]);
    else drawBox(ctx, fake, TT.config.materials[ghost.material]);
    ctx.restore();
  }

  function draw(ctx, state) {
    drawBackground(ctx);
    drawChallengeFurniture(ctx, state);
    var bodies = TT.physics.bodies();
    for (var i = 0; i < bodies.length; i++) {
      if (bodies[i].isStatic) continue;
      drawBody(ctx, bodies[i], bodies[i] === state.selected);
    }
    drawGhost(ctx, state.ghost);
    // Particles.
    for (var j = 0; j < particles.length; j++) {
      var p = particles[j];
      var fade = 1 - p.life / p.ttl;
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * fade + 1, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
    // Floating texts.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px system-ui, sans-serif';
    for (var k = 0; k < floaters.length; k++) {
      var f = floaters[k];
      ctx.globalAlpha = Math.max(0, 1 - f.life / 1.5);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  return {
    draw: draw,
    burst: burst,
    impactParticles: impactParticles,
    explosionParticles: explosionParticles,
    confetti: confetti,
    floatingText: floatingText,
    updateFx: updateFx,
    star: star,
  };
})();
