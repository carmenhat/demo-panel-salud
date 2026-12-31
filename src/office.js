/*
 * Una oficina inventada: sus automatizaciones, cuándo se ejecutan y qué latidos dejan.
 * La misma entrada da siempre los mismos latidos.
 */
(() => {
  const { HOUR, formatTime } = globalThis.Health ?? require('./health.js');
  const DAY = 24 * HOUR;
  const START = Date.UTC(2026, 9, 26);

  /* at: hora a la que toca. late: minutos que puede retrasarse. */
  const AUTOMATIONS = [
    { id: 'pedidos-web', every: 1, at: 0, late: 12 },
    { id: 'copia-seguridad', every: 24, at: 3, late: 90 },
    { id: 'aviso-stock', every: 24, at: 7, late: 90 },
    { id: 'resumen-ventas', every: 24, at: 8, late: 90 },
    { id: 'facturas-correo', every: 1, at: 0, late: 12 },
    { id: 'recordatorio-citas', every: 24, at: 18, late: 90 },
  ];
  const MONTHLY = { id: 'cierre-mensual', every: 'month', at: 9, late: 90 };

  /* Un número entre 0 y 1 que depende solo de la automatización y de la vez que se ejecuta. */
  function chance(id, turn) {
    let h = 2166136261 ^ turn;
    for (const char of id) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* Las horas a las que se ejecutaría entre dos momentos, con su retraso. */
  function runs(automation, from, until) {
    const times = [];
    const { id, every, at, late } = automation;
    const push = (planned, turn) => {
      const time = planned + Math.floor(chance(id, turn) * late) * 6e4;
      if (time >= from && time <= until) times.push(time);
    };
    if (every === 'month') {
      const first = new Date(from);
      for (let i = -1; i < 14; i++)
        push(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1, at), i + 1);
      return times;
    }
    const step = every * HOUR;
    const base = START + at * HOUR;
    for (let turn = Math.floor((from - base) / step) - 1; base + turn * step <= until; turn++)
      push(base + turn * step, turn);
    return times;
  }

  /* changes: [{ at, mode }] con mode 'works', 'silent' o 'error'. */
  function modeAt(changes, time) {
    let mode = 'works';
    for (const change of changes) if (change.at <= time) mode = change.mode;
    return mode;
  }

  /* Las filas que habría en la hoja en el momento `now`. */
  function beats(automation, now, changes = [], from = START) {
    const rows = [];
    for (const time of runs(automation, from, now)) {
      const mode = modeAt(changes, time);
      if (mode === 'silent') continue;
      const took = 400 + Math.floor(chance(automation.id, time / 6e4) * 9000);
      rows.push([automation.id, formatTime(time), mode === 'error' ? 'ERROR' : 'OK', took, '']);
    }
    return rows;
  }

  /*
   * Treinta días con todo funcionando: por cada hora, cuántas horas lleva sin latir
   * la que más. Si eso supera el límite, el panel estaría dando una falsa alarma.
   */
  function healthyMonth(automations) {
    const from = Date.UTC(2026, 10, 1);
    const beatTimes = automations.map((item) => runs(item, from - 62 * DAY, from + 30 * DAY));
    return Array.from({ length: 30 * 24 }, (_, hour) => {
      const now = from + (hour + 1) * HOUR;
      return Math.max(...beatTimes.map((times) => (now - times.filter((time) => time <= now).at(-1)) / HOUR));
    });
  }
  function falseAlarmDays(worst, limitHours) {
    const days = new Set();
    worst.forEach((hours, index) => { if (hours > limitHours) days.add(Math.floor(index / 24)); });
    return days.size;
  }

  const Office = { DAY, START, AUTOMATIONS, MONTHLY, runs, beats, modeAt, healthyMonth, falseAlarmDays };
  globalThis.Office = Office;
  if (typeof module !== 'undefined') module.exports = Office;
})();
