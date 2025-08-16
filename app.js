// Kayan Miya — Clean Build (All features)
const LS_KEY = "km_v2_data";
let data = JSON.parse(localStorage.getItem(LS_KEY)) || {}; // { [date]: { items:[], debtors:[] } }
let currentDate = new Date().toISOString().split("T")[0];

// ===== Helpers =====
const $ = (id) => document.getElementById(id);
const num = (n) => Number(n || 0);
const todayISO = () => new Date().toISOString().split("T")[0];
const save = () => localStorage.setItem(LS_KEY, JSON.stringify(data));

function ensureDate(dateStr) {
  if (!data[dateStr]) data[dateStr] = { items: [], debtors: [] };
}

// ===== Tabs =====
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    $(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "tab-due") renderDueDebtors();
  });
});

// ===== Date State =====
function setCurrentDate(dateStr) {
  currentDate = dateStr || todayISO();
  ensureDate(currentDate);
  $("currentDateLabel").textContent = `Current: ${currentDate}`;
  $("salesDate").value = currentDate;
  save();
  renderSalesTable();
  renderDebtors();
}
$("openSalesBtn").addEventListener("click", () => {
  const d = $("salesDate").value;
  if (!d) return;
  setCurrentDate(d);
});

// ===== Items / Sales =====
$("itemForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("itemName").value.trim();
  const cost = num($("itemCost").value);
  const portionPrice = num($("portionPrice").value);
  if (!name || !cost || !portionPrice) return;
  ensureDate(currentDate);
  data[currentDate].items.push({ name, cost, portionPrice, sold: 0 });
  save();
  renderSalesTable();
  e.target.reset();
});

function sellItem(index, delta) {
  ensureDate(currentDate);
  const items = data[currentDate].items;
  if (!items[index]) return;
  items[index].sold = Math.max(0, num(items[index].sold) + delta);
  save();
  renderSalesTable();
}

function editItem(index) {
  ensureDate(currentDate);
  const it = data[currentDate].items[index];
  if (!it) return;
  const newName = prompt("Edit item name:", it.name);
  if (newName === null) return;
  const newCost = prompt("Edit purchase cost (₦):", it.cost);
  if (newCost === null) return;
  const newPortion = prompt("Edit portion price (₦):", it.portionPrice);
  if (newPortion === null) return;
  it.name = newName.trim() || it.name;
  it.cost = num(newCost);
  it.portionPrice = num(newPortion);
  save();
  renderSalesTable();
}

function deleteItem(index) {
  if (!confirm("Delete this item?")) return;
  ensureDate(currentDate);
  data[currentDate].items.splice(index, 1);
  save();
  renderSalesTable();
}

