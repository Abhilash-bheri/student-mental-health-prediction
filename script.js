/* =========================================================
   CONFIG
========================================================= */
const API_URL = "https://student-mental-health-prediction-q4oa.onrender.com";
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 94; // r = 94, matches style.css

/* =========================================================
   ELEMENT REFERENCES
========================================================= */
const form = document.getElementById("predictionForm");
const predictBtn = document.getElementById("predictBtn");
const predictBtnText = document.getElementById("predictBtnText");
const predictSpinner = document.getElementById("predictSpinner");
const apiErrorEl = document.getElementById("apiError");

const resultSection = document.getElementById("resultSection");
const overviewSection = document.getElementById("overviewSection");
const insightsSection = document.getElementById("insightsSection");

const gaugeFill = document.getElementById("gaugeFill");
const gaugeScore = document.getElementById("gaugeScore");
const gaugePercent = document.getElementById("gaugePercent");
const resultInterpretation = document.getElementById("resultInterpretation");

let lifestyleChartInstance = null;
let usageChartInstance = null;

/* =========================================================
   INIT
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  initSliders();
  initStressSelector();
  initSmoothScroll();
  form.addEventListener("submit", onFormSubmit);
});

/* --------- sliders: live value labels --------- */
function initSliders() {
  bindSliderOutput("usageHours", "usageHoursOut", "hrs");
  bindSliderOutput("studyHours", "studyHoursOut", "hrs");
  bindSliderOutput("activityHours", "activityHoursOut", "hrs");
  bindSliderOutput("sleepHours", "sleepHoursOut", "hrs");
}

function bindSliderOutput(inputId, outputId, unit) {
  const input = document.getElementById(inputId);
  const output = document.getElementById(outputId);
  const update = () => { output.textContent = `${parseFloat(input.value).toFixed(1)} ${unit}`; };
  input.addEventListener("input", update);
  update();
}

/* --------- stress level selector --------- */
function initStressSelector() {
  const options = document.querySelectorAll(".stress-option");
  const hiddenInput = document.getElementById("stressLevel");

  options.forEach((btn) => {
    btn.addEventListener("click", () => {
      options.forEach((b) => b.setAttribute("aria-checked", "false"));
      btn.setAttribute("aria-checked", "true");
      hiddenInput.value = btn.dataset.value;
      clearFieldError("stressLevel");
    });
  });
}

