/* ==========================================================================
 8. STUDENTS MANAGEMENT
 ========================================================================== */
function renderStudents() {
  const q = document
    .getElementById("studentSearchInput")
    .value.toLowerCase()
    .trim();
  const stFilter = document.getElementById("studentStatusFilter").value;

  const list = appData.students.filter((s) => {
    if (stFilter !== "all" && s.status !== stFilter) return false;
    if (
      q &&
      !`${s.name} ${s.grade} ${s.subject} ${s.parentPhone}`
        .toLowerCase()
        .includes(q)
    )
      return false;
    return true;
  });

  const tbody = document.getElementById("studentsTableBody");
  if (!list.length) {
    tbody.innerHTML =
      '<tr><td colspan="7" class="text-center" style="padding:24px; color:var(--text-muted);">Chưa có học sinh nào. Bấm "+ Thêm học sinh" ở góc trên để bắt đầu.</td></tr>';
    return;
  }

  const unitMap = {
    session: "/ buổi",
    hour: "/ giờ",
    monthly: "/ tháng",
  };

  tbody.innerHTML = list
    .map(
      (s) => `
  <tr>
    <td data-label="Họ và tên">
      <span><strong>${s.name}</strong>${s.isSample ? '<span class="badge" style="background:#fef3c7; color:#92400e; margin-left:6px;">Mẫu</span>' : ""}</span>
    </td>
    <td data-label="Lớp / Môn">${s.grade} • ${s.subject}</td>
    <td data-label="SĐT Phụ huynh">${s.parentPhone || "—"}</td>
    <td data-label="Học phí"><span><strong>${formatMoney(s.rate)}</strong> <span style="color:var(--text-muted); font-size:0.84rem;">${unitMap[s.billingType] || ""}</span></span></td>
    <td data-label="Trạng thái">
      <span class="badge ${s.status === "active" ? "badge-paid" : "badge-cancelled"}">
        ${s.status === "active" ? "Đang học" : "Tạm nghỉ"}
      </span>
    </td>
    <td data-label="Ghi chú" style="max-width:220px; color:var(--text-muted); font-size:0.85rem;">${s.note || "—"}</td>
    <td data-label="Thao tác" class="text-right td-actions" style="white-space:nowrap;">
      <button class="btn btn-secondary btn-sm" onclick="openStudentModal('${s.id}')">Sửa</button>
      <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}')">Xóa</button>
    </td>
  </tr>
`,
    )
    .join("");
}

function openStudentModal(studentId = null) {
  document.getElementById("studentModalTitle").textContent = studentId
    ? "Chỉnh sửa học sinh"
    : "Thêm học sinh mới";
  document.getElementById("stuId").value = studentId || "";

  if (studentId) {
    const s = appData.students.find((x) => x.id === studentId);
    if (!s) return;
    document.getElementById("stuName").value = s.name;
    document.getElementById("stuGrade").value = s.grade;
    document.getElementById("stuSubject").value = s.subject;
    document.getElementById("stuPhone").value = s.parentPhone || "";
    document.getElementById("stuBillingType").value =
      s.billingType || "session";
    document.getElementById("stuRate").value = s.rate;
    document.getElementById("stuStatus").value = s.status || "active";
    document.getElementById("stuNote").value = s.note || "";
  } else {
    document.getElementById("studentForm").reset();
    document.getElementById("stuBillingType").value = "session";
    document.getElementById("stuRate").value = 250000;
    document.getElementById("stuStatus").value = "active";
  }
  openModal("studentModal");
}

function submitStudentForm(e) {
  e.preventDefault();
  const id = document.getElementById("stuId").value;
  const payload = {
    name: document.getElementById("stuName").value.trim(),
    grade: document.getElementById("stuGrade").value.trim(),
    subject: document.getElementById("stuSubject").value.trim(),
    parentPhone: document.getElementById("stuPhone").value.trim(),
    billingType: document.getElementById("stuBillingType").value,
    rate: Number(document.getElementById("stuRate").value) || 0,
    status: document.getElementById("stuStatus").value,
    note: document.getElementById("stuNote").value.trim(),
  };

  if (id) {
    const existing = appData.students.find((s) => s.id === id);
    if (existing) Object.assign(existing, payload);
  } else {
    appData.students.push({ id: `stu_${Date.now()}`, ...payload });
  }

  markDataChanged();
  closeModal("studentModal");
  refreshAllUI();
  showToast("Đã lưu thông tin học sinh!");
}

function deleteStudent(studentId) {
  if (!confirm("Xóa học sinh này khỏi danh sách?")) return;
  appData.students = appData.students.filter((s) => s.id !== studentId);
  markDataChanged();
  refreshAllUI();
  showToast("Đã xóa học sinh.");
}
