import { DURATION, END_REACTION, measure } from './model.mjs';
import { makeChart } from './chart.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const play = byId('play');
const reset = byId('reset');
const speed = byId('speed');
const seek = byId('seek');
const resetView = byId('reset-view');
const chart = makeChart(byId('chart'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let time = 0;
let running = false;
let frame;
let lastFrame;
let apparatus;

function show() {
  const state = measure(time);
  const seconds = Math.floor(state.time);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  byId('time').textContent = minutes + ':' + String(remainder).padStart(2, '0') + ' / 6:00';
  byId('fallback-mass').textContent = state.mass.toFixed(2) + ' g';
  seek.value = String(seconds);
  seek.setAttribute('aria-valuetext', minutes + ' 分 ' + remainder + ' 秒');
  const completed = state.time >= END_REACTION;
  const ended = state.time >= DURATION;

  const mode = ended ? 'ended' : completed ? 'plateau' : running ? 'running' : state.time ? 'paused' : 'ready';
  const statuses = { ready: '準備開始', running: '反應進行中', paused: '已暫停', plateau: '反應停止', ended: '觀察完畢' };
  const status = byId('status');
  if (status.dataset.state !== mode) {
    status.dataset.state = mode;
    status.textContent = statuses[mode];
  }
  play.textContent = ended ? '再做一次' : running ? '暫停' : state.time ? '繼續' : '開始反應';
  stage.dataset.running = running;
  stage.dataset.bubbles = time > 0 && !completed;
  stage.style.setProperty('--solid-left', String(Math.cbrt(state.remainingSolid)));
  chart(time);
  apparatus?.draw(state);
}

function pause() {
  running = false;
  cancelAnimationFrame(frame);
  lastFrame = undefined;
}

function advance(now) {
  if (!running) return;
  const elapsed = lastFrame === undefined ? 0 : Math.min((now - lastFrame) / 1000, .1);
  lastFrame = now;
  time = Math.min(DURATION, time + elapsed * Number(speed.value));
  if (time >= DURATION) pause();
  show();
  if (running) frame = requestAnimationFrame(advance);
}

play.addEventListener('click', () => {
  if (running) {
    pause();
  } else {
    if (time >= DURATION) time = 0;
    running = true;
    frame = requestAnimationFrame(advance);
  }
  show();
});
reset.addEventListener('click', () => {
  pause();
  time = 0;
  show();
});
seek.addEventListener('input', () => {
  pause();
  time = Number(seek.value);
  show();
});
resetView.addEventListener('click', () => apparatus?.resetView());
new ResizeObserver(() => chart(time)).observe(byId('chart'));
show();

function useFallback() {
  apparatus = undefined;
  byId('fallback').hidden = false;
  byId('apparatus-title').textContent = '實驗裝置';
  resetView.hidden = true;
}

try {
  const { createApparatus } = await import('./apparatus.js');
  apparatus = createApparatus(byId('scene'), () => measure(time), motion, useFallback);
  show();
  byId('fallback').hidden = true;
  resetView.hidden = false;
} catch (error) {
  console.warn('Using the diagram of the apparatus', error);
  useFallback();
}
