/* ==========================================================================
 9. TUITION, PAYMENTS, ADJUSTMENTS & LEDGER PRINT
 ========================================================================== */
function renderTuition() {
  const monthStr =
    document.getElementById("tuitionMonthInput").value ||
    getCurrentMonthStr();
  const [y, m] = monthStr.split("-");
  document.getElementById("ledgerMonthTitle").textContent = `${m}/${y}`;

  let sumExpected = 0,
    sumPaid = 0,
    sumSessions = 0,
    sumHours = 0;
  const rows = [];

  appData.students.forEach((stu) => {
    const calc = calculateStudentMonthSummary(stu, monthStr);
    if (
      stu.status === "paused" &&
      calc.sessionCount === 0 &&
      calc.totalDue === 0
    )
      return;

    sumExpected += calc.totalDue;
    sumPaid += calc.paidAmount;
    sumSessions += calc.sessionCount;
    sumHours += calc.totalHours;

    const unitShort =
      stu.billingType === "hour"
        ? "/giờ"
        : stu.billingType === "monthly"
          ? "/tháng"
          : "/buổi";
    const statusLabel =
      calc.status === "paid"
        ? "Đã thanh toán"
        : calc.status === "partial"
          ? "Thanh toán 1 phần"
          : "Chưa thanh toán";
    const badgeCls =
      calc.status === "paid"
        ? "badge-paid"
        : calc.status === "partial"
          ? "badge-partial"
          : "badge-unpaid";

    rows.push(`
    <tr>
      <td data-label="Học sinh" class="no-wrap"><div><strong>${stu.name}</strong><span class="cell-sub">${stu.grade} • ${stu.subject}</span></div></td>
      <td data-label="Đơn giá" class="no-wrap"><div>${formatMoney(stu.rate)}<span class="cell-sub">${unitShort}</span></div></td>
      <td data-label="Buổi / Giờ" class="text-center no-wrap"><div><strong>${calc.sessionCount}</strong> buổi<span class="cell-sub">${calc.totalHours} giờ</span></div></td>
      <td data-label="Tiền học" class="text-right no-wrap">${formatMoney(calc.baseFee)}</td>
      <td data-label="Tổng phải đóng" class="text-right no-wrap"><div><strong>${formatMoney(calc.totalDue)}</strong>${
        calc.adjustmentNet !== 0
          ? `<span class="cell-sub" style="color:${calc.adjustmentNet > 0 ? "var(--success)" : "var(--danger)"};">${calc.adjustmentNet > 0 ? "+" : ""}${formatMoney(calc.adjustmentNet)} ĐC</span>`
          : ""
      }</div></td>
      <td data-label="Đã nhận" class="text-right no-wrap" style="color:var(--success);">${formatMoney(calc.paidAmount)}</td>
      <td data-label="Còn nợ" class="text-right">
        <div>
          <div class="no-wrap" style="color:${calc.remaining > 0 ? "var(--danger)" : "var(--text-muted)"}; font-weight:700;">${formatMoney(calc.remaining)}</div>
          <span class="badge ${badgeCls} ledger-status">${statusLabel}</span>
        </div>
      </td>
      <td data-label="Thao tác" class="text-right no-print td-actions" style="white-space:nowrap;">
        <button class="btn btn-success btn-sm" onclick="openPaidModal('${stu.id}', '${monthStr}')">Đã đóng</button>
        <button class="btn btn-secondary btn-sm" onclick="openAdjustModal('${stu.id}', '${monthStr}')">Điều chỉnh</button>
        <button class="btn btn-secondary btn-sm" onclick="jumpToStudentReport('${stu.id}', '${monthStr}')">Báo cáo</button>
      </td>
    </tr>
  `);
  });

  document.getElementById("tuitionKpiGrid").innerHTML = `
  <div class="kpi-card">
    <div class="kpi-label">Tổng học phí tháng ${m}/${y}</div>
    <div class="kpi-value">${formatMoney(sumExpected)}</div>
    <div class="kpi-sub">${sumSessions} buổi • ${Math.round(sumHours * 10) / 10} giờ dạy</div>
  </div>
  <div class="kpi-card">
    <div class="kpi-label">Đã nhận</div>
    <div class="kpi-value" style="color:var(--success);">${formatMoney(sumPaid)}</div>
  </div>
  <div class="kpi-card">
    <div class="kpi-label">Còn phải thu</div>
    <div class="kpi-value" style="color:var(--danger);">${formatMoney(Math.max(0, sumExpected - sumPaid))}</div>
  </div>
`;

  document.getElementById("tuitionTableBody").innerHTML = rows.length
    ? rows.join("")
    : '<tr><td colspan="8" class="text-center" style="padding:24px; color:var(--text-muted);">Chưa có dữ liệu học phí trong tháng này.</td></tr>';
}

let adjustTarget = { studentId: "", month: "" };

