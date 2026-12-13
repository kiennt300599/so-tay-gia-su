/* ==========================================================================
 7B. COPY SCHEDULE BY DAY
 ========================================================================== */
let copyTargetDates = [];
let copyTargetManuallyEdited = false;

function pickDefaultCopySourceDate() {
  const todayIso = toISODate(new Date());
  if (appData.sessions.some((s) => s.date === todayIso)) {
    return todayIso;
  }
  const monday = getMondayOfWeek(scheduleAnchorDate);
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const iso = toISODate(cur);
    if (appData.sessions.some((s) => s.date === iso)) {
      return iso;
    }
  }
  return todayIso;
}

function getWeekdayLabelVN(isoStr) {
  const labels = [
    "Chủ nhật",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];
  return labels[parseLocalDate(isoStr).getDay()];
}

function addDaysToIso(isoStr, days) {
  const d = parseLocalDate(isoStr);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

function getSessionStatusLabelVN(status) {
  const map = {
    scheduled: "Đã lên lịch",
    taught: "Đã dạy",
    makeup: "Dạy bù",
    absent_excused: "HS nghỉ",
    cancelled: "Hủy",
  };
  return map[status] || status;
}

function getLocationLabelVN(loc, detail) {
  const map = {
    student_home: "Tại nhà HS",
    online: "Online",
    other: "Khác",
  };
  const base = map[loc] || "";
  if (detail && base) return `${base} (${detail})`;
  return detail || base;
}

function openCopyDayModal(sourceDateIso = null) {
  const defaultSrc = sourceDateIso || pickDefaultCopySourceDate();
  document.getElementById("copySourceDate").value = defaultSrc;
  document.getElementById("copyStatusMode").value = "scheduled";
  document.getElementById("copyKeepTopic").checked = true;
  document.getElementById("copySkipDuplicates").checked = true;

  const nextWeekIso = addDaysToIso(defaultSrc, 7);
  document.getElementById("copyTargetDateInput").value = nextWeekIso;
  copyTargetDates = [nextWeekIso];
  copyTargetManuallyEdited = false;

  renderCopyDaySourceSessions();
  renderCopyTargetDateChips();
  updateCopyDayPreview();
  openModal("copyDayModal");
}

function onCopySourceDateChange() {
  const srcIso = document.getElementById("copySourceDate").value;
  if (srcIso) {
    if (!copyTargetManuallyEdited) {
      const nextWeek = addDaysToIso(srcIso, 7);
      copyTargetDates = [nextWeek];
      document.getElementById("copyTargetDateInput").value = nextWeek;
    } else {
      copyTargetDates = copyTargetDates.filter((d) => d !== srcIso);
    }
  }
  renderCopyDaySourceSessions();
  renderCopyTargetDateChips();
  updateCopyDayPreview();
}

function getSourceDaySessionsForCopy() {
  const srcIso = document.getElementById("copySourceDate").value;
  if (!srcIso) return [];
  const filterStuId = document.getElementById("schedStudentFilter").value;
  return appData.sessions
    .filter(
      (s) =>
        s.date === srcIso &&
        (filterStuId === "all" || s.studentId === filterStuId),
    )
    .sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime) ||
        a.endTime.localeCompare(b.endTime),
    );
}

function renderCopyDaySourceSessions() {
  const srcIso = document.getElementById("copySourceDate").value;
  const listEl = document.getElementById("copySourceSessionList");
  const labelEl = document.getElementById("copySourceCountLabel");
  const daySessions = getSourceDaySessionsForCopy();

  if (!srcIso) {
    labelEl.textContent = "Các buổi dạy trong ngày nguồn";
    listEl.innerHTML =
      '<div style="color:var(--text-muted); font-size:0.86rem; padding:6px;">Vui lòng chọn ngày nguồn.</div>';
    return;
  }

  const filterStuId = document.getElementById("schedStudentFilter").value;
  const filterStu =
    filterStuId !== "all"
      ? appData.students.find((x) => x.id === filterStuId)
      : null;
  const filterSuffix = filterStu ? ` • lọc: ${filterStu.name}` : "";
  labelEl.textContent = `Các buổi dạy ${getWeekdayLabelVN(srcIso)}, ${formatDateVN(srcIso)} (${daySessions.length} buổi${filterSuffix})`;

  if (!daySessions.length) {
    listEl.innerHTML = `<div style="color:var(--text-muted); font-size:0.86rem; padding:8px; text-align:center;">Ngày ${formatDateVN(srcIso)} chưa có buổi dạy nào. Hãy chọn ngày khác có lịch.</div>`;
    return;
  }

  const badgeClassMap = {
    scheduled: "badge-scheduled",
    taught: "badge-taught",
    makeup: "badge-makeup",
    absent_excused: "badge-absent",
    cancelled: "badge-cancelled",
  };

  listEl.innerHTML = daySessions
    .map((s) => {
      const stu = appData.students.find((x) => x.id === s.studentId);
      const checkedAttr = s.status !== "cancelled" ? "checked" : "";
      return `
      <label class="copy-session-item">
        <input type="checkbox" class="copy-ses-cb" value="${s.id}" ${checkedAttr} onchange="updateCopyDayPreview()" />
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="font-size:0.88rem; color:var(--primary-dark);">${s.startTime} - ${s.endTime} • ${stu ? stu.name : "Học sinh"}</strong>
            <span class="badge ${badgeClassMap[s.status] || "badge-scheduled"}" style="font-size:0.72rem;">${getSessionStatusLabelVN(s.status)}</span>
          </div>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">
            ${stu ? `${stu.grade} • ${stu.subject}` : ""}${s.topic ? ` — ${s.topic}` : ""}
          </div>
        </div>
      </label>
    `;
    })
    .join("");
}

