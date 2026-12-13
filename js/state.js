/* ==========================================================================
 2. GLOBAL STATE & FILE SYSTEM ACCESS API + INDEXEDDB
 ========================================================================== */
let appData = buildInitialData();
let fileHandle = null;
let lastKnownModified = 0;
let isFallbackMode = false;
let currentFileName = "du-lieu-gia-su.json";
let hasUnsavedChanges = false;
let saveDebounceTimer = null;

let scheduleView = "week";
let scheduleAnchorDate = new Date();
let qrRenderSeq = 0;
let currentQrPromise = Promise.resolve();

const supportsFsApi =
  "showOpenFilePicker" in window && window.isSecureContext;

function openHandleDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("TutorStaticAppDB", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("handles");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveFileHandleToIDB(handle) {
  try {
    const db = await openHandleDB();
    const tx = db.transaction("handles", "readwrite");
    tx.objectStore("handles").put(handle, "lastFileHandle");
  } catch (e) {
    console.warn("Không thể lưu handle vào IndexedDB:", e);
  }
}

async function loadFileHandleFromIDB() {
  try {
    const db = await openHandleDB();
    return await new Promise((resolve) => {
      const tx = db.transaction("handles", "readonly");
      const req = tx.objectStore("handles").get("lastFileHandle");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

function validateAndNormalizeSchema(rawObj) {
  if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) {
    throw new Error(
      "Nội dung file không phải là một đối tượng JSON hợp lệ.",
    );
  }
  if (typeof rawObj.version !== "number") {
    throw new Error(
      'File JSON thiếu trường "version" hoặc sai định dạng ứng dụng.',
    );
  }
  const requiredArrays = [
    "students",
    "sessions",
    "payments",
    "adjustments",
    "reports",
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(rawObj[key])) {
      throw new Error(`Cấu trúc file bị lỗi: thiếu mảng "${key}".`);
    }
  }
  if (!rawObj.settings || typeof rawObj.settings !== "object") {
    throw new Error('Cấu trúc file bị lỗi: thiếu mục "settings".');
  }
  const defaults = buildInitialData().settings;
  rawObj.settings = { ...defaults, ...rawObj.settings };
  return rawObj;
}

function setSaveStatus(state, text) {
  const dot = document.getElementById("saveStatusDot");
  const label = document.getElementById("saveStatusText");
  const retryBtn = document.getElementById("btnRetrySave");
  dot.className = "status-dot";
  retryBtn.style.display = "none";

  if (state === "saving") {
    dot.classList.add("saving");
    label.textContent = text || "Đang lưu...";
  } else if (state === "error") {
    dot.classList.add("error");
    label.textContent = text || "Lỗi lưu";
    retryBtn.style.display = "inline-flex";
  } else {
    label.textContent = text || "Đã lưu";
  }
}

function markDataChanged() {
  hasUnsavedChanges = true;
  updateSampleBannerVisibility();

  if (isFallbackMode || !fileHandle) {
    setSaveStatus("saving", "Chưa tải file về (Chế độ dự phòng)");
    return;
  }

  setSaveStatus("saving", "Đang lưu...");
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    flushSaveToDisk(false);
  }, 500);
}

async function flushSaveToDisk(forceOverwrite = false) {
  if (!fileHandle) return;
  try {
    const currentDiskFile = await fileHandle.getFile();
    if (
      !forceOverwrite &&
      lastKnownModified &&
      currentDiskFile.lastModified !== lastKnownModified
    ) {
      document.getElementById("conflictModal").classList.add("open");
      return;
    }

    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(appData, null, 2));
    await writable.close();

    const updatedFile = await fileHandle.getFile();
    lastKnownModified = updatedFile.lastModified;
    hasUnsavedChanges = false;

    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setSaveStatus("saved", `Đã lưu lúc ${hhmm}`);
  } catch (err) {
    console.error("Lỗi ghi file:", err);
    setSaveStatus("error", "Lỗi lưu file");
  }
}

async function readFromFileHandle(handle) {
  const file = await handle.getFile();
  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      "File không đúng định dạng JSON (lỗi cú pháp). Hệ thống đã dừng mở để bảo vệ dữ liệu.",
    );
  }
  const validated = validateAndNormalizeSchema(parsed);
  appData = validated;
  fileHandle = handle;
  currentFileName = file.name;
  lastKnownModified = file.lastModified;
  hasUnsavedChanges = false;
  isFallbackMode = false;

  await saveFileHandleToIDB(handle);
  document.getElementById("activeFileName").textContent = currentFileName;
  setSaveStatus("saved", "Đã tải dữ liệu");
  document.getElementById("welcomeOverlay").style.display = "none";
  refreshAllUI();
}

window.addEventListener("beforeunload", (e) => {
  if (hasUnsavedChanges) {
    e.preventDefault();
    e.returnValue = "";
  }
});
