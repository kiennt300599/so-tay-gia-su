/* ==========================================================================
 11. SETTINGS
 ========================================================================== */
function renderSettingsForm() {
  const set = appData.settings;
  document.getElementById("setTeacherName").value = set.teacherName || "";
  document.getElementById("setTeacherPhone").value =
    set.teacherPhone || "";
  document.getElementById("setBankId").value = set.bankId || "MB";
  document.getElementById("setBankAccount").value = set.bankAccount || "";
  document.getElementById("setBankOwner").value = set.bankOwner || "";
  document.getElementById("setQrIncludeAmount").checked =
    set.qrIncludeAmount !== false;
  document.getElementById("setPrimaryColor").value =
    set.primaryColor || "#1e3a8a";
  document.getElementById("setDefaultNote").value = set.defaultNote || "";

  const wrap = document.getElementById("customQrPreviewWrap");
  const img = document.getElementById("customQrPreviewImg");
  if (set.customQrDataUrl) {
    wrap.style.display = "block";
    img.src = set.customQrDataUrl;
  } else {
    wrap.style.display = "none";
  }
}

function saveSettingsFromForm() {
  const set = appData.settings;
  set.teacherName = document
    .getElementById("setTeacherName")
    .value.trim();
  set.teacherPhone = document
    .getElementById("setTeacherPhone")
    .value.trim();
  set.bankId = document.getElementById("setBankId").value;
  set.bankName = BANK_NAMES[set.bankId] || set.bankId;
  set.bankAccount = document
    .getElementById("setBankAccount")
    .value.trim();
  set.bankOwner = document
    .getElementById("setBankOwner")
    .value.trim()
    .toUpperCase();
  set.qrIncludeAmount =
    document.getElementById("setQrIncludeAmount").checked;
  set.primaryColor = document.getElementById("setPrimaryColor").value;
  set.defaultNote = document
    .getElementById("setDefaultNote")
    .value.trim();

  document.documentElement.style.setProperty(
    "--report-accent",
    set.primaryColor,
  );
  markDataChanged();
  renderReportEditorAndCard();
}

function setReportColorPreset(hex) {
  document.getElementById("setPrimaryColor").value = hex;
  saveSettingsFromForm();
  showToast("Đã đổi màu chủ đạo báo cáo!");
}

function handleCustomQrUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    appData.settings.customQrDataUrl = reader.result;
    markDataChanged();
    renderSettingsForm();
    renderReportEditorAndCard();
    showToast("Đã lưu ảnh mã QR tĩnh!");
  };
  reader.readAsDataURL(file);
}

function removeCustomQr() {
  appData.settings.customQrDataUrl = "";
  markDataChanged();
  renderSettingsForm();
  renderReportEditorAndCard();
  showToast("Đã xóa ảnh QR tĩnh.");
}
