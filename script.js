const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwwcNN5HcUJAzNNxsabrafsK90tegfhp3V8AEGd6EeScdWQyy0Lfumxi4KVxjJmp2uISg/exec";

const THEME_STORAGE_KEY = "movement_log_theme";
const DEFAULT_SCHEDULED_TIME = "09:00";

const defaultEmployees = [
  "Tahmina Islam",
  "Nazmul Islam",
  "Tazul Islam",
  "Nahidul Islam",
  "Al-amin",
  "Siddikur Rahman",
  "Lalon Mia",
  "Rahat Hossain",
  "Suvo Islam",
  "Shakib Ahmad",
  "Rohan Hossain",
  "Borhan Hossain"
];

const tableBody = document.getElementById("tableBody");
const entryDateInput = document.getElementById("entryDate");
const reloadDateBtn = document.getElementById("reloadDateBtn");
const addRowBtn = document.getElementById("addRowBtn");
const movementForm = document.getElementById("movementForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");
const syncBanner = document.getElementById("syncBanner");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

// থিম কন্ট্রোল
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeText.textContent = isDark ? "Light Mode" : "Dark Mode";
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
}

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }
}

themeToggleBtn.addEventListener("click", () => {
  const isCurrentlyDark = document.body.classList.contains("dark-theme");
  applyTheme(isCurrentlyDark ? "light" : "dark");
});

// সময় পার্স করার ফাংশন (যেমন: "9:00", "09:15", "9.05", "18:30")
function parseTimeToMinutes(rawStr) {
  if (!rawStr) return null;
  const cleaned = String(rawStr).trim().replace(".", ":");
  const parts = cleaned.split(":");
  if (parts.length < 2) return null;

  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return hours * 60 + minutes;
}

