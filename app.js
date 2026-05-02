// ============================================================
//  KONFIGURASI – Ganti dengan URL Web App Google Apps Script
// ============================================================
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzEGBzw0oGTzm7LSn6O03zdJCzdGFRWz5CoXik46MLHsSC7mtABu-JhQO3HOuUUazI/exec";

// ============================================================
//  UTILITAS
// ============================================================

/** Hitung selisih hari antara sekarang dan deadline */
function daysUntil(dateStr) {
  const now  = new Date(); now.setHours(0, 0, 0, 0);
  const dead = new Date(dateStr);
  return Math.ceil((dead - now) / (1000 * 60 * 60 * 24));
}

/** Kembalikan class CSS berdasarkan sisa hari */
function deadlineClass(days) {
  if (days <= 1) return "deadline-urgent";
  if (days <= 3) return "deadline-soon";
  return "deadline-safe";
}

/** Kembalikan class badge berdasarkan sisa hari */
function badgeClass(days) {
  if (days <= 1) return "badge-urgent";
  if (days <= 3) return "badge-soon";
  return "badge-safe";
}

/** Label sisa hari */
function daysLabel(days) {
  if (days < 0)  return "Sudah lewat!";
  if (days === 0) return "Hari ini!";
  if (days === 1) return "Besok!";
  return `${days} hari lagi`;
}

/** Format tanggal ke dd/mm/yyyy */
function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

// ============================================================
//  NOTIFIKASI FORM
// ============================================================
function showNotif(msg, type = "success") {
  const el = document.getElementById("notif");
  el.textContent = msg;
  el.className = `rounded-xl px-4 py-3 text-sm font-medium ${
    type === "success"
      ? "bg-green-100 text-green-700 border border-green-200"
      : "bg-red-100 text-red-700 border border-red-200"
  }`;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 4000);
}

// ============================================================
//  RENDER CARD TUGAS
// ============================================================
function renderCard(row, index) {
  // row: [No, MataPelajaran, NamaGuru, NamaTugas, Status, Keterangan, Deadline, Jam, Timestamp]
  const [no, mapel, guru, nama, status, ket, deadline, jam] = row;
  const done   = status === "Selesai";
  const days  = daysUntil(deadline);
  const dClass = done ? "" : deadlineClass(days);
  const bClass = done ? "bg-gray-200 text-gray-500" : badgeClass(days);

  return `
    <div id="card-${index}" class="bg-white rounded-2xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-start gap-3 transition-all ${dClass} ${done ? "card-done" : ""}">
      <div class="flex-1 min-w-0">
        <div class="flex flex-wrap items-center gap-2 mb-1">
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full ${bClass}">
            ${done ? "✅ Selesai" : daysLabel(days)}
          </span>
          <span class="text-xs text-gray-400">${mapel}</span>
        </div>
        <p class="task-title font-semibold text-gray-800 text-sm leading-snug">${nama}</p>
        <p class="text-xs text-gray-400 mt-0.5">📅 ${formatDate(deadline)}${jam ? ` ⏰ ${jam}` : ""} · 👤 ${guru}${ket ? ` · ${ket}` : ""}</p>
      </div>
      <div class="flex gap-2 shrink-0 self-end sm:self-center">
        ${!done ? `
        <button onclick="markDone(${index})"
          class="text-xs px-3 py-1.5 rounded-xl font-medium transition active:scale-95"
          style="background-color:#DAF9DE; color:#1a6b2a;">
          ✔ Selesai
        </button>` : ""}
        <button onclick="openEditModal(${index})"
          class="text-xs px-3 py-1.5 rounded-xl font-medium bg-blue-50 text-blue-400 hover:bg-blue-100 transition active:scale-95">
          ✏️
        </button>
        <button onclick="deleteTask(${index})"
          class="text-xs px-3 py-1.5 rounded-xl font-medium bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-500 transition active:scale-95">
          🗑
        </button>
      </div>
    </div>
  `;
}

// ============================================================
//  STATE
// ============================================================
let tasks = [];
let activeFilter = "semua";

// ============================================================
//  FILTER
// ============================================================
function setFilter(val) {
  activeFilter = val;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active-filter"));
  document.getElementById("filter" + val.charAt(0).toUpperCase() + val.slice(1)).classList.add("active-filter");
  renderTaskList();
}

