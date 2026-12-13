/* ==========================================================================
 4. NAVIGATION & UI HELPERS
 ========================================================================== */
document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

function switchTab(tabName) {
  document
    .querySelectorAll(".nav-tab")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.tab === tabName),
    );
  document
    .querySelectorAll(".page-section")
    .forEach((s) =>
      s.classList.toggle("active", s.id === `tab-${tabName}`),
    );

  if (tabName === "dashboard") {
    renderDashboard();
  }
  if (tabName === "schedule") renderSchedule();
  if (tabName === "students") renderStudents();
  if (tabName === "tuition") renderTuition();
  if (tabName === "report") {
    renderReportEditorAndCard();
    requestAnimationFrame(updateReportPreviewScale);
  }
  if (tabName === "settings") renderSettingsForm();
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}
function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function showToast(msg) {
  const box = document.getElementById("toastBox");
  box.textContent = msg;
  box.classList.add("show");
  clearTimeout(box._t);
  box._t = setTimeout(() => box.classList.remove("show"), 2800);
}

function refreshAllUI() {
  updateSampleBannerVisibility();
  const curM = getCurrentMonthStr();
  if (!document.getElementById("tuitionMonthInput").value) {
    document.getElementById("tuitionMonthInput").value = curM;
  }
  if (!document.getElementById("reportMonthInput").value) {
    document.getElementById("reportMonthInput").value = curM;
  }
  populateStudentDropdowns();
  renderDashboard();
  renderSchedule();
  renderStudents();
  renderTuition();
  renderSettingsForm();
  renderReportEditorAndCard();
}

function populateStudentDropdowns() {
  const filterSel = document.getElementById("schedStudentFilter");
  const prevFilter = filterSel.value;
  filterSel.innerHTML =
    '<option value="all">Tất cả học sinh</option>' +
    appData.students
      .map(
        (s) => `<option value="${s.id}">${s.name} (${s.grade})</option>`,
      )
      .join("");
  if ([...filterSel.options].some((o) => o.value === prevFilter))
    filterSel.value = prevFilter;

  const repSel = document.getElementById("reportStudentSelect");
  const prevRep = repSel.value;
  repSel.innerHTML = appData.students.length
    ? appData.students
        .map(
          (s) =>
            `<option value="${s.id}">${s.name} — ${s.grade} (${s.subject})</option>`,
        )
        .join("")
    : '<option value="">Chưa có học sinh</option>';
  if ([...repSel.options].some((o) => o.value === prevRep))
    repSel.value = prevRep;
}
