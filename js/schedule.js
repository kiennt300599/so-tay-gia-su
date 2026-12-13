/* ==========================================================================
 7. SCHEDULE & OVERLAP DETECTION
 ========================================================================== */
function timeToMinutes(tStr) {
  const [h, m] = (tStr || "00:00").split(":").map(Number);
  return h * 60 + m;
}

function findOverlappingSessions(
  dateStr,
  startStr,
  endStr,
  ignoreSessionId = null,
  ignoreGroupId = null,
) {
  const s1 = timeToMinutes(startStr);
  const e1 = timeToMinutes(endStr);
  if (e1 <= s1) return [];

  return appData.sessions.filter((other) => {
    if (other.id === ignoreSessionId) return false;
    if (ignoreGroupId && other.groupId === ignoreGroupId) return false;
    if (other.date !== dateStr || other.status === "cancelled")
      return false;
    const s2 = timeToMinutes(other.startTime);
    const e2 = timeToMinutes(other.endTime);
    return s1 < e2 && e1 > s2;
  });
}

function setScheduleView(view) {
  scheduleView = view;
  document.getElementById("btnViewWeek").className =
    `btn btn-sm ${view === "week" ? "btn-primary" : "btn-secondary"}`;
  document.getElementById("btnViewMonth").className =
    `btn btn-sm ${view === "month" ? "btn-primary" : "btn-secondary"}`;
  renderSchedule();
}

function navigateSchedule(dir) {
  if (dir === 0) {
    scheduleAnchorDate = new Date();
  } else if (scheduleView === "week") {
    scheduleAnchorDate.setDate(scheduleAnchorDate.getDate() + dir * 7);
  } else {
    scheduleAnchorDate.setMonth(scheduleAnchorDate.getMonth() + dir);
  }
  renderSchedule();
}