// ============================================================
//  LOAD TUGAS (doGet)
// ============================================================
async function loadTasks() {
  document.getElementById("loadingTasks").classList.remove("hidden");
  document.getElementById("taskList").innerHTML = "";
  document.getElementById("emptyState").classList.add("hidden");

  try {
    const res  = await fetch(`${APPS_SCRIPT_URL}?action=get&nocache=${Math.random().toString(36).slice(2)}`);
    const json = await res.json();

    if (json.status !== "success") throw new Error("Response bukan success");

    tasks = json.data || [];

    // Urutkan: belum → deadline ascending, selesai → paling bawah
    tasks.sort((a, b) => {
      const aDone = a[4] === "Selesai";
      const bDone = b[4] === "Selesai";
      if (aDone !== bDone) return aDone ? 1 : -1;
      const aDate = new Date(`${a[6]}T${a[7] || "23:59"}`);
      const bDate = new Date(`${b[6]}T${b[7] || "23:59"}`);
      return aDate - bDate;
    });

    renderTaskList();
  } catch (err) {
    console.error(err);
    document.getElementById("taskList").innerHTML = `
      <div class="text-center py-8 text-red-400 text-sm">
        ⚠️ Gagal memuat tugas. Periksa koneksi atau URL Apps Script.<br/>
        <span class="text-xs text-gray-400">${err.message}</span>
      </div>`;
  } finally {
    document.getElementById("loadingTasks").classList.add("hidden");
  }
}

function renderTaskList() {
  const list   = document.getElementById("taskList");
  const search = (document.getElementById("searchInput")?.value || "").toLowerCase();

  const filtered = tasks.filter(row => {
    const matchFilter =
      activeFilter === "semua" ||
      (activeFilter === "belum"   && row[4] !== "Selesai") ||
      (activeFilter === "selesai" && row[4] === "Selesai");
    const matchSearch =
      !search ||
      row[1].toLowerCase().includes(search) ||
      row[3].toLowerCase().includes(search);
    return matchFilter && matchSearch;
  });

  if (filtered.length === 0) {
    document.getElementById("emptyState").classList.remove("hidden");
    list.innerHTML = "";
    return;
  }
  document.getElementById("emptyState").classList.add("hidden");
  list.innerHTML = filtered.map(row => renderCard(row, tasks.indexOf(row))).join("");
}

// ============================================================
//  TANDAI SELESAI (update lokal + kirim ke sheet)
// ============================================================
async function markDone(index) {
  tasks[index][4] = "Selesai";
  renderTaskList();

  try {
    const params = new URLSearchParams({ action: "update", no: tasks[index][0], status: "Selesai" });
    await fetch(`${APPS_SCRIPT_URL}?${params.toString()}`);
  } catch (e) {
    console.warn("Gagal sync status ke sheet:", e.message);
  }
}

// ============================================================
//  HAPUS TUGAS (hapus lokal + kirim ke sheet)
// ============================================================
async function deleteTask(index) {
  const no = tasks[index][0];
  tasks.splice(index, 1);
  renderTaskList();

  try {
    const params = new URLSearchParams({ action: "delete", no });
    await fetch(`${APPS_SCRIPT_URL}?${params.toString()}`);
  } catch (e) {
    console.warn("Gagal sync hapus ke sheet:", e.message);
  }
}

