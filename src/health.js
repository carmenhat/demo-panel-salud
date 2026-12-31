/*
 * Las reglas del panel: cómo se lee un latido y cuándo se marca una automatización.
 * No sabe nada de la pantalla.
 *
 * Un latido es una fila de texto: [proyecto, 'dd/mm/aaaa hh:mm', 'OK' | 'ERROR', milisegundos, detalle]
 */
(() => {
  const HOUR = 36e5;
  const LIMIT_HOURS = 26;
  const FUTURE_MARGIN = 15 * 6e4;

  /* La hora se acepta con cero inicial o sin él: las hojas de cálculo lo quitan. */
  function parseTime(text) {
    const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(text);
    if (!parts) return null;
    const [, day, month, year, hour, minute] = parts.map(Number);
    return Date.UTC(year, month - 1, day, hour, minute);
  }

  function formatTime(time) {
    const two = (n) => String(n).padStart(2, '0');
    const d = new Date(time);
    return `${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  }

  /* El último latido legible que no venga del futuro. */
  function lastBeat(rows, now) {
    let last = null;
    let fromFuture = false;
    for (const [, text, result] of rows) {
      const time = parseTime(text);
      if (time === null) continue;
      if (time > now + FUTURE_MARGIN) fromFuture = true;
      else if (!last || time >= last.time) last = { time, result };
    }
    return { last, fromFuture };
  }

  /*
   * El estado de una automatización:
   *   ok       ha latido hace poco
   *   silent   lleva callada más del límite, haya dado error o no
   *   error    ha latido, y dice que algo falló
   *   suspect  solo tiene latidos con fecha futura: no se da por buena
   */
  function check(rows, now, limitHours = LIMIT_HOURS) {
    const { last, fromFuture } = lastBeat(rows, now);
    if (!last) return { state: fromFuture ? 'suspect' : 'silent', last: null, age: null };
    const age = Math.max(0, now - last.time);
    const state = age > limitHours * HOUR ? 'silent' : last.result === 'ERROR' ? 'error' : 'ok';
    return { state, last: last.time, age };
  }

  /* El otro vigilante: solo se entera si alguien le cuenta un error. */
  function checkErrorsOnly(rows, now) {
    return lastBeat(rows, now).last?.result === 'ERROR' ? 'error' : 'ok';
  }

  const Health = { HOUR, LIMIT_HOURS, parseTime, formatTime, lastBeat, check, checkErrorsOnly };
  globalThis.Health = Health;
  if (typeof module !== 'undefined') module.exports = Health;
})();
