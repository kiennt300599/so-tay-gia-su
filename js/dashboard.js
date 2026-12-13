/* ==========================================================================
 6. DASHBOARD & 6-MONTH CANVAS BAR CHART
 ========================================================================== */
function renderDashboard() {
  const curM = getCurrentMonthStr();
  const [y, m] = curM.split("-");
  document.getElementById("dashCurrentMonthLabel").textContent =
    `${m}/${y}`;

  let totalExpected = 0;
  let totalPaid = 0;
  let totalSessions = 0;
  const debtors = [];

  appData.students.forEach((stu) => {
    const sum = calculateStudentMonthSummary(stu, curM);
    totalExpected += sum.totalDue;
    totalPaid += sum.paidAmount;
    totalSessions += sum.sessionCount;
    if (sum.remaining > 0) {
      debtors.push({ student: stu, summary: sum });
    }
  });

  document.getElementById("dashKpiGrid").innerHTML = `
  <div class="kpi-card">
    <div class="kpi-label">Thu nhập dự kiến tháng ${m}/${y}</div>
    <div class="kpi-value">${formatMoney(totalExpected)}</div>
    <div class="kpi-sub">${totalSessions} buổi đã dạy & dạy bù</div>
  </div>
  <div class="kpi-card">
    <div class="kpi-label">Đã thực nhận</div>
    <div class="kpi-value" style="color:var(--success);">${formatMoney(totalPaid)}</div>
    <div class="kpi-sub">Tỷ lệ thu: ${totalExpected ? Math.round((totalPaid / totalExpected) * 100) : 0}%</div>
  </div>
  <div class="kpi-card">
    <div class="kpi-label">Học phí chưa thu</div>
    <div class="kpi-value" style="color:var(--danger);">${formatMoney(Math.max(0, totalExpected - totalPaid))}</div>
    <div class="kpi-sub">${debtors.length} học sinh chưa hoàn tất</div>
  </div>
  <div class="kpi-card">
    <div class="kpi-label">Học sinh đang dạy</div>
    <div class="kpi-value">${appData.students.filter((s) => s.status === "active").length} em</div>
    <div class="kpi-sub">Tổng danh sách: ${appData.students.length} học sinh</div>
  </div>
`;

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const todayIso = toISODate(today);
  const tomorrowIso = toISODate(tomorrow);

  const upcoming = appData.sessions
    .filter((s) => s.date === todayIso || s.date === tomorrowIso)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.startTime.localeCompare(b.startTime),
    );

  const upEl = document.getElementById("dashUpcomingList");
  if (!upcoming.length) {
    upEl.innerHTML =
      '<p style="color:var(--text-muted); padding:12px 0;">Hôm nay và ngày mai chưa có lịch dạy nào.</p>';
  } else {
    upEl.innerHTML = upcoming
      .map((s) => {
        const stu = appData.students.find((x) => x.id === s.studentId);
        const dayTag = s.date === todayIso ? "Hôm nay" : "Ngày mai";
        return `
      <div class="dash-list-item">
        <div class="dash-list-main">
          <div style="font-weight:700;">
            <span class="badge" style="background:var(--primary-light); color:var(--primary-dark); margin-right:6px;">${dayTag}</span>
            ${s.startTime} - ${s.endTime} • ${stu ? stu.name : "Học sinh"}
          </div>
          <div style="font-size:0.84rem; color:var(--text-muted); margin-top:2px;">
            ${s.topic || "Chưa nhập nội dung"}
          </div>
        </div>
        <div class="dash-list-actions">
          <select style="width:auto; padding:6px 8px; font-size:0.83rem;" onchange="quickUpdateSessionStatus('${s.id}', this.value)">
            <option value="scheduled" ${s.status === "scheduled" ? "selected" : ""}>Đã lên lịch</option>
            <option value="taught" ${s.status === "taught" ? "selected" : ""}>Đã dạy</option>
            <option value="makeup" ${s.status === "makeup" ? "selected" : ""}>Dạy bù</option>
            <option value="absent_excused" ${s.status === "absent_excused" ? "selected" : ""}>HS nghỉ</option>
            <option value="cancelled" ${s.status === "cancelled" ? "selected" : ""}>Hủy</option>
          </select>
        </div>
      </div>
    `;
      })
      .join("");
  }

  const debtEl = document.getElementById("dashDebtList");
  if (!debtors.length) {
    debtEl.innerHTML =
      '<p style="color:var(--success); font-weight:600; padding:12px 0;">Không có học sinh nào còn nợ học phí tháng này.</p>';
  } else {
    debtEl.innerHTML = debtors
      .map(
        ({ student, summary }) => `
    <div class="dash-list-item">
      <div class="dash-list-main">
        <div style="font-weight:700;">${student.name} <span style="font-weight:400; color:var(--text-muted);">(${student.grade})</span></div>
        <div style="font-size:0.84rem; color:var(--danger); font-weight:600;">Còn nợ: ${formatMoney(summary.remaining)}</div>
      </div>
      <div class="dash-list-actions">
        <button class="btn btn-secondary btn-sm" onclick="copyZaloTuitionMessage('${student.id}', '${curM}')">Copy Zalo</button>
        <button class="btn btn-success btn-sm" onclick="openPaidModal('${student.id}', '${curM}')">Đã đóng</button>
      </div>
    </div>
  `,
      )
      .join("");
  }

  drawSixMonthRevenueChart();
}

