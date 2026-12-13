/* ==========================================================================
 3. WELCOME SCREEN & FILE PICKER FLOWS
 ========================================================================== */
async function initAppStartup() {
  const noticeEl = document.getElementById("browserSupportNotice");
  const fsControls = document.getElementById("fsApiControls");
  const fbControls = document.getElementById("fallbackControls");

  if (!supportsFsApi) {
    isFallbackMode = true;
    noticeEl.style.display = "block";
    noticeEl.innerHTML =
      '<strong>Lưu ý trình duyệt:</strong> Trình duyệt hiện tại (Firefox, Safari, điện thoại hoặc mở trực tiếp file://) chưa hỗ trợ lưu tự động vào ổ đĩa. Ứng dụng chuyển sang <strong>chế độ dự phòng</strong>: bạn hãy bấm <em>"Tải bản sao lưu"</em> ở thanh trên cùng trước khi đóng tab để lưu dữ liệu về máy.';
    fsControls.style.display = "none";
    fbControls.style.display = "flex";
    return;
  }

  const savedHandle = await loadFileHandleFromIDB();
  if (savedHandle) {
    try {
      const perm = await savedHandle.queryPermission({
        mode: "readwrite",
      });
      if (perm === "granted") {
        await readFromFileHandle(savedHandle);
        return;
      } else {
        const resumeBtn = document.getElementById("btnResumeLastFile");
        document.getElementById("lastFileNameText").textContent =
          `"${savedHandle.name}"`;
        resumeBtn.style.display = "inline-flex";
        resumeBtn.onclick = async () => {
          try {
            const reqPerm = await savedHandle.requestPermission({
              mode: "readwrite",
            });
            if (reqPerm === "granted") {
              await readFromFileHandle(savedHandle);
            } else {
              alert(
                "Bạn chưa cấp quyền ghi file. Vui lòng thử lại hoặc chọn file khác.",
              );
            }
          } catch (err) {
            alert("Không thể mở lại file cũ: " + err.message);
          }
        };
      }
    } catch (err) {
      console.warn("Handle cũ không còn khả dụng:", err);
    }
  }
}

document
  .getElementById("btnOpenExistingFile")
  .addEventListener("click", async () => {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [
          {
            description: "JSON Data File",
            accept: { "application/json": [".json"] },
          },
        ],
        multiple: false,
      });
      await readFromFileHandle(handle);
    } catch (err) {
      if (err.name !== "AbortError") {
        alert("Lỗi khi mở file:\n" + err.message);
      }
    }
  });

document
  .getElementById("btnCreateNewFile")
  .addEventListener("click", async () => {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: "so-tay-gia-su.json",
        types: [
          {
            description: "JSON Data File",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      appData = buildInitialData();
      fileHandle = handle;
      isFallbackMode = false;
      const writable = await handle.createWritable();
      await writable.write(JSON.stringify(appData, null, 2));
      await writable.close();

      const file = await handle.getFile();
      currentFileName = file.name;
      lastKnownModified = file.lastModified;
      hasUnsavedChanges = false;
      await saveFileHandleToIDB(handle);

      document.getElementById("activeFileName").textContent =
        currentFileName;
      setSaveStatus("saved", "Đã tạo file mới");
      document.getElementById("welcomeOverlay").style.display = "none";
      refreshAllUI();
      showToast("Đã tạo file dữ liệu mới!");
    } catch (err) {
      if (err.name !== "AbortError") {
        alert("Không thể tạo file mới:\n" + err.message);
      }
    }
  });

document
  .getElementById("btnStartFallbackSample")
  .addEventListener("click", () => {
    isFallbackMode = true;
    appData = buildInitialData();
    currentFileName = "du-lieu-gia-su.json (Dự phòng)";
    document.getElementById("activeFileName").textContent =
      currentFileName;
    setSaveStatus("saving", "Nhớ tải bản sao lưu trước khi thoát");
    document.getElementById("welcomeOverlay").style.display = "none";
    refreshAllUI();
  });

document
  .getElementById("fallbackFileInputWelcome")
  .addEventListener("change", (e) => {
    importJsonFileInput(e, () => {
      document.getElementById("welcomeOverlay").style.display = "none";
    });
  });

document
  .getElementById("btnRetrySave")
  .addEventListener("click", () => flushSaveToDisk(false));

document
  .getElementById("btnConflictReload")
  .addEventListener("click", async () => {
    document.getElementById("conflictModal").classList.remove("open");
    if (fileHandle) {
      await readFromFileHandle(fileHandle);
      showToast("Đã tải lại dữ liệu mới nhất từ file.");
    }
  });

document
  .getElementById("btnConflictOverwrite")
  .addEventListener("click", async () => {
    document.getElementById("conflictModal").classList.remove("open");
    await flushSaveToDisk(true);
    showToast("Đã ghi đè dữ liệu hiện tại lên file.");
  });

function openWelcomeSwitcher() {
  document.getElementById("welcomeOverlay").style.display = "flex";
}

function downloadBackupJson() {
  const blob = new Blob([JSON.stringify(appData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sao-luu-giasu-${toISODate(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  if (isFallbackMode) hasUnsavedChanges = false;
  showToast("Đã tải file sao lưu JSON về máy!");
}

function importJsonFileInput(event, onSuccessCallback) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      appData = validateAndNormalizeSchema(parsed);
      currentFileName = file.name;
      document.getElementById("activeFileName").textContent =
        currentFileName;
      markDataChanged();
      refreshAllUI();
      showToast("Đã nhập dữ liệu từ file JSON thành công!");
      if (onSuccessCallback) onSuccessCallback();
    } catch (err) {
      alert("File JSON không hợp lệ:\n" + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function updateSampleBannerVisibility() {
  const hasSample =
    appData.students.some((s) => s.isSample) ||
    appData.sessions.some((s) => s.isSample);
  document.getElementById("btnClearSampleTop").style.display = hasSample
    ? "inline-flex"
    : "none";
}

function clearSampleData() {
  if (
    !confirm(
      "Bạn có chắc muốn xóa toàn bộ học sinh, lịch dạy và báo cáo mẫu không? Dữ liệu thật bạn tự thêm sẽ được giữ nguyên.",
    )
  )
    return;
  const sampleStudentIds = new Set(
    appData.students.filter((s) => s.isSample).map((s) => s.id),
  );
  appData.students = appData.students.filter((s) => !s.isSample);
  appData.sessions = appData.sessions.filter(
    (s) => !s.isSample && !sampleStudentIds.has(s.studentId),
  );
  appData.payments = appData.payments.filter(
    (p) => !sampleStudentIds.has(p.studentId),
  );
  appData.adjustments = appData.adjustments.filter(
    (a) => !sampleStudentIds.has(a.studentId),
  );
  appData.reports = appData.reports.filter(
    (r) => !sampleStudentIds.has(r.studentId),
  );
  markDataChanged();
  refreshAllUI();
  showToast("Đã xóa sạch dữ liệu mẫu!");
}
