async function renderQrCodeSafe({
  bankId,
  bankAccount,
  bankOwner,
  amountToPay,
  qrIncludeAmount,
  transferNote,
  customQrDataUrl,
}) {
  const seq = ++qrRenderSeq;
  const qrImg = document.getElementById("rcQrImage");
  const qrFallback = document.getElementById("rcQrFallbackMsg");
  const qrBadge = document.getElementById("rcQrBadge");

  qrFallback.style.display = "none";
  qrImg.style.display = "block";
  qrBadge.style.display = "inline-block";

  if (customQrDataUrl) {
    qrBadge.textContent = "Mã QR Chuyển Khoản";
    qrImg.src = customQrDataUrl;
    return;
  }

  const cleanAcc = String(bankAccount || "").replace(/\s+/g, "");
  if (!bankId || !cleanAcc) {
    qrImg.style.display = "none";
    qrBadge.style.display = "none";
    qrFallback.style.display = "block";
    return;
  }

  const finalAmount =
    qrIncludeAmount && amountToPay > 0 ? Math.round(amountToPay) : 0;
  const cleanNote = removeVietnameseTones(transferNote);
  const addInfoEnc = encodeURIComponent(cleanNote);
  const accNameEnc = encodeURIComponent(
    removeVietnameseTones(bankOwner || ""),
  );
  let vietqrUrl = `https://img.vietqr.io/image/${bankId}-${encodeURIComponent(cleanAcc)}-compact2.png?addInfo=${addInfoEnc}&accountName=${accNameEnc}`;
  if (finalAmount > 0) {
    vietqrUrl += `&amount=${finalAmount}`;
  }

  let localEmvDataUrl = "";
  try {
    const emvPayload = buildVietQrEmvString({
      bankId,
      accountNo: cleanAcc,
      amount: finalAmount,
      addInfo: cleanNote,
    });
    if (emvPayload && typeof QRCode !== "undefined" && QRCode.toDataURL) {
      localEmvDataUrl = await QRCode.toDataURL(emvPayload, {
        width: 240,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#0f172a", light: "#ffffff" },
      });
    }
  } catch (e) {
    console.warn("Local QR fallback error:", e);
  }

  if (seq !== qrRenderSeq) return;

  if (localEmvDataUrl) {
    qrBadge.textContent = "VietQR • Napas 247";
    qrImg.src = localEmvDataUrl;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(vietqrUrl, {
      mode: "cors",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (resp.ok) {
      const blob = await resp.blob();
      const dataUrl = await new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(blob);
      });
      if (seq === qrRenderSeq) {
        qrBadge.style.display = "none";
        qrImg.src = dataUrl;
      }
      return;
    }
  } catch {
    // Keep local NAPAS 247 VietQR DataURL
  }

  if (seq === qrRenderSeq && !localEmvDataUrl) {
    qrBadge.textContent = "VietQR • Napas 247";
    qrImg.onerror = () => {
      qrImg.style.display = "none";
      qrBadge.style.display = "none";
      qrFallback.style.display = "block";
    };
    qrImg.src = vietqrUrl;
  }
}

