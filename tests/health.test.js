const { test } = require('node:test');
const assert = require('node:assert/strict');
const Health = require('../src/health.js');
const Office = require('../src/office.js');
const Failures = require('../src/failures.js');

const { HOUR, check, checkErrorsOnly, formatTime, parseTime } = Health;
const NOW = Date.UTC(2026, 10, 4, 9);
const ago = (hours, result = 'OK') => ['x', formatTime(NOW - hours * HOUR), result, 1, ''];
const backup = Office.AUTOMATIONS.find(({ id }) => id === 'copia-seguridad');

test('la hora se lee con cero inicial y sin él', () => {
  assert.equal(parseTime('04/11/2026 08:38'), parseTime('4/11/2026 8:38'));
  assert.equal(parseTime('ayer'), null);
});
test('con 26 horas justas está al día; pasadas, callada', () => {
  assert.equal(check([ago(26)], NOW).state, 'ok');
  assert.equal(check([ago(26.1)], NOW).state, 'silent');
});
test('un error reciente sale como error', () => {
  assert.equal(check([ago(3), ago(1, 'ERROR')], NOW).state, 'error');
});
test('sin ningún latido, está callada', () => {
  assert.equal(check([], NOW).state, 'silent');
});
test('un latido del futuro no tapa al real', () => {
  assert.equal(check([ago(70), ago(-8)], NOW).state, 'silent');
  assert.equal(check([ago(-8)], NOW).state, 'suspect');
});
test('quien solo mira errores no ve a la que se calla', () => {
  const rows = Office.beats(backup, NOW, [{ at: Date.UTC(2026, 10, 3, 12), mode: 'silent' }]);
  assert.equal(checkErrorsOnly(rows, NOW), 'ok');
  assert.equal(check(rows, NOW).state, 'silent');
});
test('al volver a funcionar, vuelve a estar al día', () => {
  const changes = [{ at: Date.UTC(2026, 10, 2, 12), mode: 'silent' }, { at: Date.UTC(2026, 10, 3, 23), mode: 'works' }];
  assert.equal(check(Office.beats(backup, NOW, changes), NOW).state, 'ok');
});
test('con 26 horas no hay falsas alarmas; con 24, sí', () => {
  const worst = Office.healthyMonth(Office.AUTOMATIONS);
  assert.equal(Office.falseAlarmDays(worst, 26), 0);
  assert.ok(Office.falseAlarmDays(worst, 24) > 0);
});
test('una mensual con el límite de 26 horas da falsa alarma casi todo el mes', () => {
  const worst = Office.healthyMonth([...Office.AUTOMATIONS, Office.MONTHLY]);
  assert.equal(Office.falseAlarmDays(worst, 26), 30);
});
test('hora sin cero: antes callada, ahora al día', () => {
  const { before, now } = Failures.hour();
  assert.deepEqual([before.state, now.state], ['silent', 'ok']);
});
test('latido del futuro: antes al día, ahora callada', () => {
  const { before, now } = Failures.future();
  assert.deepEqual([before.state, now.state], ['ok', 'silent']);
});
test('pestañas cambiadas: antes se perdían latidos, ahora no', () => {
  const { sent, before, now } = Failures.tabs();
  assert.ok(before < sent);
  assert.equal(now, sent);
});
test('sin trabajo el fin de semana: late igual y no se marca', () => {
  const { before, now } = Failures.idle();
  assert.deepEqual([before.state, now.state], ['silent', 'ok']);
});
