import { DURATION, END_REACTION, FINAL_MASS, START_MASS, measure } from './model.mjs';

const Y_MIN = 140;
const Y_MAX = START_MASS;
const BLUE = '#185ac2';

export function makeChart(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  return function draw(time) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const compact = width < 490;
    const left = compact ? 49 : 66;
    const right = width - 14;
    const top = 23;
    const bottom = height - 42;
    const x = seconds => left + seconds / DURATION * (right - left);
    const y = value => bottom - (value - Y_MIN) / (Y_MAX - Y_MIN) * (bottom - top);
    ctx.fillStyle = '#f6faff';
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.lineWidth = 1;

    function grid(vertical, horizontal, color) {
      ctx.beginPath();
      for (const value of vertical) {
        ctx.moveTo(x(value), top);
        ctx.lineTo(x(value), bottom);
      }
      for (const value of horizontal) {
        ctx.moveTo(left, y(value));
        ctx.lineTo(right, y(value));
      }
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    const times = Array.from({ length: 7 }, (_, i) => i * 60);
    const massTicks = Array.from({ length: 11 }, (_, i) => i + Y_MIN);
    grid(Array.from({ length: 31 }, (_, i) => i * 12),
      Array.from({ length: 51 }, (_, i) => Y_MIN + i * .2), '#e4edf8');
    grid(times, massTicks, '#b8cde6');

    ctx.fillStyle = '#385575';
    ctx.font = '500 13px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const value of times) ctx.fillText(String(value / 60), x(value), bottom + 6);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const value of massTicks) ctx.fillText(String(value), left - 7, y(value));
    ctx.textAlign = 'center';
    ctx.font = '600 13px "PingFang HK",system-ui,sans-serif';
    ctx.fillText('時間 (min)', (left + right) / 2, height - 10);
    ctx.save();
    ctx.translate(compact ? 11 : 17, (top + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(compact ? '總質量 (g)' : '燒瓶和反應混合物的總質量 (g)', 0, 0);
    ctx.restore();

    const current = measure(time);
    const currentX = x(current.time);
    const currentY = y(current.mass);
    if (current.time >= END_REACTION) {
      const stopX = x(END_REACTION);
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#2d4056';
      ctx.lineWidth = 1.7;
      ctx.moveTo(stopX, top);
      ctx.lineTo(stopX, y(FINAL_MASS));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#263d56';
      ctx.fillText('反應停止', stopX, 10);
    }

    if (current.time > 0) {
      ctx.beginPath();
      ctx.moveTo(left, top);
      for (let t = 1; t < current.time; t++) ctx.lineTo(x(t), y(measure(t).mass));
      ctx.lineTo(currentX, currentY);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(currentX, currentY, 4, 0, Math.PI * 2);
    ctx.fillStyle = BLUE;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  };
}