function toggleAllCopySessions(checked) {
  document
    .querySelectorAll(".copy-ses-cb")
    .forEach((cb) => (cb.checked = checked));
  updateCopyDayPreview();
}

function addCopyTargetDate(isoStr) {
  const srcIso = document.getElementById("copySourceDate").value;
  if (!isoStr) return;
  if (isoStr === srcIso) {
    showToast("Ngày đích phải khác ngày nguồn.");
    return;
  }
  copyTargetManuallyEdited = true;
  if (!copyTargetDates.includes(isoStr)) {
    copyTargetDates.push(isoStr);
    copyTargetDates.sort();
    renderCopyTargetDateChips();
    updateCopyDayPreview();
  }
}

function addCopyTargetDateFromInput() {
  const val = document.getElementById("copyTargetDateInput").value;
  if (!val) {
    showToast("Vui lòng chọn ngày đích.");
    return;
  }
  addCopyTargetDate(val);
}

function addQuickCopyTargetOffset(days) {
  const srcIso =
    document.getElementById("copySourceDate").value ||
    toISODate(new Date());
  const target = addDaysToIso(srcIso, days);
  document.getElementById("copyTargetDateInput").value = target;
  addCopyTargetDate(target);
}

function addQuickCopyNext4Weeks() {
  const srcIso =
    document.getElementById("copySourceDate").value ||
    toISODate(new Date());
  copyTargetManuallyEdited = true;
  for (let w = 1; w <= 4; w++) {
    const target = addDaysToIso(srcIso, w * 7);
    if (!copyTargetDates.includes(target) && target !== srcIso) {
      copyTargetDates.push(target);
    }
  }
  copyTargetDates.sort();
  renderCopyTargetDateChips();
  updateCopyDayPreview();
}

function removeCopyTargetDate(isoStr) {
  copyTargetManuallyEdited = true;
  copyTargetDates = copyTargetDates.filter((d) => d !== isoStr);
  renderCopyTargetDateChips();
  updateCopyDayPreview();
}

function renderCopyTargetDateChips() {
  const wrap = document.getElementById("copyTargetDateChips");
  if (!copyTargetDates.length) {
    wrap.innerHTML =
      '<span style="font-size:0.82rem; color:var(--text-muted);">Chưa chọn ngày đích nào. Hãy chọn ngày hoặc bấm các nút gợi ý ở trên.</span>';
    return;
  }
  wrap.innerHTML = copyTargetDates
    .map(
      (d) => `
    <span class="target-date-chip">
      ${getWeekdayLabelVN(d)}, ${formatDateVN(d)}
      <button type="button" title="Bỏ ngày này" onclick="removeCopyTargetDate('${d}')">&times;</button>
    </span>
  `,
    )
    .join("");
}

function getSelectedCopySessions() {
  const ids = new Set(
    [...document.querySelectorAll(".copy-ses-cb:checked")].map(
      (cb) => cb.value,
    ),
  );
  return getSourceDaySessionsForCopy().filter((s) => ids.has(s.id));
}

function computeCopyPlan() {
  const selected = getSelectedCopySessions();
  const skipDup = document.getElementById("copySkipDuplicates").checked;
  const statusMode = document.getElementById("copyStatusMode").value;
  const toCreate = [];
  let skippedDupCount = 0;
  let overlapCount = 0;

  copyTargetDates.forEach((targetIso) => {
    selected.forEach((orig) => {
      const existsExact = appData.sessions.some(
        (other) =>
          other.date === targetIso &&
          other.studentId === orig.studentId &&
          other.startTime === orig.startTime &&
          other.endTime === orig.endTime &&
          other.status !== "cancelled",
      );
      if (skipDup && existsExact) {
        skippedDupCount++;
        return;
      }
      const nextStatus =
        statusMode === "keep" ? orig.status : "scheduled";
      const overlaps =
        nextStatus !== "cancelled"
          ? findOverlappingSessions(
              targetIso,
              orig.startTime,
              orig.endTime,
              null,
              null,
            )
          : [];
      if (overlaps.length > 0) overlapCount++;
      toCreate.push({ targetIso, orig, nextStatus });
    });
  });

  return { selected, toCreate, skippedDupCount, overlapCount };
}