// ============================================================
//  SUBMIT FORM – kirim via GET params (bypass CORS)
// ============================================================
document.getElementById("taskForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const mapel    = document.getElementById("mapel").value.trim();
  const guru     = document.getElementById("guru").value.trim();
  const nama     = document.getElementById("namaTugas").value.trim();
  const deadline = document.getElementById("deadline").value;
  const jam      = document.getElementById("jam").value;
  const ket      = document.getElementById("keterangan").value.trim();

  if (!mapel || !guru || !nama || !deadline || !jam) {
    showNotif("⚠️ Mata pelajaran, nama guru, nama tugas, deadline, dan jam wajib diisi!", "error");
    return;
  }

  const btn     = document.getElementById("submitBtn");
  const btnText = document.getElementById("btnText");
  const spinner = document.getElementById("btnSpinner");
  btn.disabled  = true;
  btnText.textContent = "Menyimpan...";
  spinner.classList.remove("hidden");

  const cleanup = () => {
    btn.disabled = false;
    btnText.textContent = "Simpan Tugas";
    spinner.classList.add("hidden");
  };

  try {
    // Kirim via GET query params — tidak ada CORS issue
    const params = new URLSearchParams({
      action: "add",
      mataPelajaran: mapel,
      namaGuru: guru,
      namaTugas: nama,
      keterangan: ket,
      deadline,
      jam
    });

    const res  = await fetch(`${APPS_SCRIPT_URL}?${params.toString()}`);
    const json = await res.json();

    if (json.status !== "success") throw new Error(json.message || "Gagal menyimpan");

    cleanup();
    showNotif("✅ Tugas berhasil disimpan!", "success");
    document.getElementById("taskForm").reset();
    setTimeout(() => loadTasks(), 3000);
  } catch (err) {
    cleanup();
    console.error(err);
    showNotif(`❌ Gagal menyimpan: ${err.message}`, "error");
  }
});

// ============================================================
//  EDIT TUGAS
// ============================================================
function openEditModal(index) {
  const row = tasks[index];
  document.getElementById("editNo").value       = row[0];
  document.getElementById("editMapel").value    = row[1];
  document.getElementById("editGuru").value     = row[2];
  document.getElementById("editNama").value     = row[3];
  document.getElementById("editKet").value      = row[5];
  document.getElementById("editDeadline").value = row[6];
  document.getElementById("editJam").value      = row[7] || "";
  document.getElementById("editModal").dataset.index = index;
  document.getElementById("editNotif").classList.add("hidden");
  const modal = document.getElementById("editModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeEditModal() {
  const modal = document.getElementById("editModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

async function saveEdit() {
  const index    = parseInt(document.getElementById("editModal").dataset.index);
  const no       = document.getElementById("editNo").value;
  const mapel    = document.getElementById("editMapel").value.trim();
  const guru     = document.getElementById("editGuru").value.trim();
  const nama     = document.getElementById("editNama").value.trim();
  const ket      = document.getElementById("editKet").value.trim();
  const deadline = document.getElementById("editDeadline").value;
  const jam      = document.getElementById("editJam").value;

  if (!mapel || !guru || !nama || !deadline || !jam) {
    const notif = document.getElementById("editNotif");
    notif.textContent = "⚠️ Semua field wajib diisi kecuali keterangan!";
    notif.className = "rounded-xl px-4 py-3 text-sm font-medium bg-red-100 text-red-700 border border-red-200";
    notif.classList.remove("hidden");
    return;
  }

  document.getElementById("editSaveBtn").textContent = "Menyimpan...";

  try {
    const params = new URLSearchParams({
      action: "edit", no,
      mataPelajaran: mapel, namaGuru: guru, namaTugas: nama,
      keterangan: ket, deadline, jam
    });
    const res  = await fetch(`${APPS_SCRIPT_URL}?${params.toString()}`);
    const json = await res.json();
    if (json.status !== "success") throw new Error(json.message);

    tasks[index][1] = mapel;
    tasks[index][2] = guru;
    tasks[index][3] = nama;
    tasks[index][5] = ket;
    tasks[index][6] = deadline;
    tasks[index][7] = jam;

    closeEditModal();
    renderTaskList();
  } catch (err) {
    const notif = document.getElementById("editNotif");
    notif.textContent = `❌ Gagal menyimpan: ${err.message}`;
    notif.className = "rounded-xl px-4 py-3 text-sm font-medium bg-red-100 text-red-700 border border-red-200";
    notif.classList.remove("hidden");
  } finally {
    document.getElementById("editSaveBtn").textContent = "Simpan";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("editModal").addEventListener("click", function(e) {
    if (e.target === this) closeEditModal();
  });
});

// ============================================================
//  INIT
// ============================================================
// Pastikan spinner button tersembunyi saat halaman pertama load
document.getElementById("btnSpinner").classList.add("hidden");
document.getElementById("submitBtn").disabled = false;
document.getElementById("btnText").textContent = "Simpan Tugas";
loadTasks();
