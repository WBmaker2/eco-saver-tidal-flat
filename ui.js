(function (global) {
  "use strict";

  const ecoPositions = [{ x: 18, y: 76 }, { x: 34, y: 67 }, { x: 50, y: 79 }, { x: 66, y: 61 }, { x: 78, y: 75 }, { x: 28, y: 54 }, { x: 58, y: 50 }, { x: 84, y: 58 }];
  const pollutionPositions = [{ x: 82, y: 28, icon: "🏭" }, { x: 72, y: 47, icon: "🛢️" }, { x: 46, y: 58, icon: "💀" }, { x: 61, y: 70, icon: "🧪" }, { x: 25, y: 62, icon: "⚠️" }];

  function cacheElements() {
    const ids = ["waterLevel", "waterOutput", "developmentToggle", "conservationToggle", "aquarium", "waterRulerNeedle", "waterRulerZone", "emojiLayer", "purifyMessage", "pollutionValue", "pollutionFill", "healthValue", "healthFill", "topScore", "purifyBar", "envBar", "purifyValue", "envValue", "impactList", "missionStatus", "studentNameInput", "sloganInput", "issueCardButton", "showQuestionButton", "questionModal", "teacherQuestionText", "questionCounter", "nextQuestionButton", "closeQuestionButton", "closeQuestionModal", "certificateModal", "closeModalButton", "keepExploringButton", "downloadCardButton", "certificateOwner", "certificateSlogan", "certificateHealth", "certificateEnv", "certificatePurify", "toast", "variableSelect", "directionSelect", "predictionReason", "currentStatusButton", "submitPredictionButton", "startResearchButton", "researchPhase", "researchHint", "resultPhase", "comparisonGrid", "predictionSummary", "resultReason", "recordResultButton", "nextExperimentButton", "resetExperimentButton", "showUpdatesButton", "updatesModal", "closeUpdatesModal"];
    const elements = Object.fromEntries(ids.map((id) => [id, document.querySelector(`#${id}`)]));
    elements.simPanel = document.querySelector("#tidal-flat-simulator");
    elements.missionCards = { development: document.querySelector("#mission-development"), pollution: document.querySelector("#mission-pollution"), purify: document.querySelector("#mission-purify") };
    elements.missionCardText = { development: document.querySelector("#missionStatusDevelopment"), pollution: document.querySelector("#missionStatusPollution"), purify: document.querySelector("#missionStatusPurify") };
    elements.speciesCounts = { crab: document.querySelector("#crabCount"), fish: document.querySelector("#fishCount"), plant: document.querySelector("#plantCount") };
    return elements;
  }

  function setProgress(label, fill, value, model) {
    if (!fill) return;
    fill.style.width = `${model.clamp(value)}%`;
    const track = fill.closest(".progress-track");
    if (track) {
      track.setAttribute("aria-valuenow", String(Math.round(value)));
      track.setAttribute("aria-label", `${label} ${Math.round(value)}`);
    }
  }

  function renderAquarium(state, elements) {
    elements.aquarium.style.setProperty("--water-level", state.waterLevel);
    const { crab, fish, plant } = state.metrics.species;
    const icons = [...Array.from({ length: crab }, () => ["🦀", "게"]), ...Array.from({ length: fish }, () => ["🐟", "짱뚱어"]), ...Array.from({ length: plant }, () => ["🌱", "염생식물·조개"])];
    const pollutionCount = state.metrics.pollution >= 72 ? 5 : state.metrics.pollution >= 55 ? 4 : state.metrics.pollution >= 40 ? 2 : state.metrics.pollution >= 25 ? 1 : 0;
    const fragments = icons.map((item, index) => {
      const pos = ecoPositions[index % ecoPositions.length];
      return `<span class="eco-emoji" style="left:${pos.x}%;top:${pos.y}%;opacity:${state.metrics.pollution > 62 ? 0.62 : 1};">${item[0]}<small>${item[1]}</small></span>`;
    });
    if (state.metrics.pollution > 30 && icons.length === 0) fragments.push('<span class="eco-emoji" style="left:56%;top:72%;opacity:.5;">🧪<small>오염 정화 필요</small></span>');
    if (state.conservation) fragments.push('<span class="facility-emoji" style="left:14%;top:38%;">♻️</span><span class="facility-emoji" style="left:32%;top:38%;">🚶</span>');
    for (let index = 0; index < pollutionCount; index += 1) {
      const pos = pollutionPositions[index];
      fragments.push(`<span class="pollution-emoji" style="left:${pos.x}%;top:${pos.y}%;">${pos.icon}</span>`);
    }
    elements.emojiLayer.innerHTML = fragments.join("");
  }

  function renderComparison(state, elements) {
    const before = state.previousMetrics || state.metrics;
    const current = state.metrics;
    const rows = [["오염도", before.pollution, current.pollution, "%", true], ["건강도", before.health, current.health, "점", false], ["정화 능력", before.purification, current.purification, "", false], ["생물 수", Object.values(before.species).reduce((a, b) => a + b, 0), Object.values(current.species).reduce((a, b) => a + b, 0), "마리", false]];
    elements.comparisonGrid.innerHTML = rows.map(([label, oldValue, newValue, unit, inverse]) => {
      const delta = Math.round(newValue - oldValue);
      const direction = delta === 0 ? "변화 없음" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)}${unit}`;
      return `<div class="comparison-row"><span>${label}</span><strong>${Math.round(oldValue)}${unit} → ${Math.round(newValue)}${unit}</strong><em class="${inverse ? (delta <= 0 ? "good" : "bad") : (delta >= 0 ? "good" : "bad")}">${direction}</em></div>`;
    }).join("");
  }

  function render(state, elements, model) {
    const metrics = state.metrics;
    elements.waterOutput.textContent = `${state.waterLevel}%`;
    elements.waterLevel.value = state.waterLevel;
    elements.developmentToggle.setAttribute("aria-pressed", String(state.development));
    elements.conservationToggle.setAttribute("aria-pressed", String(state.conservation));
    elements.purifyMessage.textContent = model.isOptimalWater(state.waterLevel) ? "적정 수위에서 갯벌의 정화 작용을 비교해 보세요." : state.waterLevel < 30 ? "물이 너무 낮아 정화 면적이 부족한 조건입니다." : state.waterLevel > 85 ? "수위가 높아 생물이 머무를 갯벌이 줄어드는 조건입니다." : "수위를 50%~80% 사이로 맞추면 정화 능력이 좋아지는지 살펴보세요.";
    elements.pollutionValue.textContent = `${Math.round(metrics.pollution)}%`;
    elements.healthValue.textContent = `${Math.round(metrics.health)}점`;
    elements.topScore.textContent = `${Math.round(metrics.envScore)}점`;
    setProgress("갯벌 오염도", elements.pollutionFill, metrics.pollution, model);
    setProgress("생태계 건강 점수", elements.healthFill, metrics.health, model);
    elements.purifyBar.style.width = `${metrics.purification}%`;
    elements.envBar.style.width = `${metrics.envScore}%`;
    elements.purifyBar.textContent = Math.round(metrics.purification);
    elements.envBar.textContent = Math.round(metrics.envScore);
    elements.purifyValue.textContent = Math.round(metrics.purification);
    elements.envValue.textContent = Math.round(metrics.envScore);
    elements.speciesCounts.crab.textContent = metrics.species.crab;
    elements.speciesCounts.fish.textContent = metrics.species.fish;
    elements.speciesCounts.plant.textContent = metrics.species.plant;
    elements.aquarium.classList.remove("water-clean", "water-normal", "water-murky");
    elements.aquarium.classList.add(metrics.pollution <= 30 ? "water-clean" : metrics.pollution <= 60 ? "water-normal" : "water-murky");
    elements.waterRulerNeedle.style.top = `${100 - state.waterLevel}%`;
    renderAquarium(state, elements);
    renderComparison(state, elements);
    if (elements.predictionSummary) elements.predictionSummary.textContent = state.prediction ? `나의 예측: ${state.prediction.objectLabel} 바꾸면 결과가 ${state.prediction.directionLabel}이라고 생각했습니다. 근거: ${state.prediction.reason}` : "아직 제출한 예측이 없습니다.";
    const logItems = state.reasonLog.length ? [...state.reasonLog].reverse() : [{ icon: "📝", text: "현재 상태를 확인했습니다. 예측을 제출하면 탐구를 시작할 수 있습니다." }];
    elements.impactList.replaceChildren(...logItems.map((item) => {
      const row = document.createElement("div"); row.className = "impact-item";
      const icon = document.createElement("span"); icon.className = "impact-icon"; icon.setAttribute("aria-hidden", "true"); icon.textContent = item.icon;
      const body = document.createElement("span"); const title = document.createElement("strong"); title.textContent = item.text; const when = document.createElement("span"); when.textContent = item.when || "최근 변경 이유";
      body.append(title, when); row.append(icon, body); return row;
    }));
    elements.simPanel?.classList.toggle("sim-celebrating", state.metrics.envScore >= 80 && state.hasInteracted);
  }

  function renderMissions(state, elements, model) {
    ["development", "pollution", "purify"].forEach((key) => {
      const card = elements.missionCards[key];
      const status = state.missionStates[key];
      card.setAttribute("aria-selected", String(state.selectedMission === key));
      card.classList.toggle("completed", status === "달성");
      card.dataset.state = status;
      elements.missionCardText[key].textContent = `${status} · ${key === "development" ? `환경 점수 ${Math.round(state.metrics.envScore)}` : key === "pollution" ? `오염도 ${Math.round(state.metrics.pollution)}%` : `정화 능력 ${Math.round(state.metrics.purification)}`}`;
    });
    const selected = state.selectedMission || "pollution";
    elements.missionStatus.textContent = `${selected === "development" ? "개발도 하면서 80점 이상 유지" : selected === "pollution" ? "오염도 30% 이하 만들기" : "정화 능력 85 이상 만들기"} · ${state.missionStates[selected]}`;
  }

  function updateResearch(state, elements) {
    elements.researchPhase.textContent = state.phaseLabel;
    elements.resultPhase.textContent = state.phaseLabel === "미시작" || state.phaseLabel === "예측 완료" || state.phaseLabel === "탐구 중" ? "기록 필요" : state.phaseLabel;
    elements.startResearchButton.disabled = !state.predictionSubmitted || state.experimentStarted || state.phase === "recorded";
    elements.submitPredictionButton.disabled = state.experimentStarted;
    elements.recordResultButton.disabled = !state.hasInteracted || state.resultRecorded;
    elements.nextExperimentButton.disabled = !state.resultRecorded;
    elements.researchHint.textContent = state.predictionSubmitted ? `예측: ${state.prediction.objectLabel} 바꾸면 결과가 ${state.prediction.directionLabel}이라고 생각했습니다.` : "먼저 예측과 근거를 제출하면 탐구를 시작할 수 있습니다.";
    const active = state.phase === "investigating" || state.phase === "needs_record";
    elements.waterLevel.disabled = !active;
    elements.developmentToggle.disabled = !active;
    elements.conservationToggle.disabled = !active;
    [[elements.waterLevel, "waterLevel"], [elements.developmentToggle, "development"], [elements.conservationToggle, "conservation"]].forEach(([control, variable]) => control.setAttribute("aria-disabled", String(!active || state.activeVariable !== variable)));
    elements.comparisonGrid.setAttribute("aria-label", state.resultRecorded ? "기록된 실험 결과 비교" : "실험 전후 비교 미리보기");
  }

  let activeModal = null;
  let activeModalTrigger = null;
  function focusables(container) { return [...container.querySelectorAll("a[href],button,input,textarea,select,[tabindex]:not([tabindex='-1'])")].filter((item) => !item.disabled && item.offsetParent !== null); }
  function openDialog(modal, focusTarget) {
    activeModal = modal;
    activeModalTrigger = document.activeElement;
    const shell = document.querySelector(".app-shell");
    if ("inert" in shell) shell.inert = true; else shell.setAttribute("aria-hidden", "true");
    modal.classList.add("open");
    window.requestAnimationFrame(() => (focusTarget || focusables(modal)[0])?.focus());
  }
  function closeDialog(modal, fallback) {
    modal.classList.remove("open");
    if (activeModal === modal) {
      activeModal = null;
      const shell = document.querySelector(".app-shell");
      if ("inert" in shell) shell.inert = false; else shell.removeAttribute("aria-hidden");
      (fallback || activeModalTrigger)?.focus();
      activeModalTrigger = null;
    }
  }
  function trapModalFocus(event) {
    if (!activeModal || event.key !== "Tab") return;
    const items = focusables(activeModal);
    if (!items.length) return event.preventDefault();
    if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
    else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
  }
  function showToast(elements, message) { elements.toast.textContent = message; elements.toast.classList.add("show"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2400); }

  function downloadCard(elements, state, showToastFn) {
    const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 760;
    const ctx = canvas.getContext("2d"); const owner = `${elements.studentNameInput.value.trim() || "갯벌 지킴이"} 구조대원`; const slogan = elements.sloganInput.value.trim() || "갯벌은 바다의 숨 쉬는 정화소입니다.";
    ctx.fillStyle = "#edf8f2"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = "#ffffff"; ctx.fillRect(52, 52, 1096, 656); ctx.strokeStyle = "#137b72"; ctx.lineWidth = 8; ctx.strokeRect(70, 70, 1060, 620);
    ctx.fillStyle = "#137b72"; ctx.font = "700 34px sans-serif"; ctx.fillText("Eco-Saver Tidal Flat Mission", 112, 142); ctx.fillStyle = "#17302d"; ctx.font = "800 64px sans-serif"; ctx.fillText("지구 구조대 임명장", 112, 244); ctx.font = "700 28px sans-serif"; ctx.fillStyle = "#61736f"; ctx.fillText(`${owner} 임명`, 112, 336);
    ctx.fillStyle = "#f4fbf7"; ctx.fillRect(112, 352, 730, 164); ctx.fillStyle = "#24413d"; ctx.font = "800 42px sans-serif"; ctx.fillText(slogan.slice(0, 28), 142, 418);
    [["생태계 건강 점수", `${Math.round(state.metrics.health)}점`], ["환경 점수", `${Math.round(state.metrics.envScore)}점`], ["정화 능력 지수", `${Math.round(state.metrics.purification)}`]].forEach(([label, value], index) => { const x = 112 + index * 330; ctx.fillStyle = "#fff"; ctx.fillRect(x, 570, 288, 76); ctx.fillStyle = "#61736f"; ctx.font = "700 20px sans-serif"; ctx.fillText(label, x + 22, 600); ctx.fillStyle = "#17302d"; ctx.font = "800 34px sans-serif"; ctx.fillText(value, x + 22, 636); });
    const link = document.createElement("a"); link.download = "eco-saver-tidal-flat-card.png"; link.href = canvas.toDataURL("image/png"); link.click(); showToastFn("지구 구조대 임명장 이미지가 저장되었습니다.");
  }

  global.EcoSaverUI = { cacheElements, render, renderMissions, updateResearch, openDialog, closeDialog, trapModalFocus, showToast, downloadCard };
}(typeof globalThis !== "undefined" ? globalThis : window));
