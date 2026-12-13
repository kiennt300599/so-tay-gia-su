/* ==========================================================================
 10. REPORT CARD EDITOR, CORS-SAFE VIETQR, PNG EXPORT & BATCH ZIP
 ========================================================================== */
function deriveFixedWeeklyScheduleText(studentId) {
  const dayLabels = [
    "Chủ nhật",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];
  const recurring = appData.sessions.filter(
    (s) => s.studentId === studentId && s.seriesId,
  );
  const source = recurring.length
    ? recurring
    : appData.sessions.filter((s) => s.studentId === studentId);
  if (!source.length) return "";

  const uniqueSlots = new Map();
  source.forEach((s) => {
    const dow = parseLocalDate(s.date).getDay();
    const key = `${dow}_${s.startTime}_${s.endTime}`;
    if (!uniqueSlots.has(key)) {
      uniqueSlots.set(
        key,
        `${dayLabels[dow]}: ${s.startTime} - ${s.endTime}`,
      );
    }
  });
  return [...uniqueSlots.values()].join("\n");
}

function getOrCreateReportRecord(studentId, monthStr) {
  let rep = appData.reports.find(
    (r) => r.studentId === studentId && r.month === monthStr,
  );
  if (!rep) {
    rep = {
      id: `rep_${Date.now()}_${studentId}`,
      studentId,
      month: monthStr,
      comment:
        "+ Con tham gia học tập đầy đủ, nghiêm túc.\n+ Hoàn thành tốt các bài tập được giao.",
      roadmap: [
        {
          id: "rm_init_1",
          monthLabel: "Tháng tới",
          content:
            "Củng cố kiến thức trọng tâm và luyện tập các dạng bài nâng cao.",
        },
      ],
      roadmapFooter: "",
      fixedSchedule: deriveFixedWeeklyScheduleText(studentId),
      footerNote:
        appData.settings.defaultNote ||
        "Phụ huynh vui lòng kiểm tra thông tin học phí. Cháu cảm ơn ạ.",
      updatedAt: toISODate(new Date()),
    };
    appData.reports.push(rep);
  }
  return rep;
}

function onReportTargetChange() {
  renderReportEditorAndCard();
}

function renderReportEditorAndCard() {
  const studentId = document.getElementById("reportStudentSelect").value;
  const monthStr =
    document.getElementById("reportMonthInput").value ||
    getCurrentMonthStr();

  if (!studentId) {
    const set = appData.settings;
    document.documentElement.style.setProperty(
      "--report-accent",
      set.primaryColor || "#1e3a8a",
    );
    const [y, m] = monthStr.split("-");
    document.getElementById("rcTeacherName").textContent =
      `GV. ${set.teacherName || "Giáo viên"}`;
    document.getElementById("rcTeacherPhone").textContent =
      `SĐT. ${set.teacherPhone || ""}`;
    document.getElementById("rcMainTitle").textContent =
      `HỌC PHÍ THÁNG ${Number(m)}/${y}`;
    document.getElementById("rcBankAccount").textContent =
      set.bankAccount || "Chưa nhập STK";
    document.getElementById("rcBankName").textContent =
      `Ngân hàng ${BANK_NAMES[set.bankId] || set.bankId || ""}`;
    document.getElementById("rcBankOwner").textContent = (
      set.bankOwner || ""
    ).toUpperCase();
    document.getElementById("rcBottomNoteRender").textContent =
      set.defaultNote || "";
    currentQrPromise = renderQrCodeSafe({
      bankId: set.bankId,
      bankAccount: set.bankAccount,
      bankOwner: set.bankOwner,
      amountToPay: 0,
      qrIncludeAmount: false,
      transferNote: `Hoc phi T${Number(m)}`,
      customQrDataUrl: set.customQrDataUrl,
    });
    return;
  }

  const rep = getOrCreateReportRecord(studentId, monthStr);

  document.getElementById("repCommentInput").value = rep.comment || "";
  document.getElementById("repRoadmapFooterInput").value =
    rep.roadmapFooter || "";
  document.getElementById("repFixedScheduleInput").value =
    rep.fixedSchedule || "";
  document.getElementById("repFooterNoteInput").value =
    rep.footerNote || appData.settings.defaultNote;

  renderRoadmapEditorRows(rep);
  renderReportPreviewCard(studentId, monthStr, rep);
}

function renderRoadmapEditorRows(rep) {
  const listEl = document.getElementById("roadmapEditorList");
  const items = rep.roadmap || [];
  listEl.innerHTML = items
    .map(
      (item, idx) => `
  <div class="roadmap-editor-row">
    <input type="text" value="${item.monthLabel.replace(/"/g, "&quot;")}" placeholder="Tháng..." oninput="updateRoadmapRow(${idx}, 'monthLabel', this.value)" />
    <input type="text" value="${item.content.replace(/"/g, "&quot;")}" placeholder="Nội dung lộ trình..." oninput="updateRoadmapRow(${idx}, 'content', this.value)" />
    <button type="button" class="btn btn-danger btn-sm" style="padding:6px 10px;" onclick="removeRoadmapRow(${idx})">&times;</button>
  </div>
`,
    )
    .join("");
}

