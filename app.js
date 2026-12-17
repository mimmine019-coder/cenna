const STORAGE_KEYS = {
  history: "do-nhay-ff:history",
  saved: "do-nhay-ff:saved",
};

const SENSITIVITY_NAMES = [
  ["general", "Tổng quan"],
  ["redDot", "Chấm đỏ"],
  ["scope2x", "Ống ngắm 2x"],
  ["scope4x", "Ống ngắm 4x"],
  ["sniper", "Ống ngắm súng ngắm"],
  ["freeLook", "Nhìn xung quanh"],
];

const PREFERENCE_LABELS = { low: "Thấp", medium: "Vừa", high: "Cao" };
const DEVICE_LABELS = {
  iphone: "iPhone",
  ipad: "iPad",
  "android-phone": "Điện thoại Android",
  "android-tablet": "Máy tính bảng Android",
};

const BASELINES = {
  low: [76, 64, 56, 44, 28, 58],
  medium: [92, 78, 68, 54, 36, 70],
  high: [108, 92, 82, 66, 46, 82],
};

const TYPE_ADJUSTMENTS = {
  iphone: [0, 0, 0, 0, 0, 0],
  ipad: [-4, -2, 1, 2, 2, -3],
  "android-phone": [2, 1, 0, 0, 0, 1],
  "android-tablet": [-2, 0, 1, 2, 2, -2],
};

const OPERATING_SYSTEM_ADJUSTMENTS = {
  ios: [0, 0, 0, 0, 0, 0],
  android: [1, 1, 0, 0, 0, 1],
};

const form = document.querySelector("#generator-form");
const modelInput = document.querySelector("#device-model");
const operatingSystemSelect = document.querySelector("#operating-system");
const deviceTypeSelect = document.querySelector("#device-type");
const resultsSection = document.querySelector("#results");
const generateButton = document.querySelector("#generate-button");
const sensitivityList = document.querySelector("#sensitivity-list");
const fireSlider = document.querySelector("#fire-slider");
const fireValue = document.querySelector("#fire-value");
const toastRegion = document.querySelector("#toast-region");
const historyList = document.querySelector("#history-list");
const historyCount = document.querySelector("#history-count");
const saveButton = document.querySelector("#save-button");
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

let currentConfiguration = null;
let generationTimer = null;

function readStorage(key) {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const value = JSON.parse(stored);
    return Array.isArray(value) ? value : [];
  } catch {
    showToast("Không thể đọc dữ liệu đã lưu trên thiết bị này.", "!");
    return [];
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showToast("Không thể lưu dữ liệu. Vui lòng kiểm tra dung lượng trình duyệt.", "!");
    return false;
  }
}

function showToast(message, icon = "✓") {
  const toast = document.createElement("div");
  toast.className = "toast";
  const iconElement = document.createElement("span");
  iconElement.className = "toast-icon";
  iconElement.setAttribute("aria-hidden", "true");
  iconElement.textContent = icon;
  const textElement = document.createElement("span");
  textElement.textContent = message;
  toast.append(iconElement, textElement);
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3300);
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createConfiguration({ operatingSystem, deviceType, deviceModel, preference }) {
  const modelAdjustment = (hashString(deviceModel.trim().toLowerCase()) % 5) - 2;
  const values = Object.fromEntries(
    SENSITIVITY_NAMES.map(([key], index) => {
      const base = BASELINES[preference][index];
      const typeAdjustment = TYPE_ADJUSTMENTS[deviceType][index];
      const osAdjustment = OPERATING_SYSTEM_ADJUSTMENTS[operatingSystem][index];
      const modelAdjustmentForScope = index === 4 ? Math.trunc(modelAdjustment / 2) : modelAdjustment;
      const value = Math.max(
        0,
        Math.min(200, base + typeAdjustment + osAdjustment + modelAdjustmentForScope),
      );
      return [key, value];
    }),
  );
  const fireButtonSize = { low: 42, medium: 52, high: 63 }[preference];

  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    operatingSystem,
    deviceType,
    deviceModel: deviceModel.trim(),
    preference,
    values,
    fireButtonSize,
  };
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function renderSensitivityControls(configuration) {
  sensitivityList.replaceChildren();
  for (const [key, label] of SENSITIVITY_NAMES) {
    const row = document.createElement("div");
    row.className = "sensitivity-row";

    const name = document.createElement("span");
    name.className = "sensitivity-name";
    name.textContent = label;

    const control = document.createElement("div");
    control.className = "sensitivity-control";

    const decrease = createStepButton("−", `Giảm ${label}`, key, -1);
    const range = document.createElement("input");
    range.className = "sensitivity-range";
    range.type = "range";
    range.min = "0";
    range.max = "200";
    range.step = "1";
    range.value = String(configuration.values[key]);
    range.setAttribute("aria-label", `${label}, từ 0 đến 200`);
    range.dataset.key = key;
    updateRangeProgress(range);
    range.addEventListener("input", () => setSensitivityValue(key, range.value));
    const increase = createStepButton("+", `Tăng ${label}`, key, 1);
    control.append(decrease, range, increase);

    const value = document.createElement("output");
    value.className = "sensitivity-value";
    value.dataset.valueFor = key;
    value.textContent = String(configuration.values[key]);
    row.append(name, control, value);
    sensitivityList.append(row);
  }
}