async function waitForReportAssetsReady() {
  await document.fonts.ready;
  if (currentQrPromise) {
    try {
      await currentQrPromise;
    } catch {}
  }
  const qrImg = document.getElementById("rcQrImage");
  if (qrImg && qrImg.style.display !== "none" && !qrImg.complete) {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 3500);
      qrImg.addEventListener(
        "load",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
      qrImg.addEventListener(
        "error",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }
}

async function downloadReportPng() {
  if (typeof html2canvas === "undefined") {
    alert(
      "Thư viện xuất ảnh html2canvas chưa tải xong. Vui lòng kiểm tra kết nối mạng và thử lại.",
    );
    return;
  }
  const studentId = document.getElementById("reportStudentSelect").value;
  const monthStr = document.getElementById("reportMonthInput").value;
  const stu = appData.students.find((s) => s.id === studentId);
  if (!stu) {
    alert("Vui lòng thêm và chọn một học sinh trước khi xuất báo cáo.");
    return;
  }

  const btn = document.getElementById("btnDownloadPng");
  btn.disabled = true;
  btn.textContent = "Đang xuất ảnh...";

  const viewport = document.getElementById("reportPreviewViewport");
  try {
    await waitForReportAssetsReady();
    const target = document.getElementById("reportCaptureArea");
    if (viewport) viewport.classList.add("is-exporting-report");
    await new Promise((r) => requestAnimationFrame(r));
    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
    });
    const link = document.createElement("a");
    const safeName = removeVietnameseTones(stu.name).replace(/\s+/g, "-");
    link.download = `Bao-cao-hoc-phi-${safeName}-${monthStr}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Đã tải ảnh báo cáo PNG sắc nét!");
  } catch (err) {
    alert("Lỗi xuất ảnh PNG: " + err.message);
  } finally {
    if (viewport) viewport.classList.remove("is-exporting-report");
    updateReportPreviewScale();
    btn.disabled = false;
    btn.textContent = "Tải ảnh PNG";
  }
}

async function exportBatchReportsZip() {
  if (
    typeof html2canvas === "undefined" ||
    typeof JSZip === "undefined"
  ) {
    alert(
      "Cần kết nối Internet để tải thư viện html2canvas và JSZip cho tính năng xuất hàng loạt.",
    );
    return;
  }
  const activeStudents = appData.students.filter(
    (s) => s.status === "active",
  );
  if (!activeStudents.length) {
    alert('Không có học sinh nào đang ở trạng thái "Đang học".');
    return;
  }

  const monthStr =
    document.getElementById("reportMonthInput").value ||
    getCurrentMonthStr();
  const originalStudentId = document.getElementById(
    "reportStudentSelect",
  ).value;
  const btn = document.getElementById("btnBatchZip");
  btn.disabled = true;

  const viewport = document.getElementById("reportPreviewViewport");
  try {
    const zip = new JSZip();
    const target = document.getElementById("reportCaptureArea");
    if (viewport) viewport.classList.add("is-exporting-report");

    for (let i = 0; i < activeStudents.length; i++) {
      const stu = activeStudents[i];
      btn.textContent = `Đang tạo (${i + 1}/${activeStudents.length})...`;
      const rep = getOrCreateReportRecord(stu.id, monthStr);
      renderReportPreviewCard(stu.id, monthStr, rep);
      await waitForReportAssetsReady();
      await new Promise((r) => requestAnimationFrame(r));

      const canvas = await html2canvas(target, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
      });
      const blob = await new Promise((res) =>
        canvas.toBlob(res, "image/png"),
      );
      const safeName = removeVietnameseTones(stu.name).replace(
        /\s+/g,
        "-",
      );
      zip.file(`Bao-cao-${safeName}-${monthStr}.png`, blob);
    }

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bao-cao-hoc-phi-${monthStr}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `Đã xuất xong ${activeStudents.length} báo cáo vào file ZIP!`,
    );
  } catch (err) {
    alert("Lỗi xuất hàng loạt: " + err.message);
  } finally {
    if (viewport) viewport.classList.remove("is-exporting-report");
    btn.disabled = false;
    btn.textContent = "Tạo báo cáo hàng loạt (ZIP)";
    if (originalStudentId) {
      document.getElementById("reportStudentSelect").value =
        originalStudentId;
      renderReportEditorAndCard();
    }
    updateReportPreviewScale();
  }
}

function printSingleReport() {
  document.body.classList.remove("printing-ledger");
  document.body.classList.add("printing-report");
  window.print();
  setTimeout(
    () => document.body.classList.remove("printing-report"),
    500,
  );
}

function copyReportZaloText() {
  const studentId = document.getElementById("reportStudentSelect").value;
  if (!studentId) {
    alert("Vui lòng chọn một học sinh.");
    return;
  }
  const monthStr = document.getElementById("reportMonthInput").value;
  copyZaloTuitionMessage(studentId, monthStr);
}