function openAdjustModal(studentId, monthStr) {
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;
  adjustTarget = { studentId, month: monthStr };
  const [y, m] = monthStr.split("-");
  document.getElementById("adjustModalTitle").textContent =
    `Điều chỉnh học phí T${Number(m)}/${y} — ${stu.name}`;
  document.getElementById("adjFromMonth").value = monthStr;
  document.getElementById("adjScope").value = "recurring";
  renderAdjustModal();
  openModal("adjustModal");
}

function formatMonthVN(monthStr) {
  if (!monthStr) return "";
  const [y, m] = String(monthStr).split("-");
  return `T${Number(m)}/${y}`;
}

function renderAdjustModal() {
  const { studentId, month } = adjustTarget;
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;
  const calc = calculateStudentMonthSummary(stu, month);

  document.getElementById("adjustSummaryBox").innerHTML = `
  <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
    <span>Tiền học gốc: <strong>${formatMoney(calc.baseFee)}</strong></span>
    <span>Điều chỉnh tháng ${formatMonthVN(month)}: <strong style="color:${calc.adjustmentNet >= 0 ? "var(--success)" : "var(--danger)"};">${calc.adjustmentNet > 0 ? "+" : ""}${formatMoney(calc.adjustmentNet)}</strong></span>
    <span>Tổng phải đóng: <strong style="color:var(--primary-dark);">${formatMoney(calc.totalDue)}</strong></span>
  </div>
`;

  const list = appData.adjustments
    .filter((a) => a.studentId === studentId)
    .sort((a, b) =>
      String(a.fromMonth || a.month).localeCompare(
        String(b.fromMonth || b.month),
      ),
    );
  const box = document.getElementById("adjustListBox");
  if (!list.length) {
    box.innerHTML =
      '<div style="font-size:0.85rem; color:var(--text-muted);">Chưa có khoản điều chỉnh nào.</div>';
    return;
  }
  box.innerHTML = list
    .map((a) => {
      const sign = a.type === "bonus" ? "+" : "-";
      const scope = a.recurring
        ? `từ ${formatMonthVN(a.fromMonth)} trở đi`
        : `chỉ ${formatMonthVN(a.month)}`;
      return `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; background:#f8fafc; border:1px solid var(--border); border-radius:8px; margin-bottom:6px; font-size:0.88rem;">
      <span>
        <strong style="color:${a.type === "bonus" ? "var(--success)" : "var(--danger)"};">${sign}${formatMoney(a.amount)}</strong>
        <span style="color:var(--text-muted);">— ${a.note || "Điều chỉnh"} (${scope})</span>
      </span>
      <button type="button" class="btn btn-danger btn-sm" style="padding:2px 8px;" onclick="removeAdjustmentRecord('${a.id}')">Xóa</button>
    </div>
  `;
    })
    .join("");
}

function saveAdjustment() {
  const { studentId, month } = adjustTarget;
  const amount = Number(document.getElementById("adjAmount").value) || 0;
  if (amount <= 0) {
    alert("Vui lòng nhập số tiền điều chỉnh lớn hơn 0.");
    return;
  }
  const fromMonth =
    document.getElementById("adjFromMonth").value || month;
  const recurring =
    document.getElementById("adjScope").value === "recurring";

  appData.adjustments.push({
    id: `adj_${Date.now()}`,
    studentId,
    type: document.getElementById("adjType").value,
    amount,
    note: document.getElementById("adjNote").value.trim(),
    month: recurring ? "" : fromMonth,
    recurring,
    fromMonth: recurring ? fromMonth : "",
  });

  document.getElementById("adjAmount").value = "";
  document.getElementById("adjNote").value = "";
  markDataChanged();
  renderAdjustModal();
  refreshAllUI();
  showToast(
    recurring
      ? "Đã thêm điều chỉnh áp dụng từ tháng này trở đi!"
      : "Đã thêm điều chỉnh cho tháng này!",
  );
}

function removeAdjustmentRecord(adjId) {
  if (!confirm("Xóa khoản điều chỉnh này?")) return;
  appData.adjustments = appData.adjustments.filter((a) => a.id !== adjId);
  markDataChanged();
  renderAdjustModal();
  refreshAllUI();
  showToast("Đã xóa khoản điều chỉnh.");
}

let paidModalTarget = { studentId: "", month: "", mode: "full" };

function openPaidModal(studentId, monthStr) {
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;
  const [y, m] = monthStr.split("-");
  paidModalTarget = { studentId, month: monthStr, mode: "full" };
  document.getElementById("paidModalTitle").textContent =
    `Đã đóng học phí T${Number(m)}/${y} — ${stu.name}`;
  refreshPaidModalContents();
  openModal("paidModal");
}