function renderSalesTable() {
  ensureDate(currentDate);
  const tbody = $("salesTable");
  tbody.innerHTML = "";
  const items = data[currentDate].items;
  let totalProfit = 0;
  items.forEach((it, idx) => {
    const profit = (num(it.portionPrice) * num(it.sold)) - num(it.cost);
    totalProfit += profit;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${it.name}</td>
      <td>${num(it.cost)}</td>
      <td>${num(it.portionPrice)}</td>
      <td>${num(it.sold)}</td>
      <td>${profit}</td>
      <td class="actions">
        <button class="btn-plus"  onclick="sellItem(${idx}, 1)">+1</button>
        <button class="btn-minus" onclick="sellItem(${idx}, -1)">-1</button>
        <button class="btn-edit" onclick="editItem(${idx})">✏️</button>
        <button class="btn-del"  onclick="deleteItem(${idx})">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  $("totalProfit").textContent = totalProfit;
}

// ===== Debtors per current date =====
$("debtorForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("debtorName").value.trim();
  const item = $("debtorItem").value.trim();
  const amount = num($("debtorAmount").value);
  const due = $("debtorDue").value;
  if (!name || !item || !amount || !due) return;
  ensureDate(currentDate);
  data[currentDate].debtors.push({ name, item, amount, due, paid: false, createdAt: new Date().toISOString() });
  save();
  renderDebtors();
  e.target.reset();
});

function markPaid(dateKey, idx) {
  if (!confirm("Mark this debtor as PAID?")) return;
  (data[dateKey].debtors[idx] || {}).paid = true;
  save();
  renderDebtors();
  renderDueDebtors();
}

function editDebtor(dateKey, idx) {
  const d = data[dateKey].debtors[idx];
  if (!d) return;
  const newName = prompt("Edit name:", d.name); if (newName === null) return;
  const newItem = prompt("Edit item:", d.item); if (newItem === null) return;
  const newAmt  = prompt("Edit amount (₦):", d.amount); if (newAmt === null) return;
  const newDue  = prompt("Edit due date (YYYY-MM-DD):", d.due); if (newDue === null) return;
  d.name = newName.trim() || d.name;
  d.item = newItem.trim() || d.item;
  d.amount = num(newAmt);
  d.due = newDue || d.due;
  save();
  renderDebtors();
  renderDueDebtors();
}

function deleteDebtor(dateKey, idx) {
  if (!confirm("Delete this debtor?")) return;
  data[dateKey].debtors.splice(idx, 1);
  save();
  renderDebtors();
  renderDueDebtors();
}

function renderDebtors() {
  ensureDate(currentDate);
  const list = $("debtorList");
  list.innerHTML = "";
  data[currentDate].debtors.forEach((d, idx) => {
    const li = document.createElement("li");
    li.className = "item";
    const paidText = d.paid ? "✅ PAID" : "";
    li.innerHTML = `
      <div class="row" style="justify-content:space-between;">
        <div>
          <strong>${d.name}</strong> — ₦${num(d.amount)} for <em>${d.item}</em><br>
          <span class="muted">Due: ${d.due} • Added: ${new Date(d.createdAt).toLocaleString()} ${paidText}</span>
        </div>
        <div>
          ${d.paid ? '' : `<button class="btn-plus" onclick="markPaid('${currentDate}', ${idx})">Mark Paid</button>`}
          <button class="btn-edit" onclick="editDebtor('${currentDate}', ${idx})">✏️</button>
          <button class="btn-del" onclick="deleteDebtor('${currentDate}', ${idx})">🗑️</button>
        </div>
      </div>
    `;
    list.appendChild(li);
  });
}

// ===== Due Debtors (all dates, unpaid only) =====
$("debtorSearch").addEventListener("input", renderDueDebtors);

function collectAllDebtors() {
  const rows = [];
  Object.keys(data).forEach(dateKey => {
    (data[dateKey].debtors || []).forEach((d, idx) => {
      rows.push({ ...d, saleDate: dateKey, index: idx });
    });
  });
  return rows;
}

function renderDueDebtors() {
  const search = $("debtorSearch").value.toLowerCase().trim();
  const container = $("dueDebtorsList");
  container.innerHTML = "";

  const today = todayISO();
  const all = collectAllDebtors()
    .filter(d => !d.paid)
    .filter(d => !search || d.name.toLowerCase().includes(search) || (d.due || "").includes(search))
    .sort((a, b) => new Date(a.due) - new Date(b.due));

  all.forEach(d => {
    let badgeClass = "future", badgeText = "🟢 Future";
    if (d.due < today) { badgeClass = "overdue"; badgeText = "🔴 Overdue"; }
    else if (d.due === today) { badgeClass = "today"; badgeText = "🟠 Due Today"; }
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div class="row" style="justify-content:space-between;">
        <div>
          <strong>${d.name}</strong> — ₦${num(d.amount)} for <em>${d.item}</em><br>
          <span class="muted">Recorded on: ${d.saleDate}</span>
        </div>
        <span class="badge ${badgeClass}">${badgeText}</span>
      </div>
      <div class="row" style="justify-content:space-between; margin-top:6px;">
        <span class="muted">Due: ${d.due}</span>
        <div>
          <button class="btn-plus" onclick="markPaid('${d.saleDate}', ${d.index})">Mark Paid</button>
          <button class="btn-edit" onclick="editDebtor('${d.saleDate}', ${d.index})">✏️</button>
          <button class="btn-del" onclick="deleteDebtor('${d.saleDate}', ${d.index})">🗑️</button>
        </div>
      </div>
    `;
    container.appendChild(div);
  });

  if (all.length === 0) {
    const empty = document.createElement("div");
    empty.className = "item";
    empty.textContent = "No matching unpaid debtors.";
    container.appendChild(empty);
  }
}

// ===== Backup / Restore =====
$("backupBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kayan_miya_backup_${todayISO()}.json`; a.click();
  URL.revokeObjectURL(url);
});

$("restoreBtn").addEventListener("click", () => {
  const input = document.createElement("input");
  input.type = "file"; input.accept = "application/json";
  input.onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed && typeof parsed === "object") {
          data = parsed; save();
          setCurrentDate(currentDate); renderDueDebtors();
          alert("Restore successful ✅");
        } else { alert("Invalid file."); }
      } catch { alert("Could not read file."); }
    };
    reader.readAsText(file);
  };
  input.click();
});

// ===== Install prompt (show button when available) =====
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById('installBtn');
  btn.style.display = 'inline-block';
  btn.onclick = async () => {
    btn.style.display = 'none';
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  };
});

// ===== Boot =====
setCurrentDate(currentDate);