function addRoadmapRow() {
  const studentId = document.getElementById("reportStudentSelect").value;
  if (!studentId) return;
  const monthStr = document.getElementById("reportMonthInput").value;
  const rep = getOrCreateReportRecord(studentId, monthStr);
  rep.roadmap = rep.roadmap || [];
  rep.roadmap.push({
    id: `rm_${Date.now()}`,
    monthLabel: "Tháng tiếp",
    content: "",
  });
  markDataChanged();
  renderRoadmapEditorRows(rep);
  renderReportPreviewCard(studentId, monthStr, rep);
}

function updateRoadmapRow(idx, field, val) {
  const studentId = document.getElementById("reportStudentSelect").value;
  if (!studentId) return;
  const monthStr = document.getElementById("reportMonthInput").value;
  const rep = getOrCreateReportRecord(studentId, monthStr);
  if (rep.roadmap && rep.roadmap[idx]) {
    rep.roadmap[idx][field] = val;
    markDataChanged();
    renderReportPreviewCard(studentId, monthStr, rep);
  }
}

function removeRoadmapRow(idx) {
  const studentId = document.getElementById("reportStudentSelect").value;
  if (!studentId) return;
  const monthStr = document.getElementById("reportMonthInput").value;
  const rep = getOrCreateReportRecord(studentId, monthStr);
  rep.roadmap.splice(idx, 1);
  markDataChanged();
  renderRoadmapEditorRows(rep);
  renderReportPreviewCard(studentId, monthStr, rep);
}

function saveAndRenderReport() {
  const studentId = document.getElementById("reportStudentSelect").value;
  const monthStr = document.getElementById("reportMonthInput").value;
  if (!studentId) return;

  const rep = getOrCreateReportRecord(studentId, monthStr);
  rep.comment = document.getElementById("repCommentInput").value;
  rep.roadmapFooter = document.getElementById(
    "repRoadmapFooterInput",
  ).value;
  rep.fixedSchedule = document.getElementById(
    "repFixedScheduleInput",
  ).value;
  rep.footerNote = document.getElementById("repFooterNoteInput").value;
  rep.updatedAt = toISODate(new Date());

  markDataChanged();
  renderReportPreviewCard(studentId, monthStr, rep);
}

function copyPrevMonthComment() {
  const studentId = document.getElementById("reportStudentSelect").value;
  const monthStr = document.getElementById("reportMonthInput").value;
  const prevM = getPrevMonthStr(monthStr);
  const prevRep = appData.reports.find(
    (r) => r.studentId === studentId && r.month === prevM,
  );
  if (!prevRep || !prevRep.comment) {
    showToast("Không tìm thấy nhận xét của tháng trước.");
    return;
  }
  document.getElementById("repCommentInput").value = prevRep.comment;
  saveAndRenderReport();
  showToast("Đã sao chép nhận xét từ tháng trước!");
}

function copyPrevMonthRoadmap() {
  const studentId = document.getElementById("reportStudentSelect").value;
  const monthStr = document.getElementById("reportMonthInput").value;
  const prevM = getPrevMonthStr(monthStr);
  const prevRep = appData.reports.find(
    (r) => r.studentId === studentId && r.month === prevM,
  );
  if (!prevRep || !prevRep.roadmap || !prevRep.roadmap.length) {
    showToast("Không tìm thấy lộ trình của tháng trước.");
    return;
  }
  const rep = getOrCreateReportRecord(studentId, monthStr);
  rep.roadmap = JSON.parse(JSON.stringify(prevRep.roadmap));
  rep.roadmapFooter = prevRep.roadmapFooter || "";
  markDataChanged();
  renderReportEditorAndCard();
  showToast("Đã sao chép lộ trình từ tháng trước!");
}