function getMondayOfWeek(d) {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function renderSchedule() {
  const filterStuId = document.getElementById("schedStudentFilter").value;
  const filteredSessions = appData.sessions.filter(
    (s) => filterStuId === "all" || s.studentId === filterStuId,
  );
  const todayIso = toISODate(new Date());
  const container = document.getElementById("scheduleContainer");

  const conflictIds = new Set();
  filteredSessions.forEach((s) => {
    const overlaps = findOverlappingSessions(
      s.date,
      s.startTime,
      s.endTime,
      s.id,
      s.groupId,
    );
    if (overlaps.length > 0) conflictIds.add(s.id);
  });

  const conflictBanner = document.getElementById(
    "scheduleConflictBanner",
  );
  if (conflictIds.size > 0) {
    conflictBanner.style.display = "block";
    conflictBanner.innerHTML = `<strong>Cảnh báo trùng giờ:</strong> Có ${conflictIds.size} buổi dạy đang bị trùng khung giờ với buổi khác (được viền đỏ trên lịch).`;
  } else {
    conflictBanner.style.display = "none";
  }

  if (scheduleView === "week") {
    const monday = getMondayOfWeek(scheduleAnchorDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    document.getElementById("schedPeriodLabel").textContent =
      `Tuần ${formatShortDateVN(toISODate(monday))} – ${formatDateVN(toISODate(sunday))}`;

    const dayNames = [
      "Thứ 2",
      "Thứ 3",
      "Thứ 4",
      "Thứ 5",
      "Thứ 6",
      "Thứ 7",
      "Chủ nhật",
    ];
    let html = '<div class="cal-scroll-x"><div class="week-grid">';

    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      const iso = toISODate(cur);
      const daySessions = filteredSessions
        .filter((s) => s.date === iso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      html += `
      <div class="day-col ${iso === todayIso ? "today" : ""}">
        <div class="day-col-head">
          <div style="font-weight:700; font-size:0.88rem;">${dayNames[i]}</div>
          <div style="font-size:0.8rem; opacity:0.85;">${formatShortDateVN(iso)}</div>
        </div>
        <div class="day-col-body">
          ${daySessions
            .map((s) => {
              const stu = appData.students.find(
                (x) => x.id === s.studentId,
              );
              return `
              <div class="session-chip ${s.status} ${conflictIds.has(s.id) ? "conflict" : ""}" onclick="openSessionModal('${s.id}')">
                <div style="font-weight:700;">${s.startTime} - ${s.endTime}</div>
                <div style="font-weight:600; color:var(--primary-dark);">${stu ? stu.name : "HS"}</div>
                <div style="color:var(--text-muted); font-size:0.76rem; margin-top:2px;">${s.topic || ""}</div>
              </div>
            `;
            })
            .join("")}
          <div class="day-col-footer">
            <button class="btn btn-secondary btn-sm btn-add-day" onclick="openSessionModal(null, '${iso}')">+ Thêm</button>
            ${
              daySessions.length > 0
                ? `<button class="btn btn-secondary btn-sm btn-copy-day" title="Copy lịch ngày ${formatShortDateVN(iso)}" onclick="openCopyDayModal('${iso}')">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy
                  </button>`
                : ""
            }
          </div>
        </div>
      </div>
    `;
    }
    html += "</div></div>";
    container.innerHTML = html;
  } else {
    const y = scheduleAnchorDate.getFullYear();
    const m = scheduleAnchorDate.getMonth();
    document.getElementById("schedPeriodLabel").textContent =
      `Tháng ${String(m + 1).padStart(2, "0")}/${y}`;

    const firstDay = new Date(y, m, 1);
    const startGrid = getMondayOfWeek(firstDay);
    const headers = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

    let html = '<div class="cal-scroll-x"><div class="month-grid">';
    headers.forEach((h) => {
      html += `<div style="text-align:center; font-weight:700; padding:6px; background:var(--bg-subtle); border-radius:6px;">${h}</div>`;
    });

    for (let i = 0; i < 42; i++) {
      const cur = new Date(startGrid);
      cur.setDate(startGrid.getDate() + i);
      const iso = toISODate(cur);
      const inMonth = cur.getMonth() === m;
      const daySessions = filteredSessions
        .filter((s) => s.date === iso)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      html += `
      <div class="month-cell ${inMonth ? "" : "other-month"} ${iso === todayIso ? "today" : ""}">
        <div class="month-cell-head">
          <strong style="font-size:0.82rem;">${cur.getDate()}</strong>
          <div class="month-cell-actions">
            ${
              daySessions.length > 0
                ? `<button class="month-icon-btn" title="Copy lịch ngày ${formatShortDateVN(iso)}" onclick="openCopyDayModal('${iso}')">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>`
                : ""
            }
            <button class="month-icon-btn" title="Thêm buổi dạy ngày ${formatShortDateVN(iso)}" onclick="openSessionModal(null, '${iso}')">+</button>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:4px;">
          ${daySessions
            .map((s) => {
              const stu = appData.students.find(
                (x) => x.id === s.studentId,
              );
              return `
              <div class="session-chip ${s.status} ${conflictIds.has(s.id) ? "conflict" : ""}" onclick="openSessionModal('${s.id}')">
                <strong>${s.startTime}</strong> ${stu ? stu.name : ""}
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;
    }
    html += "</div></div>";
    container.innerHTML = html;
  }
}

function openSessionModal(sessionId = null, defaultDateIso = null) {
  if (!appData.students.length) {
    alert("Vui lòng thêm ít nhất 1 học sinh trước khi tạo lịch dạy.");
    switchTab("students");
    return;
  }

  const isEdit = Boolean(sessionId);
  document.getElementById("sessionModalTitle").textContent = isEdit
    ? "Chỉnh sửa buổi dạy"
    : "Thêm buổi dạy mới";
  document.getElementById("sesId").value = sessionId || "";
  document.getElementById("sesRecurrenceBox").style.display = isEdit
    ? "none"
    : "block";
  document.getElementById("sesSingleStudentWrap").style.display = isEdit
    ? "block"
    : "none";
  document.getElementById("sesMultiStudentWrap").style.display = isEdit
    ? "none"
    : "block";
  document.getElementById("sesRepeatWeekly").checked = false;
  document.getElementById("sesRepeatFields").style.display = "none";

  const singleSel = document.getElementById("sesStudentSelect");
  singleSel.innerHTML = appData.students
    .map((s) => `<option value="${s.id}">${s.name} (${s.grade})</option>`)
    .join("");

  const multiBox = document.getElementById("sesStudentCheckboxes");
  multiBox.innerHTML = appData.students
    .map(
      (s, idx) => `
  <label style="display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border:1px solid var(--border); border-radius:8px; background:#f8fafc;">
    <input type="checkbox" class="ses-stu-cb" value="${s.id}" ${idx === 0 ? "checked" : ""} onchange="checkSessionOverlapPreview()" />
    <span>${s.name} (${s.grade})</span>
  </label>
`,
    )
    .join("");

  const delWrap = document.getElementById("sesDeleteActions");
  delWrap.innerHTML = "";

  if (isEdit) {
    const s = appData.sessions.find((x) => x.id === sessionId);
    if (!s) return;
    document.getElementById("sesSeriesId").value = s.seriesId || "";
    singleSel.value = s.studentId;
    document.getElementById("sesDate").value = s.date;
    document.getElementById("sesStart").value = s.startTime;
    document.getElementById("sesEnd").value = s.endTime;
    document.getElementById("sesStatus").value = s.status;
    document.getElementById("sesLocation").value =
      s.location || "student_home";
    document.getElementById("sesLocationDetail").value =
      s.locationDetail || "";
    document.getElementById("sesTopic").value = s.topic || "";

    delWrap.innerHTML = `<button type="button" class="btn btn-danger btn-sm" onclick="deleteSession('${s.id}', false)">Xóa buổi này</button>`;
    if (s.seriesId) {
      delWrap.innerHTML += `<button type="button" class="btn btn-danger btn-sm" onclick="deleteSession('${s.id}', true)">Xóa cả chuỗi lặp</button>`;
    }
  } else {
    const dateVal = defaultDateIso || toISODate(new Date());
    document.getElementById("sesSeriesId").value = "";
    document.getElementById("sesDate").value = dateVal;
    document.getElementById("sesStart").value = "17:00";
    document.getElementById("sesEnd").value = "19:00";
    document.getElementById("sesStatus").value = "scheduled";
    document.getElementById("sesLocation").value = "student_home";
    document.getElementById("sesLocationDetail").value = "";
    document.getElementById("sesTopic").value = "";

    const endRepeat = parseLocalDate(dateVal);
    endRepeat.setDate(endRepeat.getDate() + 30);
    document.getElementById("sesRepeatUntil").value =
      toISODate(endRepeat);
    const dow = String(parseLocalDate(dateVal).getDay());
    document
      .querySelectorAll(".wk-day")
      .forEach((cb) => (cb.checked = cb.value === dow));
  }

  updateSessionDurationDisplay();
  checkSessionOverlapPreview();
  openModal("sessionModal");
}

function toggleRecurrenceFields() {
  const checked = document.getElementById("sesRepeatWeekly").checked;
  document.getElementById("sesRepeatFields").style.display = checked
    ? "block"
    : "none";
}

function updateSessionDurationDisplay() {
  const mins =
    timeToMinutes(document.getElementById("sesEnd").value) -
    timeToMinutes(document.getElementById("sesStart").value);
  const hrs = Math.max(0, Math.round((mins / 60) * 100) / 100);
  document.getElementById("sesDurationBadge").textContent = `${hrs} giờ`;
}

function checkSessionOverlapPreview() {
  const ignoreId = document.getElementById("sesId").value || null;
  const dateStr = document.getElementById("sesDate").value;
  const startStr = document.getElementById("sesStart").value;
  const endStr = document.getElementById("sesEnd").value;
  const overlaps = findOverlappingSessions(
    dateStr,
    startStr,
    endStr,
    ignoreId,
    null,
  );

  const alertEl = document.getElementById("sesOverlapAlert");
  if (overlaps.length > 0) {
    const names = overlaps
      .map((o) => {
        const st = appData.students.find((x) => x.id === o.studentId);
        return `${st ? st.name : "HS"} (${o.startTime}-${o.endTime})`;
      })
      .join(", ");
    alertEl.style.display = "block";
    alertEl.innerHTML = `<strong>Cảnh báo trùng giờ:</strong> Khung giờ này đang trùng với: ${names}.`;
  } else {
    alertEl.style.display = "none";
  }
}

function submitSessionForm(e) {
  e.preventDefault();
  const id = document.getElementById("sesId").value;
  const dateStr = document.getElementById("sesDate").value;
  const startTime = document.getElementById("sesStart").value;
  const endTime = document.getElementById("sesEnd").value;
  const mins = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (mins <= 0) {
    alert("Giờ kết thúc phải lớn hơn giờ bắt đầu.");
    return;
  }
  const durationHours = Math.round((mins / 60) * 100) / 100;
  const status = document.getElementById("sesStatus").value;
  const location = document.getElementById("sesLocation").value;
  const locationDetail = document
    .getElementById("sesLocationDetail")
    .value.trim();
  const topic = document.getElementById("sesTopic").value.trim();

  if (id) {
    const ses = appData.sessions.find((x) => x.id === id);
    if (ses) {
      ses.studentId = document.getElementById("sesStudentSelect").value;
      ses.date = dateStr;
      ses.startTime = startTime;
      ses.endTime = endTime;
      ses.durationHours = durationHours;
      ses.status = status;
      ses.location = location;
      ses.locationDetail = locationDetail;
      ses.topic = topic;
    }
  } else {
    const selectedStudents = [
      ...document.querySelectorAll(".ses-stu-cb:checked"),
    ].map((cb) => cb.value);
    if (!selectedStudents.length) {
      alert("Vui lòng chọn ít nhất 1 học sinh.");
      return;
    }

    const repeatWeekly =
      document.getElementById("sesRepeatWeekly").checked;
    const datesToCreate = [];

    if (repeatWeekly) {
      const chosenDays = new Set(
        [...document.querySelectorAll(".wk-day:checked")].map((cb) =>
          Number(cb.value),
        ),
      );
      const untilStr = document.getElementById("sesRepeatUntil").value;
      if (!chosenDays.size || !untilStr) {
        alert(
          "Vui lòng chọn các thứ trong tuần và ngày kết thúc lặp lại.",
        );
        return;
      }
      const cur = parseLocalDate(dateStr);
      const end = parseLocalDate(untilStr);
      while (cur <= end) {
        if (chosenDays.has(cur.getDay())) {
          datesToCreate.push(toISODate(cur));
        }
        cur.setDate(cur.getDate() + 1);
      }
    } else {
      datesToCreate.push(dateStr);
    }

    const seriesId = repeatWeekly ? `ser_${Date.now()}` : null;
    datesToCreate.forEach((dIso, dIdx) => {
      const groupId =
        selectedStudents.length > 1 ? `grp_${Date.now()}_${dIdx}` : null;
      selectedStudents.forEach((stuId, sIdx) => {
        appData.sessions.push({
          id: `ses_${Date.now()}_${dIdx}_${sIdx}`,
          studentId: stuId,
          date: dIso,
          startTime,
          endTime,
          durationHours,
          location,
          locationDetail,
          topic,
          status,
          seriesId,
          groupId,
        });
      });
    });
  }

  markDataChanged();
  closeModal("sessionModal");
  refreshAllUI();
  showToast("Đã lưu lịch dạy!");
}

function deleteSession(sessionId, deleteWholeSeries) {
  const target = appData.sessions.find((s) => s.id === sessionId);
  if (!target) return;
  if (deleteWholeSeries && target.seriesId) {
    if (!confirm("Xóa toàn bộ các buổi trong chuỗi lặp lại này?")) return;
    appData.sessions = appData.sessions.filter(
      (s) => s.seriesId !== target.seriesId,
    );
  } else {
    if (!confirm("Xóa buổi dạy này?")) return;
    appData.sessions = appData.sessions.filter((s) => s.id !== sessionId);
  }
  markDataChanged();
  closeModal("sessionModal");
  refreshAllUI();
  showToast("Đã xóa buổi dạy.");
}
