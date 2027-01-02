/* La pantalla: dibuja lo que devuelven health.js y office.js. No decide el estado de nada. */
(() => {
  const { Health, Office, Failures, Texts } = globalThis;
  const { HOUR, LIMIT_HOURS } = Health;
  const { DAY, AUTOMATIONS, MONTHLY } = Office;
  const BEGIN = Date.UTC(2026, 10, 4, 9);
  const END = BEGIN + 30 * DAY;
  const PAST = 60 * HOUR;
  const FUTURE = 28 * HOUR;
  const $ = (id) => document.getElementById(id);
  const ICONS = { ok: '✓', silent: '!', error: '✕', suspect: '?' };

  let language = 'es';
  let now;
  let changes;
  let focus;
  let limit = LIMIT_HOURS;
  let failure = 'future';
  let timer = null;

  const text = () => Texts[language];
  const nameOf = (id) => text().names[id][0];
  const format = (time, options) => new Intl.DateTimeFormat(text().lang, { ...options, timeZone: 'UTC' }).format(time);
  const ageText = (age) => (age === null ? text().never : text().age(Math.floor(age / HOUR), Math.floor(age / 6e4)));
  const badge = (state) => `<span class="state ${state}"><i aria-hidden="true">${ICONS[state]}</i>${text().states[state]}</span>`;
  const modeOf = (id) => Office.modeAt(changes[id], now);

  /* La demo empieza con una copia de seguridad que dejó de hacerse ayer. */
  function restart() {
    now = BEGIN;
    changes = Object.fromEntries(AUTOMATIONS.map(({ id }) => [id, []]));
    focus = 'copia-seguridad';
    changes[focus].push({ at: BEGIN - 21 * HOUR, mode: 'silent' });
  }

  function look() {
    return AUTOMATIONS.map((automation) => {
      const rows = Office.beats(automation, now, changes[automation.id]);
      return { id: automation.id, rows, ...Health.check(rows, now), errorsOnly: Health.checkErrorsOnly(rows, now) };
    });
  }

  /* ---------- El panel ---------- */

  function message(all) {
    const t = text().message;
    if (now >= END) return text().end;
    const mode = modeOf(focus);
    const { state, age } = all.find(({ id }) => id === focus);
    const name = nameOf(focus);
    if (mode === 'works') return state === 'ok' ? t.calm : t.back(name);
    if (mode === 'error') return state === 'error' ? t.failed(name) : t.willFail(name);
    return state === 'silent'
      ? t.flagged(name, Math.floor(age / HOUR))
      : t.waiting(name, Math.max(1, Math.ceil(LIMIT_HOURS - age / HOUR)));
  }

  function lane({ rows, state, last }) {
    const from = now - PAST;
    const at = (time) => ((time - from) / (PAST + FUTURE)) * 100;
    const recent = rows.map(([, time, result]) => ({ time: Health.parseTime(time), result })).filter(({ time }) => time >= from);
    const beats = recent.map(({ time, result }) => `<b class="${result === 'ERROR' ? 'bad' : ''}" style="left:${at(time)}%"></b>`).join('');
    const since = Math.max(last ?? from, from);
    const waiting = `<i class="wait ${state === 'silent' ? 'late' : ''}" style="left:${at(since)}%;width:${at(now) - at(since)}%"></i>`;
    const deadline = last === null ? null : last + LIMIT_HOURS * HOUR;
    const mark = deadline && deadline > from ? `<em style="left:${at(deadline)}%"></em>` : '';
    return `<div class="lane" aria-hidden="true">${waiting}${beats}${mark}<u style="left:${at(now)}%"></u></div>`;
  }

  function axis() {
    const from = now - PAST;
    const marks = [];
    for (let day = Math.ceil(from / DAY) * DAY; day < now + FUTURE; day += DAY) {
      const left = ((day - from) / (PAST + FUTURE)) * 100;
      if (Math.abs(day - now) > 9 * HOUR && left > 5 && left < 92) marks.push(`<span style="left:${left}%">${format(day, { weekday: 'short', day: 'numeric' })}</span>`);
    }
    marks.push(`<span class="now" style="left:${(PAST / (PAST + FUTURE)) * 100}%">${text().now}</span>`);
    return marks.join('');
  }

  function drawPanel() {
    const all = look();
    const t = text();
    const flagged = all.filter(({ state }) => state !== 'ok');
    const errors = all.filter(({ errorsOnly }) => errorsOnly === 'error');
    const card = (id, list, key) => {
      $(id).className = list.length ? list[0][key] : 'ok';
      $(id).querySelector('strong').textContent = list.length ? t.marks(list.length) : t.allGood;
      $(id).querySelector('small').textContent = list.map((item) => nameOf(item.id)).join(', ');
    };
    card('others', errors, 'errorsOnly');
    card('ours', flagged, 'state');
    $('clock').textContent = format(now, { hour: '2-digit', minute: '2-digit' });
    $('date').textContent = format(now, { weekday: 'long', day: 'numeric', month: 'long' });
    $('message').textContent = message(all);
    $('play').textContent = timer ? t.pause : t.play;
    for (const button of document.querySelectorAll('[data-hours], #play')) button.disabled = now >= END;
    $('axis').innerHTML = axis();
    for (const item of all) {
      const row = document.querySelector(`[data-row="${item.id}"]`);
      row.className = `row ${item.state}`;
      row.querySelector('.lane').outerHTML = lane(item);
      row.querySelector('.now-state').innerHTML = `${badge(item.state)}<small>${ageText(item.age)}</small>`;
      row.querySelector('select').value = modeOf(item.id);
    }
    const latest = all.flatMap(({ rows }) => rows).sort((a, b) => Health.parseTime(b[1]) - Health.parseTime(a[1])).slice(0, 10);
    $('log').innerHTML = `<thead><tr>${t.logCols.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${latest
      .map(([id, time, result, took]) => `<tr class="${result}"><td>${id}</td><td>${time}</td><td>${result}</td><td>${took} ms</td></tr>`).join('')}</tbody>`;
  }

  function drawRows() {
    const t = text();
    $('rows').innerHTML = AUTOMATIONS.map(({ id }) => {
      const [name, what] = t.names[id];
      const options = Object.entries(t.modes).map(([mode, label]) => `<option value="${mode}">${label}</option>`).join('');
      return `<li class="row" data-row="${id}"><div class="name"><h3>${name}</h3><small>${what}</small></div>
        <div class="lane"></div><div class="now-state"></div>
        <select id="mode-${id}" data-mode="${id}" aria-label="${t.modeLabel} ${name}">${options}</select></li>`;
    }).join('');
  }

  /* ---------- El límite ---------- */

  const LIMITS = Array.from({ length: 43 }, (_, i) => i + 6);
  const healthy = Office.healthyMonth(AUTOMATIONS);
  const withMonthly = Office.healthyMonth([...AUTOMATIONS, MONTHLY]);

  function drawLimit() {
    const t = text();
    const monthly = $('monthly').checked;
    const worst = monthly ? withMonthly : healthy;
    const days = Office.falseAlarmDays(worst, limit);
    $('limit').value = limit;
    $('limit').setAttribute('aria-valuetext', t.hours(limit));
    $('limit-value').textContent = t.hours(limit);
    $('false-days').textContent = days;
    $('delay').textContent = limit;
    $('limit-note').textContent = monthly
      ? t.monthlyNote(days)
      : days ? t.limitNote.low : limit < LIMIT_HOURS ? t.limitNote.edge : limit > 30 ? t.limitNote.high : t.limitNote.good;
    $('bars').setAttribute('aria-label', t.limitChart);
    $('scale').innerHTML = [6, 24, 48].map((hours) => `<span style="left:${((hours - 5.5) / LIMITS.length) * 100}%">${hours} h</span>`).join('');
    $('bars').innerHTML = LIMITS.map((hours) => {
      const value = Office.falseAlarmDays(worst, hours);
      return `<i class="${hours === limit ? 'on' : ''}" data-limit="${hours}" title="${t.hours(hours)}: ${value}"><b style="height:${(value / 30) * 100}%"></b></i>`;
    }).join('');
  }

  /* ---------- Los fallos ---------- */

  function drawFailures() {
    const t = text();
    $('fails').innerHTML = Object.entries(t.fails)
      .map(([id, { name }]) => `<button data-fail="${id}" aria-pressed="${id === failure}">${name}</button>`).join('');
    const { name, why, real, cells, labels = [t.before, t.after] } = t.fails[failure];
    const result = Failures[failure]();
    const say = ({ state, age }) => `${badge(state)}${age === null ? '' : `<small>${ageText(age)}</small>`}`;
    const shown = cells ? cells(result) : [[labels[0], say(result.before)], [labels[1], say(result.now)], [t.real, `<span class="truth">${real(result)}</span>`]];
    $('result').innerHTML = `<h3>${name}</h3><dl class="outcome ${cells ? 'counts' : ''}">${shown.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p>${why}</p>`;
  }

  /* ---------- Todo junto ---------- */

  function setLanguage(next) {
    language = next;
    const t = text();
    document.documentElement.lang = language;
    document.getElementById('more').href = `https://carmenhat.github.io/#${language}`;
    document.title = t.docTitle;
    for (const node of document.querySelectorAll('[data-t]')) node.textContent = t[node.dataset.t];
    for (const node of document.querySelectorAll('[data-legend]')) node.textContent = t.legend[node.dataset.legend];
    for (const button of document.querySelectorAll('[data-language]'))
      button.setAttribute('aria-pressed', button.dataset.language === language);
    $('how').innerHTML = t.how.map(([title, body]) => `<div><h3>${title}</h3><p>${body}</p></div>`).join('');
    drawRows();
    drawPanel();
    drawLimit();
    drawFailures();
  }

  function stopPlaying() {
    clearInterval(timer);
    timer = null;
  }
  function advance(hours) {
    now = Math.min(END, now + hours * HOUR);
    if (now >= END) stopPlaying();
    drawPanel();
  }

  document.addEventListener('click', ({ target }) => {
    const bar = target.closest('[data-limit]');
    if (bar) {
      limit = Number(bar.dataset.limit);
      return drawLimit();
    }
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.hours) {
      stopPlaying();
      advance(Number(button.dataset.hours));
    } else if (button.id === 'play') {
      if (timer) stopPlaying();
      else timer = setInterval(() => advance(1), 260);
      drawPanel();
    } else if (button.id === 'reset') {
      stopPlaying();
      restart();
      drawPanel();
    } else if (button.dataset.fail) {
      failure = button.dataset.fail;
      drawFailures();
      $('fails').querySelector('[aria-pressed="true"]').focus();
    } else if (button.dataset.language) {
      try { history.replaceState(null, '', `#${button.dataset.language}`); } catch { /* sin historial */ }
      setLanguage(button.dataset.language);
    }
  });
  document.addEventListener('change', ({ target }) => {
    if (target.id === 'monthly') return drawLimit();
    const id = target.dataset.mode;
    if (!id) return;
    focus = id;
    changes[id].push({ at: now, mode: target.value });
    drawPanel();
  });
  $('limit').addEventListener('input', ({ target }) => {
    limit = Number(target.value);
    drawLimit();
  });
  addEventListener('hashchange', () => {
    const next = location.hash.slice(1);
    if (Texts[next] && next !== language) setLanguage(next);
  });

  restart();
  const wanted = location.hash.slice(1);
  setLanguage(Texts[wanted] ? wanted : 'es');
})();
