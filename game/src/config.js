// TOPPLE TOWN - config.js
// Every tuning number for the game lives here: world size, physics feel,
// the material table and the part catalogue. Logic files read from TT.config
// and never hard-code a balance value of their own.
'use strict';

window.TT = window.TT || {};

TT.config = {
  // The yard is a fixed 1280x720 world, drawn on a canvas of the same size.
  world: { width: 1280, height: 720, groundHeight: 64 },

  // Physics feel: fixed-step simulation, pixels are the unit.
  physics: {
    stepHz: 120,          // physics steps per second (two per 60fps frame)
    velocityIterations: 8,
    positionIterations: 4,
    maxBodies: 160,
    sleepSpeed: 9,        // px/s under which a body may fall asleep
    sleepAngular: 0.12,   // rad/s
    sleepTime: 0.55,      // seconds of calm before sleeping
    slop: 0.6,            // allowed penetration in px before correction
    baumgarte: 0.22,      // positional correction strength
    maxVelocity: 2600,    // px/s safety clamp
  },

  gravity: { earth: 1500, moon: 260, defaultPercent: 100 },

  // Materials: density drives mass, friction and restitution drive feel.
  // Colours are drawn in code by render.js (wood grain, stone speckle,
  // rubber shine, ice sparkle), so the game ships no image files.
  materials: {
    pine:  { label: 'Pine wood', density: 0.9,  friction: 0.55, restitution: 0.08, base: '#c98d4e', dark: '#9a652f', light: '#e7b878' },
    stone: { label: 'Stone',     density: 2.6,  friction: 0.8,  restitution: 0.04, base: '#8d9299', dark: '#5f646b', light: '#b9bec6' },
    rubber:{ label: 'Rubber',    density: 0.7,  friction: 0.9,  restitution: 0.86, base: '#e2543e', dark: '#a93322', light: '#ff8a70' },
    ice:   { label: 'Ice',       density: 1.0,  friction: 0.03, restitution: 0.22, base: '#a8dcf2', dark: '#6fb3d9', light: '#e3f6ff' },
  },

  // Spawnable parts. w/h for boxes, r for circles. cost is the part budget
  // shown in the HUD; big builds feel earned, not dumped.
  parts: {
    crate: { label: 'Crate', shape: 'box',    w: 56,  h: 56,  cost: 1 },
    plank: { label: 'Plank', shape: 'box',    w: 168, h: 26,  cost: 1 },
    beam:  { label: 'Beam',  shape: 'box',    w: 30,  h: 150, cost: 1 },
    block: { label: 'Block', shape: 'box',    w: 96,  h: 44,  cost: 1 },
    ball:  { label: 'Ball',  shape: 'circle', r: 30,          cost: 1 },
    wheel: { label: 'Wheel', shape: 'circle', r: 38,          cost: 2 },
  },

  bomb: { radius: 230, power: 1250, cooldownMs: 350 },

  // Challenge geometry: the star line for Sky High and the goal hoop the
  // Bridge It ball must reach. render.js draws both in the yard.
  challenges: {
    starLineY: 190,
    hoop: { x: 1150, y: 470, r: 46 },
    crownY: 656, // a crown counts as down once its centre passes this y
  },
};