function createStepButton(text, label, key, delta) {
  const button = document.createElement("button");
  button.className = "step-control";
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", () => {
    const currentValue = currentConfiguration.values[key];
    setSensitivityValue(key, Math.max(0, Math.min(200, currentValue + delta)));
  });
  return button;
}

function updateRangeProgress(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const progress = ((Number(input.value) - min) / (max - min)) * 100;
  input.style.setProperty("--range-progress", `${progress}%`);
}

function setSensitivityValue(key, value) {
  const numericValue = Math.max(0, Math.min(200, Math.round(Number(value))));
  currentConfiguration.values[key] = numericValue;
  const range = sensitivityList.querySelector(`[data-key="${key}"]`);
  const output = sensitivityList.querySelector(`[data-value-for="${key}"]`);
  if (range) {
    range.value = String(numericValue);
    updateRangeProgress(range);
  }
  if (output) output.textContent = String(numericValue);
}

function setFireButtonSize(value) {
  const size = Math.max(0, Math.min(100, Math.round(Number(value))));
  currentConfiguration.fireButtonSize = size;
  fireSlider.value = String(size);
  fireSlider.style.setProperty("--range-progress", `${size}%`);
  fireValue.innerHTML = `${size}<span>%</span>`;
}

function renderConfiguration(configuration, { scroll = false } = {}) {
  currentConfiguration = structuredClone(configuration);
  document.querySelector("#result-device").textContent = configuration.deviceModel;
  document.querySelector("#result-os").textContent = configuration.operatingSystem === "ios" ? "iOS" : "Android";
  document.querySelector("#result-type").textContent = DEVICE_LABELS[configuration.deviceType];
  document.querySelector("#result-preference").textContent = PREFERENCE_LABELS[configuration.preference];
  renderSensitivityControls(configuration);
  setFireButtonSize(configuration.fireButtonSize);
  resultsSection.hidden = false;
  updateSaveButton();
  if (scroll) {
    window.setTimeout(() => resultsSection.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }
}

function runGenerator() {
  const preference = new FormData(form).get("preference");
  currentConfiguration = createConfiguration({
    operatingSystem: operatingSystemSelect.value,
    deviceType: deviceTypeSelect.value,
    deviceModel: modelInput.value,
    preference,
  });
  renderConfiguration(currentConfiguration, { scroll: true });
  const history = readStorage(STORAGE_KEYS.history);
  history.unshift(currentConfiguration);
  writeStorage(STORAGE_KEYS.history, history.slice(0, 12));
  renderHistory();
}

function updateOperatingSystemOptions() {
  const isIOS = operatingSystemSelect.value === "ios";
  const preferredValue = isIOS ? "iphone" : "android-phone";
  [...deviceTypeSelect.options].forEach((option) => {
    option.hidden = isIOS ? option.value.startsWith("android-") : option.value === "iphone" || option.value === "ipad";
  });
  if (deviceTypeSelect.value.startsWith("android-") === isIOS) {
    deviceTypeSelect.value = preferredValue;
  }
}

function formatConfiguration(configuration) {
  const operatingSystem = configuration.operatingSystem === "ios" ? "iOS" : "Android";
  const lines = [
    `ĐỎ NHẠY FF · Cấu hình gợi ý`,
    `Thiết bị: ${configuration.deviceModel} (${DEVICE_LABELS[configuration.deviceType]}, ${operatingSystem})`,
    `Mức độ nhạy: ${PREFERENCE_LABELS[configuration.preference]}`,
    ...SENSITIVITY_NAMES.map(([key, label]) => `${label}: ${configuration.values[key]}`),
    `Nút bắn: ${configuration.fireButtonSize}%`,
    `Lưu ý: Thông số khởi điểm để tự tinh chỉnh, không đảm bảo phù hợp tuyệt đối.`,
  ];
  return lines.join("\n");
}

function updateSaveButton() {
  const saved = readStorage(STORAGE_KEYS.saved);
  const alreadySaved = saved.some((configuration) => configuration.id === currentConfiguration?.id);
  saveButton.classList.toggle("is-saved", alreadySaved);
  saveButton.innerHTML = alreadySaved
    ? 'ĐÃ LƯU CẤU HÌNH <span aria-hidden="true">✓</span>'
    : 'LƯU CẤU HÌNH <span aria-hidden="true">＋</span>';
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Vừa tạo";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function renderHistory() {
  const history = readStorage(STORAGE_KEYS.history);
  const saved = readStorage(STORAGE_KEYS.saved);
  historyCount.textContent = `${history.length} CẤU HÌNH`;
  historyList.replaceChildren();
  if (history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-history";
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "◌";
    const message = document.createElement("p");
    message.textContent = "Các cấu hình bạn tạo sẽ xuất hiện ở đây.";
    empty.append(icon, message);
    historyList.append(empty);
    return;
  }

  for (const configuration of history) {
    const item = document.createElement("article");
    item.className = "history-item";
    const copy = document.createElement("div");
    copy.className = "history-item-copy";
    const model = document.createElement("strong");
    model.textContent = configuration.deviceModel;
    const meta = document.createElement("small");
    meta.textContent = `${DEVICE_LABELS[configuration.deviceType]} · ${PREFERENCE_LABELS[configuration.preference]} · ${formatDate(configuration.createdAt)}`;
    copy.append(model, meta);

    const values = document.createElement("span");
    values.className = "history-values";
    values.textContent = `${configuration.values.general} / ${configuration.values.redDot} / ${configuration.values.scope2x} / ${configuration.values.scope4x} / ${configuration.values.sniper} / ${configuration.values.freeLook}`;

    const actions = document.createElement("div");
    actions.className = "history-item-actions";
    const load = document.createElement("button");
    load.type = "button";
    load.textContent = "Mở";
    load.setAttribute("aria-label", `Mở cấu hình ${configuration.deviceModel}`);
    load.addEventListener("click", () => {
      renderConfiguration(configuration, { scroll: true });
      showToast("Đã mở cấu hình trong lịch sử.");
    });
    const isSaved = saved.some((entry) => entry.id === configuration.id);
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = isSaved ? "Đã lưu" : "Lưu";
    save.disabled = isSaved;
    save.setAttribute("aria-label", `${isSaved ? "Đã lưu" : "Lưu"} cấu hình ${configuration.deviceModel}`);
    save.addEventListener("click", () => saveConfiguration(configuration));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-history";
    remove.textContent = "Xóa";
    remove.setAttribute("aria-label", `Xóa cấu hình ${configuration.deviceModel}`);
    remove.addEventListener("click", () => {
      const nextHistory = readStorage(STORAGE_KEYS.history).filter((entry) => entry.id !== configuration.id);
      const nextSaved = readStorage(STORAGE_KEYS.saved).filter((entry) => entry.id !== configuration.id);
      if (writeStorage(STORAGE_KEYS.history, nextHistory) && writeStorage(STORAGE_KEYS.saved, nextSaved)) {
        renderHistory();
        updateSaveButton();
        showToast("Đã xóa cấu hình khỏi lịch sử và danh sách đã lưu.");
      }
    });
    actions.append(load, save, remove);
    item.append(copy, values, actions);
    historyList.append(item);
  }
}

operatingSystemSelect.addEventListener("change", updateOperatingSystemOptions);
updateOperatingSystemOptions();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!modelInput.value.trim()) {
    modelInput.setCustomValidity("Vui lòng nhập tên thiết bị của bạn.");
    modelInput.reportValidity();
    modelInput.focus();
    return;
  }
  modelInput.setCustomValidity("");
  if (!form.reportValidity()) return;

  window.clearTimeout(generationTimer);
  generateButton.disabled = true;
  generateButton.classList.add("is-loading");
  generateButton.querySelector(".button-label").textContent = "ĐANG TẠO...";
  generationTimer = window.setTimeout(() => {
    runGenerator();
    generateButton.disabled = false;
    generateButton.classList.remove("is-loading");
    generateButton.querySelector(".button-label").textContent = "TẠO CẤU HÌNH";
    showToast("Cấu hình gợi ý đã sẵn sàng.");
  }, 650);
});

