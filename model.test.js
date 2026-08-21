const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("./model.js");

test("중립 초기 상태와 리셋 값은 수위 65, 개발 OFF, 보전 OFF이다", () => {
  assert.deepEqual(model.DEFAULTS, { waterLevel: 65, development: false, conservation: false });
  const metrics = model.calculateMetrics(model.DEFAULTS);
  const resetMetrics = model.calculateMetrics({ waterLevel: 65, development: false, conservation: false });
  assert.deepEqual(resetMetrics, metrics);
  assert.equal(Math.round(metrics.pollution), 13);
  assert.ok(metrics.health > 0);
});

test("수위만 바꾸면 수위 변인에 따른 계산 차이가 난다", () => {
  const before = model.calculateMetrics({ ...model.DEFAULTS, waterLevel: 65 });
  const after = model.calculateMetrics({ ...model.DEFAULTS, waterLevel: 20 });
  assert.notEqual(after.pollution, before.pollution);
  assert.notEqual(after.health, before.health);
  assert.notEqual(after.purification, before.purification);
});

test("개발만 바꾸면 개발 변인에 따른 계산 차이가 난다", () => {
  const base = model.calculateMetrics(model.DEFAULTS);
  const developed = model.calculateMetrics({ ...model.DEFAULTS, development: true });
  assert.ok(developed.pollution > base.pollution);
  assert.notEqual(developed.health, base.health);
  assert.notEqual(developed.purification, base.purification);
});

test("보전만 바꾸면 보전 변인에 따른 계산 차이가 난다", () => {
  const base = model.calculateMetrics(model.DEFAULTS);
  const conserved = model.calculateMetrics({ ...model.DEFAULTS, conservation: true });
  assert.ok(conserved.pollution < base.pollution);
  assert.notEqual(conserved.health, base.health);
  assert.notEqual(conserved.purification, base.purification);
});

test("미션은 목표를 이미 만족해도 조작과 결과 기록 전 자동 완료되지 않는다", () => {
  const metrics = model.calculateMetrics(model.DEFAULTS);
  ["development", "pollution", "purify"].forEach((missionId) => {
    const goalMet = model.getMissionGoal(missionId, model.DEFAULTS, metrics);
    assert.equal(model.getMissionState({ started: false, hasInteracted: false, resultRecorded: false, goalMet }), "미시작");
  });
  assert.equal(model.getMissionState({ started: true, hasInteracted: false, resultRecorded: false, goalMet: true }), "탐구 중");
  assert.equal(model.getMissionState({ started: true, hasInteracted: true, resultRecorded: false, goalMet: true }), "기록 필요");
  assert.equal(model.getMissionState({ started: true, hasInteracted: true, resultRecorded: true, goalMet: true }), "달성");
});
