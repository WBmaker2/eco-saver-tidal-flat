(function (global) {
  "use strict";

  const DEFAULTS = Object.freeze({ waterLevel: 65, development: false, conservation: false });

  function clamp(value, min = 0, max = 100) {
    return Math.min(max, Math.max(min, value));
  }

  function isOptimalWater(level) {
    return level >= 50 && level <= 80;
  }

  function getSpeciesCounts(health, pollution) {
    const baseline = clamp(Math.round(health / 12) - Math.round(pollution / 38), 0, 9);
    const crab = clamp(Math.round(baseline * 0.34), 0, 5);
    const fish = clamp(Math.round(baseline * 0.33), 0, 4);
    return { crab, fish, plant: clamp(baseline - crab - fish, 0, 6) };
  }

  function calculateMetrics(input) {
    const scenario = { ...DEFAULTS, ...input };
    const optimal = isOptimalWater(scenario.waterLevel);
    const waterStress = scenario.waterLevel < 30 ? 10 : scenario.waterLevel > 90 ? 8 : scenario.waterLevel > 84 ? 5 : 0;
    const waterPurification = optimal ? 15 : 0;
    const basePurification = optimal ? 72 : Math.max(18, 72 - Math.abs(scenario.waterLevel - 65) * 1.35);
    const balanceBonus = scenario.development && scenario.conservation && optimal ? 18 : 0;
    const pollution = clamp(28 + (scenario.development ? 40 : 0) + (scenario.conservation ? -20 : 0) - waterPurification + waterStress);
    const health = clamp(72 + (scenario.development ? -30 : 0) + (scenario.conservation ? 20 : 0) + (optimal ? 10 : 0) - waterStress * 1.4 - Math.max(0, pollution - 55) * 0.24 + balanceBonus);
    const purification = clamp(basePurification + (scenario.conservation ? 15 : 0) - (scenario.development ? 8 : 0));
    const envScore = clamp(Math.round(health * 0.68 + (100 - pollution) * 0.32));
    return {
      pollution,
      health,
      purification,
      envScore,
      balanceBonus,
      species: getSpeciesCounts(health, pollution)
    };
  }

  function getMissionGoal(missionId, scenario, metrics) {
    if (missionId === "development") return scenario.development && metrics.envScore >= 80;
    if (missionId === "pollution") return metrics.pollution <= 30;
    return metrics.purification >= 85;
  }

  function getMissionState({ started = false, hasInteracted = false, resultRecorded = false, goalMet = false } = {}) {
    if (resultRecorded && hasInteracted && goalMet) return "달성";
    if (hasInteracted) return "기록 필요";
    if (started) return "탐구 중";
    return "미시작";
  }

  const api = { DEFAULTS, clamp, isOptimalWater, getSpeciesCounts, calculateMetrics, getMissionGoal, getMissionState };
  global.EcoSaverModel = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
}(typeof globalThis !== "undefined" ? globalThis : window));