modelInput.addEventListener("input", () => modelInput.setCustomValidity(""));

document.querySelector("#regenerate-button").addEventListener("click", () => {
  runGenerator();
  showToast("Đã tạo lại cấu hình theo lựa chọn hiện tại.");
});

document.querySelector("#copy-button").addEventListener("click", async () => {
  const text = formatConfiguration(currentConfiguration);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temporaryInput = document.createElement("textarea");
    temporaryInput.value = text;
    temporaryInput.setAttribute("readonly", "");
    temporaryInput.style.position = "fixed";
    temporaryInput.style.opacity = "0";
    document.body.append(temporaryInput);
    temporaryInput.select();
    const copied = document.execCommand("copy");
    temporaryInput.remove();
    if (!copied) {
      showToast("Không thể sao chép tự động trên trình duyệt này.", "!");
      return;
    }
  }
  showToast("Đã sao chép toàn bộ cấu hình.");
});

saveButton.addEventListener("click", () => {
  saveConfiguration(currentConfiguration);
});

function saveConfiguration(configuration) {
  const saved = readStorage(STORAGE_KEYS.saved);
  if (saved.some((entry) => entry.id === configuration.id)) {
    showToast("Cấu hình này đã có trong danh sách.");
    return;
  }
  const history = readStorage(STORAGE_KEYS.history);
  const updatedHistory = history.map((entry) =>
    entry.id === configuration.id ? configuration : entry,
  );
  if (
    writeStorage(STORAGE_KEYS.saved, [configuration, ...saved].slice(0, 20)) &&
    writeStorage(STORAGE_KEYS.history, updatedHistory)
  ) {
    renderHistory();
    if (currentConfiguration?.id === configuration.id) updateSaveButton();
    showToast("Đã lưu cấu hình trên thiết bị này.");
  }
}