function formatDiffMinutes(diffMins) {
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

// Scheduled ও In Time তুলনা করে Early / On Time / Late হিসাব করা
function calculateArrival(status, scheduledStr, inTimeStr) {
  if (status === "Absent") {
    return { label: "Absent", className: "arrival-late" };
  }

  const inMins = parseTimeToMinutes(inTimeStr);
  if (inMins === null) {
    return { label: "—", className: "arrival-neutral" };
  }

  const schedMins = parseTimeToMinutes(scheduledStr || DEFAULT_SCHEDULED_TIME);
  if (schedMins === null) {
    return { label: "Recorded", className: "arrival-ontime" };
  }

  if (inMins < schedMins) {
    return {
      label: `Early (${formatDiffMinutes(schedMins - inMins)})`,
      className: "arrival-early"
    };
  }

  if (inMins > schedMins) {
    return {
      label: `Late (${formatDiffMinutes(inMins - schedMins)})`,
      className: "arrival-late"
    };
  }

  return { label: "On Time", className: "arrival-ontime" };
}

function updateRowArrival(row) {
  const status = row.querySelector(".status-select").value;
  const scheduled = row.querySelector(".scheduled-time").value;
  const inTime = row.querySelector(".in-time").value;
  const pill = row.querySelector(".arrival-pill");

  const info = calculateArrival(status, scheduled, inTime);
  pill.textContent = info.label;
  pill.className = `arrival-pill ${info.className}`;
}

function updateStatusVisual(selectEl) {
  const row = selectEl.closest("tr");
  const badge = row.querySelector(".status-badge");
  const visitingInput = row.querySelector(".visiting-area");
  const schedInput = row.querySelector(".scheduled-time");
  const inInput = row.querySelector(".in-time");
  const outInput = row.querySelector(".out-time");

  if (selectEl.value === "Present") {
    selectEl.classList.remove("is-absent");
    selectEl.classList.add("is-present");
    badge.className = "status-badge badge-present";
    badge.textContent = "🟢 Present";

    visitingInput.disabled = false;
    schedInput.disabled = false;
    inInput.disabled = false;
    outInput.disabled = false;

    if (visitingInput.value === "Absent") {
      visitingInput.value = "";
    }
    if (!schedInput.value.trim()) {
      schedInput.value = DEFAULT_SCHEDULED_TIME;
    }
  } else {
    selectEl.classList.remove("is-present");
    selectEl.classList.add("is-absent");
    badge.className = "status-badge badge-absent";
    badge.textContent = "🔴 Absent";

    visitingInput.value = "Absent";
    inInput.value = "";
    outInput.value = "";
    visitingInput.disabled = true;
    schedInput.disabled = true;
    inInput.disabled = true;
    outInput.disabled = true;
  }

  updateRowArrival(row);
}

function addEmployeeRow(data = {}) {
  const name = data.name || "";
  const status = data.status === "Absent" ? "Absent" : "Present";
  const visitingArea = data.visitingArea || "";
  const scheduled = data.scheduled || DEFAULT_SCHEDULED_TIME;
  const inTime = data.inTime || "";
  const outTime = data.outTime || "";

  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="col-name"><input type="text" class="emp-name" value="${escapeAttr(name)}" placeholder="Employee Name" required></td>
    <td class="status-cell">
      <div class="status-box">
        <select class="status-select" onchange="updateStatusVisual(this)">
          <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
          <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
        </select>
        <span class="status-badge"></span>
      </div>
    </td>
    <td><input type="text" class="visiting-area" value="${escapeAttr(visitingArea)}" placeholder="e.g. Uttara + Office"></td>
    <td class="col-time"><input type="text" class="scheduled-time" value="${escapeAttr(scheduled)}" placeholder="09:00" oninput="updateRowArrival(this.closest('tr'))"></td>
    <td class="col-time"><input type="text" class="in-time" value="${escapeAttr(inTime)}" placeholder="e.g. 8:45" oninput="updateRowArrival(this.closest('tr'))"></td>
    <td class="col-time"><input type="text" class="out-time" value="${escapeAttr(outTime)}" placeholder="e.g. 6:00"></td>
    <td class="arrival-cell"><span class="arrival-pill arrival-neutral">—</span></td>
    <td style="text-align: center;">
      <button type="button" class="btn-delete" onclick="removeRow(this)">Remove</button>
    </td>
  `;
  tableBody.appendChild(tr);

  const selectEl = tr.querySelector(".status-select");
  updateStatusVisual(selectEl);
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function removeRow(btn) {
  const row = btn.closest("tr");
  row.remove();
}

addRowBtn.addEventListener("click", () => {
  addEmployeeRow({ name: "", status: "Present", scheduled: DEFAULT_SCHEDULED_TIME });
});

function setSyncBanner(text, mode) {
  syncBanner.textContent = text;
  syncBanner.className = `sync-banner sync-${mode}`;
}

function renderDefaultRows() {
  tableBody.innerHTML = "";
  defaultEmployees.forEach(name => {
    addEmployeeRow({ name, status: "Present", scheduled: DEFAULT_SCHEDULED_TIME });
  });
}

// নির্বাচিত তারিখের আগের ডেটা Google Sheet থেকে লোড করা
async function loadDateEntries(isoDate) {
  if (!isoDate) return;

  setSyncBanner(`Checking Google Sheet for ${isoDate}...`, "loading");

  try {
    const url = `${SCRIPT_URL}?date=${encodeURIComponent(isoDate)}&_t=${Date.now()}`;
    const response = await fetch(url);
    const result = await response.json();

    if (result.status === "success" && Array.isArray(result.entries) && result.entries.length > 0) {
      tableBody.innerHTML = "";
      result.entries.forEach(item => addEmployeeRow(item));
      setSyncBanner(
        `Loaded ${result.entries.length} saved entries for ${isoDate} — edit any time/area and click Save / Update.`,
        "loaded"
      );
    } else {
      renderDefaultRows();
      setSyncBanner(`No saved data yet for ${isoDate} — ready for fresh entry.`, "new");
    }
  } catch (err) {
    renderDefaultRows();
    setSyncBanner(`Could not fetch existing rows for ${isoDate}. You can still enter and save.`, "new");
    console.error(err);
  }
}

entryDateInput.addEventListener("change", () => {
  loadDateEntries(entryDateInput.value);
});

reloadDateBtn.addEventListener("click", () => {
  loadDateEntries(entryDateInput.value);
});

window.addEventListener("DOMContentLoaded", () => {
  initTheme();
  const today = new Date().toISOString().split("T")[0];
  entryDateInput.value = today;
  loadDateEntries(today);
});

// ফর্ম সাবমিট বা লাইভ আপডেট
movementForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const selectedDate = entryDateInput.value;
  const rows = document.querySelectorAll("#tableBody tr");
  const entries = [];

  rows.forEach(row => {
    const name = row.querySelector(".emp-name").value.trim();
    const status = row.querySelector(".status-select").value;
    const visitingArea = status === "Absent" ? "Absent" : row.querySelector(".visiting-area").value.trim();
    const scheduled = status === "Absent" ? "" : (row.querySelector(".scheduled-time").value.trim() || DEFAULT_SCHEDULED_TIME);
    const inTime = status === "Absent" ? "" : row.querySelector(".in-time").value.trim();
    const outTime = status === "Absent" ? "" : row.querySelector(".out-time").value.trim();
    const arrival = calculateArrival(status, scheduled, inTime).label;

    if (name !== "") {
      entries.push({
        name,
        status,
        visitingArea,
        scheduled,
        inTime,
        outTime,
        arrival
      });
    }
  });

  if (entries.length === 0) {
    showStatus("No employee data to submit!", "error");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Saving / Updating Google Sheet...";
  statusMessage.className = "status-hidden";

  const payload = {
    date: selectedDate,
    entries: entries
  };

  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.status === "success") {
      showStatus(`Saved & updated data for ${selectedDate} in Google Sheet!`, "success");
      await loadDateEntries(selectedDate);
    } else {
      showStatus("Error: " + result.message, "error");
    }
  } catch (error) {
    showStatus("Failed to connect to Google Sheet. Check deployment access or internet.", "error");
    console.error(error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Save / Update Google Sheet";
  }
});

function showStatus(msg, type) {
  statusMessage.textContent = msg;
  statusMessage.className = type === "success" ? "status-success" : "status-error";
}
