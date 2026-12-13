/* ==========================================================================
 1. CONSTANTS, BANK CODES, BIN MAP & VietQR EMVCo GENERATOR
 ========================================================================== */
const BANK_NAMES = {
  MB: "MB Bank",
  TCB: "Techcombank",
  VCB: "Vietcombank",
  VPB: "VPBank",
  ACB: "ACB",
  BIDV: "BIDV",
  VBA: "Agribank",
  ICB: "VietinBank",
  TPB: "TPBank",
  STB: "Sacombank",
  VIB: "VIB",
  HDB: "HDBank",
  MSB: "MSB",
  OCB: "OCB",
  SHB: "SHB",
  EIB: "Eximbank",
};

const BANK_BINS = {
  MB: "970422",
  TCB: "970407",
  VCB: "970436",
  VPB: "970432",
  ACB: "970416",
  BIDV: "970418",
  VBA: "970405",
  ICB: "970415",
  TPB: "970423",
  STB: "970403",
  VIB: "970441",
  HDB: "970437",
  MSB: "970426",
  OCB: "970448",
  SHB: "970443",
  EIB: "970431",
};

function tlv(tag, value) {
  const str = String(value || "");
  return `${tag}${String(str.length).padStart(2, "0")}${str}`;
}

function crc16ccitt(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc =
        (crc & 0x8000) !== 0
          ? ((crc << 1) ^ 0x1021) & 0xffff
          : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildVietQrEmvString({ bankId, accountNo, amount, addInfo }) {
  const bin = BANK_BINS[bankId];
  const cleanAcc = String(accountNo || "").replace(/\s+/g, "");
  if (!bin || !cleanAcc) return "";

  const cleanInfo = removeVietnameseTones(addInfo || "").slice(0, 50);
  const amtInt = Math.round(Number(amount) || 0);

  const merchantAccInfo =
    tlv("00", "A000000727") +
    tlv("01", tlv("00", bin) + tlv("01", cleanAcc)) +
    tlv("02", "QRIBFTTA");

  let payload =
    tlv("00", "01") +
    tlv("01", amtInt > 0 ? "12" : "11") +
    tlv("38", merchantAccInfo) +
    tlv("53", "704");

  if (amtInt > 0) {
    payload += tlv("54", String(amtInt));
  }

  payload += tlv("58", "VN");

  if (cleanInfo) {
    payload += tlv("62", tlv("08", cleanInfo));
  }

  payload += "6304";
  payload += crc16ccitt(payload);
  return payload;
}

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseLocalDate(str) {
  if (!str) return new Date();
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateVN(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = isoStr.split("-");
  return `${d}/${m}/${y}`;
}

function formatShortDateVN(isoStr) {
  if (!isoStr) return "";
  const [, m, d] = isoStr.split("-");
  return `${d}/${m}`;
}

function formatMoney(num) {
  return `${Math.round(Number(num) || 0).toLocaleString("vi-VN")} đ`;
}

function getCurrentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getPrevMonthStr(monthStr) {
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function removeVietnameseTones(str) {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildInitialData() {
  return {
    version: 1,
    settings: {
      teacherName: "Kiều Thị Thanh Thuỳ",
      teacherPhone: "0372026381",
      bankId: "MB",
      bankName: "MB Bank",
      bankAccount: "0372026381",
      bankOwner: "KIEU THI THANH THUY",
      qrIncludeAmount: true,
      customQrDataUrl: "",
      defaultNote:
        "Phụ huynh vui lòng kiểm tra thông tin học phí. Cháu cảm ơn ạ.",
      primaryColor: "#1e3a8a",
    },
    students: [],
    sessions: [],
    payments: [],
    adjustments: [],
    reports: [],
  };
}
