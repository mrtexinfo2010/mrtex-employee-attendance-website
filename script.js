// এখানে আপনার Google Apps Script Web App URL টি বসান
const SCRIPT_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";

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

// পেজ লোড হলে আজকের তারিখ সেট করা এবং ডিফল্ট এমপ্লয়ি রো তৈরি করা
window.addEventListener("DOMContentLoaded", () => {
  const today = new Date().toISOString().split("T")[0];
  entryDateInput.value = today;

  defaultEmployees.forEach(name => {
    addEmployeeRow(name);
  });
});

// নতুন রো যোগ করার ফাংশন
function addEmployeeRow(name = "") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="emp-name" value="${name}" placeholder="Employee Name" required></td>
    <td><input type="text" class="visiting-area" placeholder="e.g. Uttara + Office"></td>
    <td><input type="text" class="in-time" placeholder="e.g. 9:00"></td>
    <td><input type="text" class="out-time" placeholder="e.g. 6:00"></td>
    <td style="text-align: center;">
      <button type="button" class="btn-delete" onclick="removeRow(this)">Remove</button>
    </td>
  `;
  tableBody.appendChild(tr);
}

// রো ডিলিট করার ফাংশন
function removeRow(btn) {
  const row = btn.closest("tr");
  row.remove();
}

addRowBtn.addEventListener("click", () => {
  addEmployeeRow("");
});

// ফর্ম সাবমিট এবং Google Sheet-এ ডেটা পাঠানো
movementForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (SCRIPT_URL === "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE") {
    showStatus("Please add your Google Apps Script URL in script.js first!", "error");
    return;
  }

  const selectedDate = entryDateInput.value;
  const rows = document.querySelectorAll("#tableBody tr");
  const entries = [];

  rows.forEach(row => {
    const name = row.querySelector(".emp-name").value.trim();
    const visitingArea = row.querySelector(".visiting-area").value.trim();
    const inTime = row.querySelector(".in-time").value.trim();
    const outTime = row.querySelector(".out-time").value.trim();

    if (name !== "") {
      entries.push({
        name: name,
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
    // CORS ইস্যু এড়াতে text/plain হিসেবে ডেটা পাঠানো হচ্ছে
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
      // সাবমিট হওয়ার পর Visiting Area, In এবং Out ঘরগুলো ক্লিয়ার করে দেওয়া
      document.querySelectorAll(".visiting-area, .in-time, .out-time").forEach(input => input.value = "");
    } else {
      showStatus("Error: " + result.message, "error");
    }
  } catch (error) {
    showStatus("Failed to connect to Google Sheet. Check your internet or Script URL.", "error");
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
