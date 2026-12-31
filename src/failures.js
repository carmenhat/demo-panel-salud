/*
 * Cuatro maneras de que falle el propio panel. `before` es el código que tenía el fallo;
 * `now`, las reglas de health.js. Los dos se ejecutan con las mismas filas.
 */
(() => {
  const { HOUR, check, formatTime, parseTime } = globalThis.Health ?? require('./health.js');
  const NOW = Date.UTC(2026, 10, 8, 20);
  const beat = (time, id = 'aviso-stock') => [id, formatTime(time), 'OK', 900, ''];
  const hours = (age) => (age === null ? null : Math.floor(age / HOUR));

  /* Una lectura sencilla, con sus dos fallos posibles. */
  function naiveCheck(rows, now, read) {
    const times = rows.map((row) => read(row[1])).filter((time) => time !== null);
    if (!times.length) return { state: 'silent', age: null };
    const age = Math.max(0, now - Math.max(...times));
    return { state: age > 26 * HOUR ? 'silent' : 'ok', age };
  }

  const Failures = {
    /* La hoja guarda 8:38 en vez de 08:38. */
    hour() {
      const time = Date.UTC(2026, 10, 8, 8, 38);
      const rows = [beat(time)].map(([id, text, ...rest]) => [id, text.replace(' 0', ' '), ...rest]);
      const strict = (text) => (/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(text) ? parseTime(text) : null);
      return { before: naiveCheck(rows, NOW, strict), now: check(rows, NOW), real: hours(NOW - time) };
    },
    /* La hoja estaba en otra zona horaria y guardó un latido ocho horas por delante. */
    future() {
      const last = NOW - 70 * HOUR;
      const rows = [beat(last), beat(NOW + 8 * HOUR)];
      return { before: naiveCheck(rows, NOW, parseTime), now: check(rows, NOW), real: hours(NOW - last) };
    },
    /* Los latidos se escribían en la primera pestaña, y el mantenimiento puso delante la del resumen. */
    tabs() {
      const SENT = 6;
      const run = (keepsOrder) => {
        let tabs = [{ name: 'latidos', rows: [] }, { name: 'resumen', rows: [] }];
        for (let i = 0; i < SENT; i++) {
          tabs[0].rows.push(beat(NOW - (SENT - i) * HOUR));
          tabs = [...tabs].sort((a, b) => (a.name === 'latidos' ? 1 : 0) - (b.name === 'latidos' ? 1 : 0));
          if (keepsOrder) tabs.sort((a, b) => (b.name === 'latidos' ? 1 : 0) - (a.name === 'latidos' ? 1 : 0));
          tabs.find(({ name }) => name === 'resumen').rows = [];
        }
        return tabs.find(({ name }) => name === 'latidos').rows.length;
      };
      return { sent: SENT, before: run(false), now: run(true) };
    },
    /* Es domingo por la noche y el último pedido fue el viernes. */
    idle() {
      const days = [2, 3, 4, 5, 6, 7, 8].map((day) => Date.UTC(2026, 10, day, 9));
      const hasWork = (time) => ![0, 6].includes(new Date(time).getUTCDay());
      return {
        before: check(days.filter(hasWork).map((time) => beat(time)), NOW),
        now: check(days.map((time) => beat(time)), NOW),
        real: hours(NOW - days.at(-1)),
      };
    },
  };
  globalThis.Failures = Failures;
  if (typeof module !== 'undefined') module.exports = Failures;
})();