function quickUpdateSessionStatus(sessionId, newStatus) {
  const ses = appData.sessions.find((s) => s.id === sessionId);
  if (!ses) return;
  ses.status = newStatus;
  markDataChanged();
  renderDashboard();
  showToast("Đã cập nhật trạng thái buổi dạy.");
}

function drawSixMonthRevenueChart() {
  const canvas = document.getElementById("revenueChartCanvas");
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const W = rect.width;
  const H = rect.height;
  ctx.clearRect(0, 0, W, H);

  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    let exp = 0,
      paid = 0;
    appData.students.forEach((s) => {
      const sum = calculateStudentMonthSummary(s, mStr);
      exp += sum.totalDue;
      paid += sum.paidAmount;
    });
    months.push({
      label: `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(-2)}`,
      exp,
      paid,
    });
  }

  const isCompact = W < 460;
  const maxVal = Math.max(1000000, ...months.map((m) => m.exp));
  const padLeft = isCompact ? 48 : 65,
    padRight = isCompact ? 10 : 20,
    padTop = 22,
    padBottom = 34;
  const chartW = Math.max(10, W - padLeft - padRight);
  const chartH = Math.max(10, H - padTop - padBottom);

  ctx.strokeStyle = "#e2e8f0";
  ctx.fillStyle = "#64748b";
  ctx.font = `${isCompact ? "10.5px" : "12px"} Be Vietnam Pro, sans-serif`;
  ctx.textAlign = "right";

  for (let step = 0; step <= 4; step++) {
    const y = padTop + chartH - (step / 4) * chartH;
    const val = (maxVal * step) / 4;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(W - padRight, y);
    ctx.stroke();
    ctx.fillText(`${(val / 1000000).toFixed(1)}tr`, padLeft - 6, y + 4);
  }

  const slotW = chartW / months.length;
  const barW = Math.max(8, Math.min(28, slotW * 0.28));

  months.forEach((item, idx) => {
    const centerX = padLeft + slotW * idx + slotW / 2;
    const hExp = (item.exp / maxVal) * chartH;
    const hPaid = (item.paid / maxVal) * chartH;

    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(
        centerX - barW - 2,
        padTop + chartH - hExp,
        barW,
        hExp,
        [5, 5, 0, 0],
      );
    } else {
      ctx.rect(centerX - barW - 2, padTop + chartH - hExp, barW, hExp);
    }
    ctx.fill();

    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(
        centerX + 2,
        padTop + chartH - hPaid,
        barW,
        hPaid,
        [5, 5, 0, 0],
      );
    } else {
      ctx.rect(centerX + 2, padTop + chartH - hPaid, barW, hPaid);
    }
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.textAlign = "center";
    ctx.font = `600 ${isCompact ? "10.5px" : "12px"} Be Vietnam Pro, sans-serif`;
    ctx.fillText(item.label, centerX, H - 12);
  });
}