/* --------- smooth scroll to form --------- */
function initSmoothScroll() {
  document.getElementById("startAssessmentBtn").addEventListener("click", () => {
    document.getElementById("assessment").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

/* =========================================================
   FORM SUBMIT
========================================================= */
async function onFormSubmit(e) {
  e.preventDefault();
  hideApiError();

  const data = collectFormData();
  if (!validateFormData(data)) return;

  showLoading(true);

  try {
    const response = await fetch(`${API_URL}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (response.ok) {
      const result = await response.json();
      const score = result.Predicted_mental_health_score;
      displayPrediction(score);
      updateOverview(data);
      updateInsights(data);
      showLoading(false);
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (response.status === 422) {
      showApiError("Please check the entered information and try again.");
      showLoading(false);
    } else if (response.status >= 500) {
      showApiError("The prediction service encountered an error. Please try again.");
      showLoading(false);
    } else {
      showApiError("Something went wrong while contacting the prediction server.");
      showLoading(false);
    }
  } catch (err) {
    showApiError("Unable to connect to the prediction server. Please make sure the FastAPI backend is running.");
    showLoading(false);
  }
}

/* =========================================================
   COLLECT + VALIDATE
========================================================= */
function collectFormData() {
  return {
    Age: parseInt(document.getElementById("age").value, 10),
    Gender: document.getElementById("gender").value,
    Academic_Level: document.getElementById("academicLevel").value,
    Most_Used_Platform: document.getElementById("platform").value,
    Purpose_Of_Use: document.getElementById("purpose").value,
    Avg_Daily_Usage_Hours: parseFloat(document.getElementById("usageHours").value),
    Daily_Unlocks: parseInt(document.getElementById("dailyUnlocks").value, 10),
    Study_Hours: parseFloat(document.getElementById("studyHours").value),
    Physical_Activity_Hours: parseFloat(document.getElementById("activityHours").value),
    Sleep_Hours_Per_Night: parseFloat(document.getElementById("sleepHours").value),
    Stress_Level: document.getElementById("stressLevel").value,
  };
}

function validateFormData(data) {
  let valid = true;

  if (!Number.isFinite(data.Age) || data.Age < 10 || data.Age > 100) {
    setFieldError("age", "Enter an age between 10 and 100.");
    valid = false;
  } else {
    clearFieldError("age");
  }

  if (!data.Gender) { valid = false; }
  if (!data.Academic_Level) { valid = false; }
  if (!data.Most_Used_Platform) { valid = false; }
  if (!data.Purpose_Of_Use) { valid = false; }

  if (!Number.isFinite(data.Daily_Unlocks) || data.Daily_Unlocks < 0) {
    setFieldError("dailyUnlocks", "Daily unlocks cannot be negative.");
    valid = false;
  } else {
    clearFieldError("dailyUnlocks");
  }

  if (data.Sleep_Hours_Per_Night < 0 || data.Sleep_Hours_Per_Night > 14) {
    valid = false;
  }

  if (!data.Stress_Level) {
    setFieldError("stressLevel", "Select a stress level.");
    valid = false;
  } else {
    clearFieldError("stressLevel");
  }

  if (!valid) {
    showApiError("Please complete all required fields correctly before submitting.");
  }

  return valid;
}

function setFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`err-${fieldId}`);
  if (input) input.classList.add("invalid");
  if (errorEl) errorEl.textContent = message;
}

function clearFieldError(fieldId) {
  const input = document.getElementById(fieldId);
  const errorEl = document.getElementById(`err-${fieldId}`);
  if (input) input.classList.remove("invalid");
  if (errorEl) errorEl.textContent = "";
}

/* =========================================================
   LOADING / ERROR STATES
========================================================= */
function showLoading(isLoading) {
  predictBtn.disabled = isLoading;
  predictSpinner.hidden = !isLoading;
  predictBtnText.textContent = isLoading ? "Analyzing student profile..." : "Predict wellbeing score";
}

function showApiError(message) {
  apiErrorEl.textContent = message;
  apiErrorEl.hidden = false;
}

function hideApiError() {
  apiErrorEl.hidden = true;
  apiErrorEl.textContent = "";
}

/* =========================================================
   DISPLAY PREDICTION (gauge)
========================================================= */
function displayPrediction(score) {
  resultSection.hidden = false;
  resultSection.classList.add("reveal");

  const clamped = Math.max(0, Math.min(10, score));
  const percentage = (clamped / 10) * 100;

  // animate the number count-up
  animateNumber(gaugeScore, 0, clamped, 1000, (v) => v.toFixed(2));
  gaugePercent.textContent = `${percentage.toFixed(1)}%`;

  // animate the ring
  requestAnimationFrame(() => {
    const offset = GAUGE_CIRCUMFERENCE * (1 - percentage / 100);
    gaugeFill.style.strokeDashoffset = offset;
  });

  // interpretation text + active range highlight
  const ranges = document.querySelectorAll(".range-item");
  ranges.forEach((r) => r.classList.remove("active"));

  let label = "";
  let rangeKey = "";
  if (clamped >= 8) { label = "Higher predicted wellbeing score"; rangeKey = "top"; }
  else if (clamped >= 6) { label = "Moderate-to-higher predicted wellbeing score"; rangeKey = "high"; }
  else if (clamped >= 4) { label = "Moderate predicted score"; rangeKey = "mid"; }
  else { label = "Lower predicted score"; rangeKey = "low"; }

  resultInterpretation.textContent = label;
  const activeRange = document.querySelector(`.range-item[data-range="${rangeKey}"]`);
  if (activeRange) activeRange.classList.add("active");
}

function animateNumber(el, from, to, duration, format) {
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = from + (to - from) * eased;
    el.textContent = format(current);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* =========================================================
   DATA OVERVIEW: metrics, charts, badges, stress scale
========================================================= */
function updateOverview(data) {
  overviewSection.hidden = false;
  overviewSection.classList.add("reveal");

  updateMetrics(data);
  updateCharts(data);
  updateProfileBadges(data);
  updateStressScale(data.Stress_Level);
}

function updateMetrics(data) {
  const grid = document.getElementById("metricGrid");
  const metrics = [
    { icon: "🎂", label: "Age", value: `${data.Age}`, accent: "blue" },
    { icon: "📚", label: "Study", value: `${data.Study_Hours.toFixed(1)} hrs`, accent: "blue" },
    { icon: "💤", label: "Sleep", value: `${data.Sleep_Hours_Per_Night.toFixed(1)} hrs`, accent: "blue" },
    { icon: "🏃", label: "Activity", value: `${data.Physical_Activity_Hours.toFixed(1)} hrs`, accent: "blue" },
    { icon: "📱", label: "Usage", value: `${data.Avg_Daily_Usage_Hours.toFixed(1)} hrs`, accent: "yellow" },
    { icon: "🔓", label: "Unlocks", value: `${data.Daily_Unlocks}`, accent: "yellow" },
  ];

  grid.innerHTML = metrics.map((m) => `
    <div class="metric-card accent-${m.accent}">
      <span class="metric-icon">${m.icon}</span>
      <p class="metric-label">${m.label}</p>
      <p class="metric-value">${m.value}</p>
    </div>
  `).join("");
}

function updateCharts(data) {
  const blue = "#2955D9";
  const yellow = "#F5B301";

  // Lifestyle comparison: study / sleep / activity (blue) vs usage (yellow)
  const lifestyleCtx = document.getElementById("lifestyleChart");
  if (lifestyleChartInstance) lifestyleChartInstance.destroy();
  lifestyleChartInstance = new Chart(lifestyleCtx, {
    type: "bar",
    data: {
      labels: ["Study", "Sleep", "Activity", "Usage"],
      datasets: [{
        data: [
          data.Study_Hours,
          data.Sleep_Hours_Per_Night,
          data.Physical_Activity_Hours,
          data.Avg_Daily_Usage_Hours,
        ],
        backgroundColor: [blue, blue, blue, yellow],
        borderRadius: 8,
        maxBarThickness: 40,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: "Hours / day" }, grid: { color: "#EEF1F7" } },
        y: { grid: { display: false } },
      },
    },
  });

  // Digital usage: usage hours vs daily unlocks (both yellow-family, different context)
  const usageCtx = document.getElementById("usageChart");
  if (usageChartInstance) usageChartInstance.destroy();
  usageChartInstance = new Chart(usageCtx, {
    type: "doughnut",
    data: {
      labels: ["Usage hours (scaled)", "Daily unlocks (scaled)"],
      datasets: [{
        data: [data.Avg_Daily_Usage_Hours, data.Daily_Unlocks / 10],
        backgroundColor: [yellow, blue],
        borderWidth: 0,
      }],
    },
    options: {
      responsive: true,
      cutout: "62%",
      plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
    },
  });
}

function updateProfileBadges(data) {
  const el = document.getElementById("profileBadges");
  const badges = [
    data.Gender,
    data.Academic_Level,
    data.Most_Used_Platform,
    data.Purpose_Of_Use,
  ];
  el.innerHTML = badges.map((b) => `<span class="badge">${b}</span>`).join("");
}

function updateStressScale(level) {
  const labels = document.querySelectorAll(".stress-scale-labels span");
  labels.forEach((l) => l.classList.toggle("active", l.dataset.value === level));

  const positions = { "Low": 4, "Medium": 36, "High": 68, "Very High": 96 };
  const marker = document.getElementById("stressMarker");
  marker.style.left = `${positions[level] ?? 4}%`;
}

/* =========================================================
   INSIGHTS
========================================================= */
function updateInsights(data) {
  insightsSection.hidden = false;
  insightsSection.classList.add("reveal");

  const insights = [];

  if (data.Avg_Daily_Usage_Hours >= 5) {
    insights.push({ title: "Digital usage", text: "Your submitted profile indicates relatively high daily digital usage.", attention: true });
  } else {
    insights.push({ title: "Digital usage", text: "Your submitted daily digital usage is within a moderate range.", attention: false });
  }

  if (data.Sleep_Hours_Per_Night < 6) {
    insights.push({ title: "Sleep", text: "The submitted sleep duration is relatively low compared with the recommended range.", attention: true });
  } else {
    insights.push({ title: "Sleep", text: "The submitted sleep duration falls within a typical recommended range.", attention: false });
  }

  if (data.Study_Hours >= 8) {
    insights.push({ title: "Study", text: "The submitted profile contains a relatively high number of study hours.", attention: false });
  }

  if (data.Physical_Activity_Hours < 1) {
    insights.push({ title: "Physical activity", text: "The submitted profile shows relatively low physical activity.", attention: true });
  }

  if (data.Stress_Level === "Very High" || data.Stress_Level === "High") {
    insights.push({ title: "Stress", text: `The selected stress level is ${data.Stress_Level}.`, attention: true });
  }

  const grid = document.getElementById("insightsGrid");
  grid.innerHTML = insights.map((i) => `
    <div class="insight-card ${i.attention ? "attention" : ""}">
      <p class="insight-title">${i.title}</p>
      <p class="insight-text">${i.text}</p>
    </div>
  `).join("");
}
