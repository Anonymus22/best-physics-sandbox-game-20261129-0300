// TOPPLE TOWN - parts.js
// Spawning: single parts from the toolbar catalogue, and whole preset
// scenes (tower, castle, pyramid, car, bridge banks) that give a first-time
// player something worth knocking down within ten seconds.
'use strict';

window.TT = window.TT || {};

TT.parts = (function () {
  var P = TT.physics;
  var groundTop = TT.config.world.height - TT.config.world.groundHeight;

  function spawnPart(partKey, material, x, y, angle) {
    var def = TT.config.parts[partKey];
    if (!def) return null;
    if (P.bodies().length > TT.config.physics.maxBodies) return null;
    var kind = partKey === 'ball' ? 'ball' : (partKey === 'wheel' ? 'wheel' : 'part');
    if (def.shape === 'circle') {
      return P.addCircle(x, y, def.r, material, { kind: kind, angle: angle || 0 });
    }
    return P.addBox(x, y, def.w, def.h, material, { kind: kind, angle: angle || 0 });
  }

  function spawnCrown(x, y) {
    return P.addBox(x, y, 46, 36, 'pine', { kind: 'crown' });
  }

  // A straight stack: crates and blocks alternating up from the ground.
  function buildTower(x) {
    var made = [];
    var y = groundTop;
    var rows = [
      ['block', 'stone'], ['crate', 'pine'], ['block', 'pine'],
      ['crate', 'stone'], ['block', 'pine'], ['crate', 'rubber'],
    ];
    for (var i = 0; i < rows.length; i++) {
      var def = TT.config.parts[rows[i][0]];
      y -= def.h / 2;
      made.push(spawnPart(rows[i][0], rows[i][1], x, y, 0));
      y -= def.h / 2;
    }
    return made;
  }

  // Two beam towers, a plank roof, and the crown the Crown Down challenge
  // asks the player to bring to the ground.
  function buildCastle(x) {
    var made = [];
    var beam = TT.config.parts.beam, plank = TT.config.parts.plank;
    var left = x - 95, right = x + 95;
    var y = groundTop - beam.h / 2;
    made.push(spawnPart('beam', 'pine', left, y, 0));
    made.push(spawnPart('beam', 'pine', right, y, 0));
    made.push(spawnPart('crate', 'stone', left, groundTop - beam.h - 28, 0));
    made.push(spawnPart('crate', 'stone', right, groundTop - beam.h - 28, 0));
    var roofY = groundTop - beam.h - 56 - plank.h / 2;
    made.push(spawnPart('plank', 'pine', x, roofY, 0));
    made.push(spawnCrown(x, roofY - plank.h / 2 - 18));
    made.push(spawnPart('ball', 'rubber', x, groundTop - 30, 0));
    return made;
  }

  function buildPyramid(x) {
    var made = [];
    var crate = TT.config.parts.crate;
    var i, row;
    for (row = 0; row < 3; row++) {
      var y = groundTop - crate.h / 2 - row * crate.h;
      var n = 3 - row;
      for (i = 0; i < n; i++) {
        var px = x + (i - (n - 1) / 2) * (crate.w + 2);
        made.push(spawnPart('crate', row === 2 ? 'rubber' : 'pine', px, y, 0));
      }
    }
    return made;
  }

  // A little car: plank chassis, two wheels and a crate of cargo. Give it a
  // push and it really rolls; the wheels are plain circles with grip.
  function buildCar(x, y) {
    var made = [];
    var chassis = P.addBox(x, y, 150, 22, 'pine', { kind: 'car' });
    var w1 = P.addCircle(x - 48, y + 30, TT.config.parts.wheel.r, 'rubber', { kind: 'wheel' });
    var w2 = P.addCircle(x + 48, y + 30, TT.config.parts.wheel.r, 'rubber', { kind: 'wheel' });
    var cargo = spawnPart('crate', 'stone', x - 10, y - 40, 0);
    cargo.kind = 'car';
    made.push(chassis, w1, w2, cargo);
    return made;
  }

  // Two banks with a gap between them, waiting for the player's bridge.
  // The banks are ordinary parts, so a bad bridge buries them all together.
  function buildBridgeBanks() {
    var made = [];
    var block = TT.config.parts.block;
    var y = groundTop - block.h / 2;
    made.push(spawnPart('block', 'stone', 700, y, 0));
    made.push(spawnPart('block', 'stone', 700, y - block.h, 0));
    made.push(spawnPart('block', 'stone', 1010, y, 0));
    made.push(spawnPart('block', 'stone', 1010, y - block.h, 0));
    return made;
  }

  // A ramp the car can launch from: a long plank resting at an angle on a
  // crate stack, held by its own weight and friction.
  function buildRamp(x) {
    var made = [];
    made.push(spawnPart('crate', 'stone', x, groundTop - 28, 0));
    made.push(spawnPart('crate', 'stone', x, groundTop - 84, 0));
    var plank = spawnPart('plank', 'pine', x + 105, groundTop - 128, -0.42);
    made.push(plank);
    return made;
  }

  return {
    spawnPart: spawnPart,
    spawnCrown: spawnCrown,
    buildTower: buildTower,
    buildCastle: buildCastle,
    buildPyramid: buildPyramid,
    buildCar: buildCar,
    buildBridgeBanks: buildBridgeBanks,
    buildRamp: buildRamp,
    groundTop: groundTop,
  };
})();
