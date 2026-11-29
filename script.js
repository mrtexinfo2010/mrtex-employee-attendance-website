// আপনার Apps Script Web App URL
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwwcNN5HcUJAzNNxsabrafsK90tegfhp3V8AEGd6EeScdWQyy0Lfumxi4KVxjJmp2uISg/exec";

const THEME_STORAGE_KEY = "movement_log_theme";

// আপনার ছবির এমপ্লয়িদের ডিফল্ট তালিকা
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
const addRowBtn = document.getElementById("addRowBtn");
const movementForm = document.getElementById("movementForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

// Light / Dark থিম সেট করার ফাংশন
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

// পেজ লোড হলে থিম, আজকের তারিখ এবং ডিফল্ট এমপ্লয়ি রো তৈরি করা
window.addEventListener("DOMContentLoaded", () => {
  initTheme();

  const today = new Date().toISOString().split("T")[0];
  entryDateInput.value = today;

  defaultEmployees.forEach(name => {
    addEmployeeRow(name, "Present");
  });
});

// Status পরিবর্তন করলে সবুজ বা লাল মার্ক আপডেট করার ফাংশন
function updateStatusVisual(selectEl) {
  const row = selectEl.closest("tr");
  const badge = row.querySelector(".status-badge");
  const visitingInput = row.querySelector(".visiting-area");
  const inInput = row.querySelector(".in-time");
  const outInput = row.querySelector(".out-time");

  if (selectEl.value === "Present") {
    selectEl.classList.remove("is-absent");
    selectEl.classList.add("is-present");
    badge.className = "status-badge badge-present";
    badge.textContent = "🟢 Present";

    visitingInput.disabled = false;
    inInput.disabled = false;
    outInput.disabled = false;
    if (visitingInput.value === "Absent") {
      visitingInput.value = "";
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
    inInput.disabled = true;
    outInput.disabled = true;
  }
}

// নতুন রো যোগ করার ফাংশন
function addEmployeeRow(name = "", status = "Present") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="emp-name" value="${name}" placeholder="Employee Name" required></td>
    <td class="status-cell">
      <div class="status-box">
        <select class="status-select" onchange="updateStatusVisual(this)">
          <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
          <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
        </select>
        <span class="status-badge"></span>
      </div>
    </td>
    <td><input type="text" class="visiting-area" placeholder="e.g. Uttara + Office"></td>
    <td><input type="text" class="in-time" placeholder="e.g. 9:00"></td>
    <td><input type="text" class="out-time" placeholder="e.g. 6:00"></td>
    <td style="text-align: center;">
      <button type="button" class="btn-delete" onclick="removeRow(this)">Remove</button>
    </td>
  `;
  tableBody.appendChild(tr);

  const selectEl = tr.querySelector(".status-select");
  updateStatusVisual(selectEl);
}

// রো ডিলিট করার ফাংশন
function removeRow(btn) {
  const row = btn.closest("tr");
  row.remove();
}

addRowBtn.addEventListener("click", () => {
  addEmployeeRow("", "Present");
});

// ফর্ম সাবমিট এবং Google Sheet-এ ডেটা পাঠানো
movementForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const selectedDate = entryDateInput.value;
  const rows = document.querySelectorAll("#tableBody tr");
  const entries = [];

  rows.forEach(row => {
    const name = row.querySelector(".emp-name").value.trim();
    const status = row.querySelector(".status-select").value;
    const visitingArea = status === "Absent" ? "Absent" : row.querySelector(".visiting-area").value.trim();
    const inTime = status === "Absent" ? "" : row.querySelector(".in-time").value.trim();
    const outTime = status === "Absent" ? "" : row.querySelector(".out-time").value.trim();

    if (name !== "") {
      entries.push({
        name: name,
        status: status,
        visitingArea: visitingArea,
        inTime: inTime,
        outTime: outTime
      });
    }
  });

  if (entries.length === 0) {
    showStatus("No employee data to submit!", "error");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Saving to Google Sheet...";
  statusMessage.className = "status-hidden";

  const payload = {
    date: selectedDate,
    entries: entries
  };

  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.status === "success") {
      showStatus("Data successfully saved to Google Sheet!", "success");
      document.querySelectorAll("#tableBody tr").forEach(row => {
        const selectEl = row.querySelector(".status-select");
        selectEl.value = "Present";
        row.querySelector(".visiting-area").value = "";
        row.querySelector(".in-time").value = "";
        row.querySelector(".out-time").value = "";
        updateStatusVisual(selectEl);
      });
    } else {
      showStatus("Error: " + result.message, "error");
    }
  } catch (error) {
    showStatus("Failed to connect to Google Sheet. Check deployment access or internet.", "error");
    console.error(error);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Save to Google Sheet";
  }
});

function showStatus(msg, type) {
  statusMessage.textContent = msg;
  statusMessage.className = type === "success" ? "status-success" : "status-error";
}