function renderReportPreviewCard(studentId, monthStr, rep) {
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;

  const set = appData.settings;
  document.documentElement.style.setProperty(
    "--report-accent",
    set.primaryColor || "#1e3a8a",
  );

  const [y, m] = monthStr.split("-");
  const calc = calculateStudentMonthSummary(stu, monthStr);

  document.getElementById("rcTeacherName").textContent =
    `GV. ${set.teacherName || "Giáo viên"}`;
  document.getElementById("rcTeacherPhone").textContent =
    `SĐT. ${set.teacherPhone || ""}`;
  document.getElementById("rcMainTitle").textContent =
    `HỌC PHÍ THÁNG ${Number(m)}/${y}`;

  document.getElementById("rcStudentName").textContent = stu.name;
  document.getElementById("rcStudentGrade").textContent = stu.grade;
  document.getElementById("rcSessionCount").textContent =
    `${calc.sessionCount} buổi`;
  document.getElementById("rcHourCount").textContent =
    `${calc.totalHours} giờ`;

  const daysStr = calc.billableSessions
    .map((s) => formatShortDateVN(s.date))
    .join(" - ");
  document.getElementById("rcDaysList").textContent =
    daysStr || "Chưa có buổi học tính phí trong tháng";

  const commentLines = (rep.comment || "").split("\n");
  const formattedCommentHtml = commentLines
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.endsWith(":") && !trimmed.startsWith("+")) {
        return `<div class="rc-comment-heading">${trimmed}</div>`;
      }
      return `<div>${line || "&nbsp;"}</div>`;
    })
    .join("");
  document.getElementById("rcCommentRender").innerHTML =
    formattedCommentHtml;

  const roadmapEl = document.getElementById("rcRoadmapRender");
  const items = (rep.roadmap || []).filter(
    (r) => r.monthLabel || r.content,
  );
  roadmapEl.innerHTML = items.length
    ? items
        .map(
          (r) =>
            `<div class="rc-roadmap-item"><strong>${r.monthLabel}:</strong> ${r.content}</div>`,
        )
        .join("")
    : '<div style="color:#64748b;">Đang cập nhật lộ trình học tập.</div>';

  const rmFootEl = document.getElementById("rcRoadmapFooterRender");
  if (rep.roadmapFooter && rep.roadmapFooter.trim()) {
    rmFootEl.style.display = "block";
    rmFootEl.textContent = rep.roadmapFooter.trim();
  } else {
    rmFootEl.style.display = "none";
  }

  const amountToPay =
    calc.paidAmount > 0 && calc.remaining > 0
      ? calc.remaining
      : calc.totalDue;
  if (calc.paidAmount > 0 && calc.remaining > 0) {
    document.getElementById("rcFeeBoxTitle").textContent =
      "CÒN PHẢI ĐÓNG";
    document.getElementById("rcTotalFeeAmount").textContent = formatMoney(
      calc.remaining,
    );
    document.getElementById("rcFeeBreakdown").textContent =
      `Tổng tháng: ${formatMoney(calc.totalDue)} • Đã đóng: ${formatMoney(calc.paidAmount)}`;
  } else if (calc.status === "paid" && calc.totalDue > 0) {
    document.getElementById("rcFeeBoxTitle").textContent =
      "TỔNG HỌC PHÍ (ĐÃ THANH TOÁN)";
    document.getElementById("rcTotalFeeAmount").textContent = formatMoney(
      calc.totalDue,
    );
    document.getElementById("rcFeeBreakdown").textContent =
      `${calc.sessionCount} buổi • ${calc.totalHours} giờ`;
  } else {
    document.getElementById("rcFeeBoxTitle").textContent = "TỔNG HỌC PHÍ";
    document.getElementById("rcTotalFeeAmount").textContent = formatMoney(
      calc.totalDue,
    );
    let sub = `${calc.sessionCount} buổi • ${calc.totalHours} giờ`;
    if (calc.adjustmentNet !== 0) {
      sub += ` (${calc.adjustmentNet > 0 ? "+" : ""}${formatMoney(calc.adjustmentNet)} điều chỉnh)`;
    }
    document.getElementById("rcFeeBreakdown").textContent = sub;
  }

  document.getElementById("rcBankAccount").textContent =
    set.bankAccount || "Chưa nhập STK";
  document.getElementById("rcBankName").textContent =
    `Ngân hàng ${BANK_NAMES[set.bankId] || set.bankId || ""}`;
  document.getElementById("rcBankOwner").textContent = (
    set.bankOwner || ""
  ).toUpperCase();

  currentQrPromise = renderQrCodeSafe({
    bankId: set.bankId,
    bankAccount: set.bankAccount,
    bankOwner: set.bankOwner,
    amountToPay,
    qrIncludeAmount: set.qrIncludeAmount !== false,
    transferNote: `Hoc phi T${Number(m)} ${stu.name}`,
    customQrDataUrl: set.customQrDataUrl,
  });

  document.getElementById("rcFixedScheduleRender").textContent =
    rep.fixedSchedule || "Lịch học linh hoạt theo tuần";
  document.getElementById("rcBottomNoteRender").textContent =
    rep.footerNote || set.defaultNote;
  requestAnimationFrame(updateReportPreviewScale);
}

function updateReportPreviewScale() {
  const viewport = document.getElementById("reportPreviewViewport");
  const scaler = document.getElementById("reportPreviewScaler");
  const capture = document.getElementById("reportCaptureArea");
  if (!viewport || !scaler || !capture) return;
  if (viewport.classList.contains("is-exporting-report")) return;
  const availW = viewport.clientWidth;
  if (!availW) return;

  const baseW = 830;
  const scale = Math.min(1, availW / baseW);
  capture.style.transformOrigin = "top left";
  capture.style.transform = scale < 1 ? `scale(${scale})` : "none";
  const naturalH = capture.offsetHeight;
  scaler.style.width = `${Math.round(baseW * scale)}px`;
  scaler.style.height = naturalH
    ? `${Math.ceil(naturalH * scale)}px`
    : "auto";
}
