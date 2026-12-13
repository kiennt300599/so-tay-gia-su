/* ==========================================================================
 5. BILLING CALCULATION ENGINE
 ========================================================================== */
function calculateStudentMonthSummary(student, monthStr) {
  const monthSessions = appData.sessions
    .filter(
      (s) => s.studentId === student.id && s.date.startsWith(monthStr),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.startTime.localeCompare(b.startTime),
    );

  const billableSessions = monthSessions.filter(
    (s) => s.status === "taught" || s.status === "makeup",
  );
  const sessionCount = billableSessions.length;
  const totalHours =
    Math.round(
      billableSessions.reduce(
        (sum, s) => sum + (Number(s.durationHours) || 0),
        0,
      ) * 100,
    ) / 100;

  let baseFee = 0;
  if (student.billingType === "session") {
    baseFee = sessionCount * (Number(student.rate) || 0);
  } else if (student.billingType === "hour") {
    baseFee = Math.round(totalHours * (Number(student.rate) || 0));
  } else if (student.billingType === "monthly") {
    baseFee = sessionCount > 0 ? Number(student.rate) || 0 : 0;
  }

  const adjs = appData.adjustments.filter((a) => {
    if (a.studentId !== student.id) return false;
    if (a.recurring) {
      return Boolean(a.fromMonth) && monthStr >= a.fromMonth;
    }
    return a.month === monthStr;
  });
  let adjustmentNet = 0;
  adjs.forEach((a) => {
    const amt = Number(a.amount) || 0;
    if (a.type === "bonus") adjustmentNet += amt;
    else adjustmentNet -= amt;
  });

  const totalDue = Math.max(0, baseFee + adjustmentNet);
  const payment = appData.payments.find(
    (p) => p.studentId === student.id && p.month === monthStr,
  );

  let paidAmount = 0;
  let status = "unpaid";
  if (payment) {
    status = payment.status;
    paidAmount =
      status === "paid" ? totalDue : Number(payment.paidAmount) || 0;
  }
  if (totalDue === 0 && sessionCount === 0) {
    status = "paid";
    paidAmount = 0;
  }
  const remaining = Math.max(0, totalDue - paidAmount);

  return {
    monthSessions,
    billableSessions,
    sessionCount,
    totalHours,
    baseFee,
    adjs,
    adjustmentNet,
    totalDue,
    paidAmount,
    remaining,
    status,
    payment,
  };
}
