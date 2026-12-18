// Pointer hit-testing for THORNBOUND: maps canvas coordinates to the same
// rectangles render.js draws, so hover and click always match the picture.

import { handCardRect, endTurnRect, rewardCardRect, VIEW_W, VIEW_H } from './render.js';

function inside(x, y, rect, pad = 0) {
  return x >= rect.x - pad && x <= rect.x + rect.w + pad
    && y >= rect.y - pad && y <= rect.y + rect.h + pad;
}

export function hitTest(run, x, y) {
  if (run.screen === 'battle') {
    // topmost card first: later hand cards overlap earlier ones visually
    for (let i = run.hand.length - 1; i >= 0; i--) {
      const rect = handCardRect(i, run.hand.length);
      if (inside(x, y, { ...rect, y: rect.y - 40 })) return { type: 'card', index: i };
    }
    if (inside(x, y, endTurnRect())) return { type: 'endTurn' };
    return null;
  }
  if (run.screen === 'reward') {
    for (let i = 0; i < run.rewardChoices.length; i++) {
      if (inside(x, y, rewardCardRect(i), 6)) return { type: 'reward', index: i };
    }
    return null;
  }
  if (x >= 0 && x <= VIEW_W && y >= 0 && y <= VIEW_H) return { type: 'advance' };
  return null;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}