function updateCopyDayPreview() {
  const box = document.getElementById("copyDayPreviewBox");
  const submitBtn = document.getElementById("btnSubmitCopyDay");
  const { selected, toCreate, skippedDupCount, overlapCount } =
    computeCopyPlan();

  box.classList.remove("has-warning");

  if (!selected.length) {
    box.innerHTML =
      "Chưa chọn buổi dạy nào từ ngày nguồn để thực hiện copy.";
    submitBtn.disabled = true;
    submitBtn.textContent = "Copy lịch";
    return;
  }
  if (!copyTargetDates.length) {
    box.innerHTML = `Đã chọn <strong>${selected.length} buổi dạy</strong>. Vui lòng thêm ít nhất 1 ngày đích để copy (hoặc bấm "Sao chép văn bản").`;
    submitBtn.disabled = true;
    submitBtn.textContent = "Copy lịch";
    return;
  }

  let summary = `Sẽ tạo <strong>${toCreate.length} buổi dạy mới</strong> sang <strong>${copyTargetDates.length} ngày đích</strong>.`;
  if (skippedDupCount > 0) {
    summary += ` <span style="color:var(--text-muted);">(Bỏ qua ${skippedDupCount} buổi đã tồn tại)</span>`;
  }
  if (overlapCount > 0) {
    box.classList.add("has-warning");
    summary += `<div style="margin-top:4px;"><strong>Lưu ý trùng giờ:</strong> Có ${overlapCount} buổi trùng khung giờ với lịch hiện có ở ngày đích (vẫn có thể copy và điều chỉnh sau).</div>`;
  }
  box.innerHTML = summary;
  submitBtn.disabled = toCreate.length === 0;
  submitBtn.textContent =
    toCreate.length > 0 ? `Copy lịch (${toCreate.length} buổi)` : "Không có buổi mới";
}

function submitCopyDaySchedule() {
  const { toCreate, skippedDupCount } = computeCopyPlan();
  if (!toCreate.length) {
    showToast("Không có buổi dạy mới nào cần copy.");
    return;
  }

  const keepTopic = document.getElementById("copyKeepTopic").checked;
  const nowTs = Date.now();
  const groupMap = new Map();

  toCreate.forEach((item, idx) => {
    const { targetIso, orig, nextStatus } = item;
    let newGroupId = null;
    if (orig.groupId) {
      const gKey = `${targetIso}__${orig.groupId}`;
      if (!groupMap.has(gKey)) {
        groupMap.set(gKey, `grp_copy_${nowTs}_${groupMap.size}`);
      }
      newGroupId = groupMap.get(gKey);
    }

    appData.sessions.push({
      id: `ses_${nowTs}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      studentId: orig.studentId,
      date: targetIso,
      startTime: orig.startTime,
      endTime: orig.endTime,
      durationHours: orig.durationHours,
      location: orig.location || "student_home",
      locationDetail: orig.locationDetail || "",
      topic: keepTopic ? orig.topic || "" : "",
      status: nextStatus,
      seriesId: null,
      groupId: newGroupId,
    });
  });

  markDataChanged();
  closeModal("copyDayModal");
  refreshAllUI();
  const extra =
    skippedDupCount > 0 ? ` (bỏ qua ${skippedDupCount} buổi trùng)` : "";
  showToast(
    `Đã copy ${toCreate.length} buổi dạy sang ${copyTargetDates.length} ngày${extra}!`,
  );
}

async function copyDayScheduleAsText() {
  const srcIso = document.getElementById("copySourceDate").value;
  const selected = getSelectedCopySessions();
  if (!srcIso || !selected.length) {
    showToast("Không có buổi dạy nào được chọn để sao chép.");
    return;
  }
  const totalHours =
    Math.round(
      selected.reduce(
        (sum, s) => sum + (Number(s.durationHours) || 0),
        0,
      ) * 100,
    ) / 100;

  const lines = [
    `Lịch dạy ${getWeekdayLabelVN(srcIso)}, ${formatDateVN(srcIso)} (${selected.length} buổi • ${totalHours} giờ):`,
  ];

  selected.forEach((s, idx) => {
    const stu = appData.students.find((x) => x.id === s.studentId);
    const stuLabel = stu
      ? `${stu.name} (${stu.grade} - ${stu.subject})`
      : "Học sinh";
    const loc = getLocationLabelVN(s.location, s.locationDetail);
    let line = `${idx + 1}. ${s.startTime} - ${s.endTime}: ${stuLabel}`;
    if (loc) line += ` [${loc}]`;
    lines.push(line);
    if (s.topic) {
      lines.push(`   Nội dung: ${s.topic}`);
    }
  });

  const text = lines.join("\n");
  try {
    await navigator.clipboard.writeText(text);
    showToast("Đã sao chép lịch dạy trong ngày vào bộ nhớ tạm!");
  } catch {
    prompt("Sao chép lịch dạy dưới đây:", text);
  }
}