function refreshPaidModalContents() {
  const { studentId, month, mode } = paidModalTarget;
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;
  const calc = calculateStudentMonthSummary(stu, month);
  const remaining = Math.max(0, calc.totalDue - calc.paidAmount);

  document.getElementById("paidSummaryBox").innerHTML = `
  <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
    <span>Tổng phải đóng: <strong>${formatMoney(calc.totalDue)}</strong></span>
    <span>Đã đóng trước đó: <strong style="color:var(--success);">${formatMoney(calc.paidAmount)}</strong></span>
    <span>Còn lại: <strong style="color:${remaining > 0 ? "var(--danger)" : "var(--text-muted)"};">${formatMoney(remaining)}</strong></span>
  </div>
  <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
    ${calc.sessionCount} buổi • ${calc.totalHours} giờ tính phí
  </div>
`;

  const fullBtn = document.getElementById("btnPaidFull");
  const partialBtn = document.getElementById("btnPaidPartial");
  fullBtn.className = `btn ${mode === "full" ? "btn-primary" : "btn-secondary"}`;
  partialBtn.className = `btn ${mode === "partial" ? "btn-primary" : "btn-secondary"}`;

  const amountInput = document.getElementById("paidAmountInput");
  amountInput.disabled = mode === "full";
  amountInput.value =
    mode === "full" ? calc.totalDue : calc.paidAmount || 0;
  document.getElementById("paidDateInput").value =
    (calc.payment && calc.payment.paidDate) || toISODate(new Date());
  document.getElementById("paidNoteInput").value =
    (calc.payment && calc.payment.note) || "";
}

function setPaidMode(mode) {
  paidModalTarget.mode = mode;
  refreshPaidModalContents();
  if (mode === "partial") {
    const input = document.getElementById("paidAmountInput");
    input.focus();
    input.select();
  }
}

function openAdjustmentFromPaid() {
  const { studentId, month } = paidModalTarget;
  closeModal("paidModal");
  openAdjustModal(studentId, month);
}

function savePaidModal() {
  const { studentId, month, mode } = paidModalTarget;
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return;
  const calc = calculateStudentMonthSummary(stu, month);

  let amount =
    Number(document.getElementById("paidAmountInput").value) || 0;
  if (mode === "full") {
    amount = calc.totalDue;
  } else if (amount <= 0) {
    alert("Vui lòng nhập số tiền đã đóng lớn hơn 0.");
    return;
  }

  const status =
    amount >= calc.totalDue && calc.totalDue > 0 ? "paid" : "partial";
  const paidDate = document.getElementById("paidDateInput").value;
  const note = document.getElementById("paidNoteInput").value.trim();

  let rec = appData.payments.find(
    (p) => p.studentId === studentId && p.month === month,
  );
  if (!rec) {
    rec = { id: `pay_${Date.now()}`, studentId, month };
    appData.payments.push(rec);
  }
  rec.status = status;
  rec.paidAmount = amount;
  rec.paidDate = paidDate;
  rec.note = note;

  markDataChanged();
  closeModal("paidModal");
  refreshAllUI();
  showToast(
    status === "paid"
      ? "Đã ghi nhận thanh toán đủ học phí!"
      : "Đã ghi nhận thanh toán một phần!",
  );
}

function buildZaloMessage(studentId, monthStr) {
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) return "";
  const calc = calculateStudentMonthSummary(stu, monthStr);
  const [, m] = monthStr.split("-");
  const set = appData.settings;
  const daysText = calc.billableSessions
    .map((s) => formatShortDateVN(s.date))
    .join(", ");

  let msg = `Chào anh/chị, em gửi thông báo học phí tháng ${Number(m)} của em ${stu.name}: ${calc.sessionCount} buổi (${calc.totalHours} giờ)`;
  if (daysText) msg += ` vào các ngày ${daysText}`;
  msg += `, tổng học phí là ${formatMoney(calc.totalDue)}.`;
  if (calc.paidAmount > 0 && calc.remaining > 0) {
    msg += ` Đã đóng ${formatMoney(calc.paidAmount)}, còn lại ${formatMoney(calc.remaining)}.`;
  }
  if (set.bankAccount) {
    msg += ` STK nhận học phí: ${set.bankAccount} (${set.bankName} - ${set.bankOwner}).`;
  }
  msg += ` Em cảm ơn anh/chị ạ!`;
  return msg;
}

async function copyZaloTuitionMessage(studentId, monthStr) {
  const text = buildZaloMessage(studentId, monthStr);
  try {
    await navigator.clipboard.writeText(text);
    showToast("Đã sao chép tin nhắn Zalo vào bộ nhớ tạm!");
  } catch {
    prompt("Sao chép tin nhắn dưới đây:", text);
  }
}

function printMonthlyLedger() {
  document.body.classList.remove("printing-report");
  document.body.classList.add("printing-ledger");
  window.print();
  setTimeout(
    () => document.body.classList.remove("printing-ledger"),
    500,
  );
}

function jumpToStudentReport(studentId, monthStr) {
  document.getElementById("reportStudentSelect").value = studentId;
  document.getElementById("reportMonthInput").value = monthStr;
  switchTab("report");
}
