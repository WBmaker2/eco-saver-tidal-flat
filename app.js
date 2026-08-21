(function (global) {
  "use strict";

  const model = global.EcoSaverModel;
  const ui = global.EcoSaverUI;
  const elements = ui.cacheElements();
  const labels = { waterLevel: "수위", development: "개발", conservation: "보전" };
  const objectLabels = { waterLevel: "수위를", development: "개발을", conservation: "보전을" };
  const directionLabels = { increase: "늘어날 것", decrease: "줄어들 것", same: "크게 달라지지 않을 것" };
  const teacherQuestions = ["공장을 켰는데도 점수를 지키려면 무엇을 조정해야 할까요?", "수위가 너무 낮거나 높으면 왜 문제가 될까요?", "보전 카드가 실제 갯벌에서는 어떤 시설이나 약속으로 나타날 수 있을까요?"];
  const state = {
    ...model.DEFAULTS,
    metrics: model.calculateMetrics(model.DEFAULTS),
    previousMetrics: model.calculateMetrics(model.DEFAULTS),
    reasonLog: [], selectedMission: "pollution", questionIndex: 0,
    prediction: null, predictionSubmitted: false, experimentStarted: false,
    activeVariable: null, hasInteracted: false, resultRecorded: false,
    phase: "idle", phaseLabel: "미시작", missionStates: {}
  };

  function cloneMetrics(metrics) {
    return { ...metrics, species: { ...metrics.species } };
  }

  function addReason(icon, text) {
    state.reasonLog = [...state.reasonLog, { icon, text, when: `최근 반영: ${new Date().toLocaleTimeString("ko-KR")}` }].slice(-6);
  }

  function calculate() {
    state.metrics = model.calculateMetrics({ waterLevel: state.waterLevel, development: state.development, conservation: state.conservation });
    ["development", "pollution", "purify"].forEach((missionId) => {
      const goalMet = model.getMissionGoal(missionId, state, state.metrics);
      state.missionStates[missionId] = model.getMissionState({ started: state.experimentStarted, hasInteracted: state.hasInteracted, resultRecorded: state.resultRecorded, goalMet });
    });
  }

  function render() {
    calculate();
    ui.render(state, elements, model);
    ui.renderMissions(state, elements, model);
    ui.updateResearch(state, elements);
  }

  function commitChange(icon, text) {
    state.hasInteracted = true;
    state.phase = "needs_record";
    state.phaseLabel = "기록 필요";
    addReason(icon, text);
    render();
  }

  function guardExperiment(variable) {
    if (!state.experimentStarted) {
      ui.showToast(elements, "예측을 제출하고 ‘탐구 시작’을 눌러 주세요.");
      render();
      return false;
    }
    if (state.activeVariable !== variable) {
      ui.showToast(elements, `이번 실험에서는 ‘${labels[state.activeVariable]}’만 바꿀 수 있습니다.`);
      render();
      return false;
    }
    return true;
  }

  function submitPrediction() {
    const reason = elements.predictionReason.value.trim();
    if (!reason) return ui.showToast(elements, "예측한 근거를 한 문장 이상 적어 주세요.");
    state.prediction = { variable: elements.variableSelect.value, variableLabel: labels[elements.variableSelect.value], objectLabel: objectLabels[elements.variableSelect.value], direction: elements.directionSelect.value, directionLabel: directionLabels[elements.directionSelect.value], reason };
    state.predictionSubmitted = true;
    state.phaseLabel = "예측 완료";
    ui.showToast(elements, "예측이 저장되었습니다. 이제 탐구를 시작할 수 있습니다.");
    render();
  }

  function startResearch() {
    if (!state.predictionSubmitted) return ui.showToast(elements, "먼저 예측을 제출해 주세요.");
    state.activeVariable = state.prediction.variable;
    state.previousMetrics = cloneMetrics(state.metrics);
    state.experimentStarted = true; state.hasInteracted = false; state.resultRecorded = false; state.phase = "investigating"; state.phaseLabel = "탐구 중";
    addReason("🔎", `‘${labels[state.activeVariable]}’ 한 가지 변인 실험을 시작했습니다. 다른 변인은 그대로 둡니다.`);
    render();
    document.querySelector("#tidal-flat-simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function changeWater(event) {
    if (!guardExperiment("waterLevel")) return;
    const previous = state.waterLevel; const next = Number(event.target.value); state.waterLevel = next;
    commitChange("💧", `수위를 ${previous}%에서 ${next}%로 바꾸었습니다. 같은 실험에서 다른 변인은 바꾸지 않습니다.`);
  }

  function toggle(variable, icon, description) {
    if (!guardExperiment(variable)) return;
    state[variable] = !state[variable];
    commitChange(icon, `${description} ${state[variable] ? "ON" : "OFF"}으로 바꾸었습니다.`);
  }

  function currentStatus() {
    addReason("👀", `현재 상태를 확인했습니다: 오염도 ${Math.round(state.metrics.pollution)}%, 건강도 ${Math.round(state.metrics.health)}점, 생물 ${Object.values(state.metrics.species).reduce((a, b) => a + b, 0)}마리입니다.`);
    ui.showToast(elements, "현재 상태를 확인했습니다. 이 단계는 탐구 시작과 다릅니다.");
    render();
  }

  function recordResult() {
    if (!state.hasInteracted) return ui.showToast(elements, "먼저 선택한 변인을 한 번 바꿔 보세요.");
    if (!elements.resultReason.value.trim()) return ui.showToast(elements, "예측과 실제 결과를 비교한 근거를 적어 주세요.");
    state.resultRecorded = true; state.phase = "recorded"; calculate(); state.phaseLabel = state.missionStates[state.selectedMission] === "달성" ? "달성" : "기록 완료";
    addReason("📝", `결과를 기록했습니다. ${elements.resultReason.value.trim()}`);
    ui.showToast(elements, "결과 기록이 저장되었습니다. 다음 변인 실험으로 이어갈 수 있습니다.");
    render();
  }

  function nextExperiment() {
    state.prediction = null; state.predictionSubmitted = false; state.experimentStarted = false; state.activeVariable = null; state.hasInteracted = false; state.resultRecorded = false; state.phase = "idle"; state.phaseLabel = "미시작"; state.previousMetrics = cloneMetrics(state.metrics);
    elements.predictionReason.value = ""; elements.resultReason.value = "";
    addReason("➡️", "현재 상태를 이어서 다음 변인 실험을 준비합니다. 새로운 예측을 먼저 적어 주세요.");
    render();
  }

  function resetExperiment() {
    Object.assign(state, { ...model.DEFAULTS, reasonLog: [], prediction: null, predictionSubmitted: false, experimentStarted: false, activeVariable: null, hasInteracted: false, resultRecorded: false, phase: "idle", phaseLabel: "미시작" });
    state.previousMetrics = model.calculateMetrics(model.DEFAULTS); elements.predictionReason.value = ""; elements.resultReason.value = ""; elements.variableSelect.value = "waterLevel"; elements.directionSelect.value = "increase";
    addReason("↩️", "처음의 중립 상태로 리셋했습니다."); render();
  }

  function setMission(id) { state.selectedMission = id; render(); }
  function updateQuestion() { const index = state.questionIndex % teacherQuestions.length; elements.teacherQuestionText.textContent = teacherQuestions[index]; elements.questionCounter.textContent = `${index + 1} / ${teacherQuestions.length}`; }
  function openQuestion() { updateQuestion(); ui.openDialog(elements.questionModal, elements.nextQuestionButton); }
  function closeQuestion() { ui.closeDialog(elements.questionModal, elements.showQuestionButton); }
  function openCertificate() { elements.certificateOwner.textContent = `${elements.studentNameInput.value.trim() || "갯벌 지킴이"} 구조대원`; elements.certificateSlogan.textContent = elements.sloganInput.value.trim() || "갯벌은 바다의 숨 쉬는 정화소입니다."; elements.certificateHealth.textContent = `${Math.round(state.metrics.health)}점`; elements.certificateEnv.textContent = `${Math.round(state.metrics.envScore)}점`; elements.certificatePurify.textContent = Math.round(state.metrics.purification); ui.openDialog(elements.certificateModal, elements.downloadCardButton); }
  function closeCertificate() { ui.closeDialog(elements.certificateModal, elements.issueCardButton); }
  function openUpdates() { ui.openDialog(elements.updatesModal, elements.closeUpdatesModal); }
  function closeUpdates() { ui.closeDialog(elements.updatesModal, elements.showUpdatesButton); }

  elements.waterLevel.addEventListener("input", changeWater);
  elements.developmentToggle.addEventListener("click", () => toggle("development", "🏭", "공장 및 해안도로 개발"));
  elements.conservationToggle.addEventListener("click", () => toggle("conservation", "♻️", "정화 시설 및 생태 탐방로 보전"));
  elements.currentStatusButton.addEventListener("click", currentStatus);
  elements.submitPredictionButton.addEventListener("click", submitPrediction);
  elements.startResearchButton.addEventListener("click", startResearch);
  elements.recordResultButton.addEventListener("click", recordResult);
  elements.nextExperimentButton.addEventListener("click", nextExperiment);
  elements.resetExperimentButton.addEventListener("click", resetExperiment);
  Object.entries(elements.missionCards).forEach(([id, card]) => card.addEventListener("click", () => setMission(id)));
  elements.showQuestionButton.addEventListener("click", openQuestion); elements.closeQuestionButton.addEventListener("click", closeQuestion); elements.closeQuestionModal.addEventListener("click", closeQuestion);
  elements.nextQuestionButton.addEventListener("click", () => { state.questionIndex += 1; updateQuestion(); });
  elements.issueCardButton.addEventListener("click", openCertificate); elements.closeModalButton.addEventListener("click", closeCertificate); elements.keepExploringButton.addEventListener("click", closeCertificate); elements.downloadCardButton.addEventListener("click", () => ui.downloadCard(elements, state, (message) => ui.showToast(elements, message)));
  elements.showUpdatesButton.addEventListener("click", openUpdates); elements.closeUpdatesModal.addEventListener("click", closeUpdates);
  [elements.questionModal, elements.certificateModal, elements.updatesModal].forEach((modal) => modal.addEventListener("click", (event) => { if (event.target === modal) ui.closeDialog(modal); }));
  document.addEventListener("keydown", (event) => { ui.trapModalFocus(event); if (event.key !== "Escape") return; if (elements.questionModal.classList.contains("open")) closeQuestion(); else if (elements.certificateModal.classList.contains("open")) closeCertificate(); else if (elements.updatesModal.classList.contains("open")) closeUpdates(); });

  render();
}(typeof globalThis !== "undefined" ? globalThis : window));