fireSlider.addEventListener("input", () => setFireButtonSize(fireSlider.value));
document.querySelectorAll("[data-fire-step]").forEach((button) => {
  button.addEventListener("click", () => {
    setFireButtonSize(currentConfiguration.fireButtonSize + Number(button.dataset.fireStep));
  });
});

const resetButton = document.createElement("button");
resetButton.className = "button button-outline reset-button";
resetButton.type = "button";
resetButton.textContent = "ĐẶT LẠI";
resetButton.addEventListener("click", () => {
  form.reset();
  window.clearTimeout(generationTimer);
  modelInput.value = "";
  operatingSystemSelect.value = "ios";
  deviceTypeSelect.value = "iphone";
  updateOperatingSystemOptions();
  resultsSection.hidden = true;
  currentConfiguration = null;
  generateButton.disabled = false;
  generateButton.classList.remove("is-loading");
  generateButton.querySelector(".button-label").textContent = "TẠO CẤU HÌNH";
  showToast("Đã đặt lại thông tin nhập.");
  document.querySelector("#tao-cau-hinh").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelector(".result-actions").append(resetButton);

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Mở menu" : "Đóng menu");
  siteNav.classList.toggle("is-open", !isOpen);
});
siteNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    siteNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Mở menu");
  });
});

renderHistory();
