// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBtGuHs7BrPi8mgTkOpLM4RQtzfKDuFnt4",
  authDomain: "mercado-casa-22e04.firebaseapp.com",
  databaseURL: "https://mercado-casa-22e04-default-rtdb.firebaseio.com",
  projectId: "mercado-casa-22e04",
  storageBucket: "mercado-casa-22e04.firebasestorage.app",
  messagingSenderId: "326451771466",
  appId: "1:326451771466:web:3dad304b6f65819a950eb3"
};

// Initialize Firebase & Firestore
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const productsCol = collection(db, "products");
const historyCol = collection(db, "history");

const STORAGE_KEY = "miListaComprasCasa_v1";

const categoryInfo = {
  "Mercado y despensa": "🛒",
  "Frutas y verduras": "🥑",
  "Carnes, pollo y pescado": "🥩",
  "Lácteos y huevos": "🥛",
  "Panadería y cereales": "🍞",
  "Bebidas": "🧃",
  "Aseo del hogar": "🧹",
  "Cuidado personal": "🧴",
  "Ropa y lavandería": "👕",
  "Botiquín y salud": "🩹",
  "Cocina y utensilios": "🍳",
  "Mascotas": "🐾",
  "Mantenimiento y herramientas": "🛠️",
  "Papelería y otros": "📦"
};

// Navegación por pestañas
const tabButtons = document.querySelectorAll(".tab-btn[data-tab]");
const currentView = document.getElementById("currentView");
const historyView = document.getElementById("historyView");
const tabCurrentCount = document.getElementById("tabCurrentCount");
const tabHistoryCount = document.getElementById("tabHistoryCount");

// Elementos del formulario principal
const form = document.getElementById("productForm");
const nameInput = document.getElementById("productName");
const categoryInput = document.getElementById("productCategory");
const quantityInput = document.getElementById("productQuantity");
const priceInput = document.getElementById("productPrice");
const purchaseDateInput = document.getElementById("purchaseDate");
const priorityInput = document.getElementById("productPriority");
const notesInput = document.getElementById("productNotes");
const syncBadge = document.getElementById("syncBadge");

// Elementos de la lista actual
const productList = document.getElementById("productList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const categoryChips = document.getElementById("categoryChips");
const finishTripBanner = document.getElementById("finishTripBanner");
const finishTripText = document.getElementById("finishTripText");
const bannerArchiveBtn = document.getElementById("bannerArchiveBtn");
const archiveMarketBtn = document.getElementById("archiveMarketBtn");
const toast = document.getElementById("toast");

// Elementos del modal de edición
const editModal = document.getElementById("editModal");
const modalBackdrop = document.getElementById("modalBackdrop");
const closeEditModalBtn = document.getElementById("closeEditModalBtn");
const cancelEditModalBtn = document.getElementById("cancelEditModalBtn");
const editProductForm = document.getElementById("editProductForm");
const editProductId = document.getElementById("editProductId");
const editProductName = document.getElementById("editProductName");
const editProductCategory = document.getElementById("editProductCategory");
const editProductQuantity = document.getElementById("editProductQuantity");
const editProductPrice = document.getElementById("editProductPrice");
const editProductPriority = document.getElementById("editProductPriority");
const editPurchaseDate = document.getElementById("editPurchaseDate");
const editProductNotes = document.getElementById("editProductNotes");
const saveEditBtn = document.getElementById("saveEditBtn");

// Elementos de la vista Historial
const historyTotalSpentEl = document.getElementById("historyTotalSpent");
const historyCountEl = document.getElementById("historyCount");
const historyAverageSpentEl = document.getElementById("historyAverageSpent");
const historyVisibleCountEl = document.getElementById("historyVisibleCount");
const historySearchInput = document.getElementById("historySearchInput");
const historyListEl = document.getElementById("historyList");
const historyEmptyStateEl = document.getElementById("historyEmptyState");

// Elementos del modal Guardar en Historial
const archiveModal = document.getElementById("archiveModal");
const closeArchiveModalBtn = document.getElementById("closeArchiveModalBtn");
const cancelArchiveModalBtn = document.getElementById("cancelArchiveModalBtn");
const archiveForm = document.getElementById("archiveForm");
const archiveTitleInput = document.getElementById("archiveTitle");
const archiveDateInput = document.getElementById("archiveDate");
const archiveBoughtCountEl = document.getElementById("archiveBoughtCount");
const archiveAllCountEl = document.getElementById("archiveAllCount");
const archiveSummaryCountEl = document.getElementById("archiveSummaryCount");
const archiveSummaryTotalEl = document.getElementById("archiveSummaryTotal");
const confirmArchiveBtn = document.getElementById("confirmArchiveBtn");

// Elementos del modal Reutilizar Quincena
const reuseModal = document.getElementById("reuseModal");
const closeReuseModalBtn = document.getElementById("closeReuseModalBtn");
const cancelReuseModalBtn = document.getElementById("cancelReuseModalBtn");
const reuseModalSubtitle = document.getElementById("reuseModalSubtitle");
const reuseSearchInput = document.getElementById("reuseSearchInput");
const reuseSelectAllBtn = document.getElementById("reuseSelectAllBtn");
const reuseSelectNoneBtn = document.getElementById("reuseSelectNoneBtn");
const reuseItemsList = document.getElementById("reuseItemsList");
const reuseReplaceCheckbox = document.getElementById("reuseReplaceCheckbox");
const reuseSelectedSummary = document.getElementById("reuseSelectedSummary");
const confirmReuseBtn = document.getElementById("confirmReuseBtn");

let products = [];
let historyEntries = [];
let activeCategory = "all";
let toastTimer;
let isFirstSnapshot = true;
let expandedHistoryIds = new Set();
let hasInitializedHistoryExpansion = false;
let reuseDraftItems = [];

function parseCopPrice(value) {
  return Math.max(0, Number(String(value ?? "").replace(/\D/g, "")) || 0);
}

function formatCopDots(value) {
  const num = Number(value) || 0;
  return num > 0 ? String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
}

function attachPriceFormatter(inputElement) {
  if (!inputElement) return;
  inputElement.addEventListener("input", () => {
    const digits = inputElement.value.replace(/\D/g, "");
    inputElement.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  });
}

attachPriceFormatter(priceInput);
attachPriceFormatter(editProductPrice);

function setSyncStatus(status, text) {
  if (!syncBadge) return;
  syncBadge.className = `sync-badge ${status}`;
  syncBadge.innerHTML = text;
}

function loadLocalProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function money(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function formatDate(date) {
  if (!date) return "";
  return String(date).split("-").reverse().join("/");
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function suggestQuincenaTitle() {
  const now = new Date();
  const quincena = now.getDate() <= 15 ? "1ª Quincena" : "2ª Quincena";
  const monthName = now.toLocaleDateString("es-CO", { month: "long" });
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);
  return `${quincena} ${capitalizedMonth} ${now.getFullYear()}`;
}

function itemSubtotal(item) {
  return (Number(item.price) || 0) * (Number(item.quantity) || 1);
}

function computeTotalSpent(items) {
  return (items || []).reduce((sum, item) => sum + itemSubtotal(item), 0);
}

/** Execute batched Firestore writes safely in chunks under the 500-op limit. */
async function commitBatchOps(operations) {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    operations.slice(i, i + CHUNK_SIZE).forEach(op => op(batch));
    await batch.commit();
  }
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function switchTab(tabName) {
  const isCurrent = tabName === "current";
  tabButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  currentView.hidden = !isCurrent;
  historyView.hidden = isCurrent;
}

tabButtons.forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

function openModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.add("show");
  document.body.style.overflow = "hidden";
}

function closeModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove("show");
  if (!document.querySelector(".modal.show")) {
    document.body.style.overflow = "";
  }
}

function renderChips() {
  const categories = [...new Set(products.map(p => p.category))];

  categoryChips.innerHTML = `
    <button class="chip ${activeCategory === "all" ? "active" : ""}"
      data-category="all" type="button">
      Todos (${products.length})
    </button>
  `;

  categories.forEach(category => {
    const count = products.filter(p => p.category === category).length;

    categoryChips.insertAdjacentHTML("beforeend", `
      <button class="chip ${activeCategory === category ? "active" : ""}"
        data-category="${escapeHTML(category)}" type="button">
        ${categoryInfo[category] || "📦"}
        ${escapeHTML(category)} (${count})
      </button>
    `);
  });
}

function filteredProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const status = statusFilter.value;

  return products.filter(product => {
    const searchableText = [
      product.name,
      product.category,
      product.notes
    ].join(" ").toLocaleLowerCase("es");

    const matchesSearch = searchableText.includes(query);

    const matchesCategory =
      activeCategory === "all" || product.category === activeCategory;

    const matchesStatus =
      status === "all" ||
      (status === "bought" ? product.bought : !product.bought);

    return matchesSearch && matchesCategory && matchesStatus;
  }).sort((a, b) =>
    Number(a.bought) - Number(b.bought) ||
    (b.priority === "Urgente") - (a.priority === "Urgente") ||
    a.name.localeCompare(b.name, "es")
  );
}

function renderProducts() {
  renderChips();

  const visible = filteredProducts();

  productList.innerHTML = visible.map(product => {
    const total = itemSubtotal(product);

    return `
      <article class="product-row ${product.bought ? "is-bought" : ""}">

        <input
          class="check-button"
          type="checkbox"
          aria-label="Marcar ${escapeHTML(product.name)} como comprado"
          data-action="toggle"
          data-id="${product.id}"
          ${product.bought ? "checked" : ""}
        >

        <div class="product-main" data-action="edit" data-id="${product.id}" title="Clic para editar este producto">
          <div class="product-title-line">
            <span class="product-name">${escapeHTML(product.name)}</span>
            ${
              product.priority === "Urgente"
                ? '<span class="priority-tag urgent">● Urgente</span>'
                : ""
            }
          </div>

          <div class="product-meta">
            <span class="category-tag">
              ${categoryInfo[product.category] || "📦"}
              ${escapeHTML(product.category)}
            </span>

            <span>Cantidad: ${Number(product.quantity) || 1}</span>

            ${
              product.priority === "Baja"
                ? '<span class="priority-tag">Prioridad baja</span>'
                : ""
            }

            <span class="purchase-date">
              📅 ${
                product.purchaseDate
                  ? "Compra: " + formatDate(product.purchaseDate)
                  : "Sin fecha definida"
              }
            </span>
          </div>

          ${
            product.notes
              ? `<div class="product-note">Nota: ${escapeHTML(product.notes)}</div>`
              : ""
          }
        </div>

        <div class="product-right">
          <div class="product-price">
            ${Number(product.price) > 0 ? money(total) : "Sin precio"}
            <small>
              ${
                Number(product.price) > 0
                  ? money(product.price) + " c/u"
                  : "Agrega un precio"
              }
            </small>
          </div>

          <div class="product-actions">
            <button
              class="btn-edit"
              type="button"
              data-action="edit"
              data-id="${product.id}"
              aria-label="Editar ${escapeHTML(product.name)}"
              title="Editar este producto"
            >✏️ Editar</button>

            <button
              class="btn-delete"
              type="button"
              data-action="delete"
              data-id="${product.id}"
              aria-label="Eliminar ${escapeHTML(product.name)}"
              title="Eliminar producto"
            >✕</button>
          </div>
        </div>

      </article>
    `;
  }).join("");

  const total = products.length;
  const boughtList = products.filter(p => p.bought);
  const bought = boughtList.length;
  const boughtSpent = computeTotalSpent(boughtList);
  const estimated = computeTotalSpent(products);

  document.getElementById("totalItems").textContent = total;
  document.getElementById("boughtItems").textContent = bought;
  document.getElementById("boughtTotal").textContent = money(boughtSpent);
  document.getElementById("estimatedTotal").textContent = money(estimated);
  document.getElementById("visibleCount").textContent = visible.length;
  tabCurrentCount.textContent = total;

  const percent = total ? Math.round((bought / total) * 100) : 0;

  document.getElementById("progressLabel").textContent =
    `${percent}% completado`;
  document.getElementById("progressBar").style.width = `${percent}%`;

  document.getElementById("pendingSummary").textContent =
    total - bought === 0
      ? (total
          ? "¡Terminaste todas las compras! 🎉"
          : "No hay productos pendientes")
      : `${total - bought} producto(s) pendiente(s)`;

  finishTripBanner.hidden = bought === 0;
  if (bought > 0) {
    finishTripText.textContent =
      `Llevas ${bought} producto(s) comprado(s) por ${money(boughtSpent)}.`;
  }

  archiveMarketBtn.disabled = total === 0;

  emptyState.classList.toggle("show", visible.length === 0);

  if (visible.length === 0) {
    emptyState.querySelector("h3").textContent =
      products.length
        ? "No encontramos productos"
        : "Tu lista está esperando";

    emptyState.querySelector("p").textContent =
      products.length
        ? "Prueba otro término o cambia los filtros."
        : "Agrega tu primer producto o pasa productos desde el historial de tus quincenas anteriores.";
  }
}

function renderHistory() {
  const totalSpentAll = historyEntries.reduce(
    (sum, entry) => sum + (Number(entry.totalSpent) || computeTotalSpent(entry.items)),
    0
  );
  const count = historyEntries.length;
  const averageSpent = count ? totalSpentAll / count : 0;

  historyTotalSpentEl.textContent = money(totalSpentAll);
  historyCountEl.textContent = count;
  historyAverageSpentEl.textContent = money(averageSpent);
  tabHistoryCount.textContent = count;

  const query = historySearchInput.value.trim().toLocaleLowerCase("es");
  const visibleHistory = historyEntries.filter(entry => {
    if (!query) return true;
    const itemTexts = (entry.items || [])
      .map(i => `${i.name || ""} ${i.category || ""} ${i.notes || ""}`)
      .join(" ");
    const searchable = `${entry.title || ""} ${formatDate(entry.marketDate)} ${itemTexts}`
      .toLocaleLowerCase("es");
    return searchable.includes(query);
  });

  historyVisibleCountEl.textContent = visibleHistory.length;
  historyEmptyStateEl.classList.toggle("show", visibleHistory.length === 0);

  if (visibleHistory.length === 0) {
    historyEmptyStateEl.querySelector("h3").textContent = historyEntries.length
      ? "Sin coincidencias en el historial"
      : "Aún no tienes mercados guardados";
    historyEmptyStateEl.querySelector("p").innerHTML = historyEntries.length
      ? "Intenta buscar con otro nombre de producto o quincena."
      : 'Cuando marques productos como comprados en tu lista actual, pulsa <strong>"Guardar en historial"</strong> para llevar el control de tu gasto y poder reutilizar tus quincenas.';
  }

  historyListEl.innerHTML = visibleHistory.map(entry => {
    const items = Array.isArray(entry.items) ? entry.items : [];
    const entryTotal = Number(entry.totalSpent) || computeTotalSpent(items);
    const isExpanded = expandedHistoryIds.has(entry.id);
    const dateLabel = entry.marketDate
      ? formatDate(entry.marketDate)
      : (entry.closedAt ? new Date(entry.closedAt).toLocaleDateString("es-CO") : "");

    return `
      <article class="history-card">
        <div class="history-card-header">
          <div>
            <h3 class="history-card-title">${escapeHTML(entry.title || "Mercado guardado")}</h3>
            <div class="history-card-meta">
              ${dateLabel ? `<span>📅 ${escapeHTML(dateLabel)}</span>` : ""}
              <span>•</span>
              <span>🧺 ${items.length} producto(s)</span>
            </div>
          </div>

          <div class="history-card-right">
            <div class="history-total-pill">
              <span>Total gastado</span>
              <strong>${money(entryTotal)}</strong>
            </div>

            <div class="history-card-actions">
              <button
                class="button button-primary"
                type="button"
                data-action="reuse-history"
                data-id="${entry.id}"
              >🔄 Pasar a nueva quincena</button>
              <button
                class="button button-outline"
                type="button"
                data-action="toggle-history"
                data-id="${entry.id}"
              >${isExpanded ? "▲ Ocultar" : "👁️ Ver detalle"}</button>
              <button
                class="btn-delete"
                type="button"
                data-action="delete-history"
                data-id="${entry.id}"
                title="Eliminar este registro del historial"
                aria-label="Eliminar registro"
              >✕</button>
            </div>
          </div>
        </div>

        <div class="history-items-wrap" ${isExpanded ? "" : "hidden"}>
          <div class="history-items-grid">
            ${items.map(item => {
              const subtotal = itemSubtotal(item);
              const qty = Number(item.quantity) || 1;
              return `
                <div class="history-item-chip">
                  <div class="history-item-info">
                    <strong title="${escapeHTML(item.name)}">
                      ${categoryInfo[item.category] || "📦"} ${escapeHTML(item.name)}
                    </strong>
                    <span>
                      Cant: ${qty}${Number(item.price) > 0 ? ` • ${money(item.price)} c/u` : ""}
                    </span>
                  </div>
                  <div class="history-item-price">
                    ${Number(item.price) > 0 ? money(subtotal) : "—"}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

// Suscripción en tiempo real a Cloud Firestore (Lista actual)
setSyncStatus("connecting", "☁️ Conectando...");

onSnapshot(productsCol, async (snapshot) => {
  setSyncStatus("connected", "☁️ Sincronizado");

  const cloudItems = snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));

  // Migración automática inicial si Firestore está vacío y había datos en localStorage
  if (isFirstSnapshot && snapshot.empty) {
    const localItems = loadLocalProducts();
    if (localItems.length > 0) {
      notify("Migrando datos locales a Firebase...");
      try {
        await commitBatchOps(localItems.map(item => batch => {
          batch.set(doc(productsCol), {
            name: item.name || "",
            category: item.category || "Mercado y despensa",
            quantity: Number(item.quantity) || 1,
            price: Number(item.price) || 0,
            priority: item.priority || "Normal",
            purchaseDate: item.purchaseDate || "",
            notes: item.notes || "",
            bought: Boolean(item.bought),
            createdAt: item.createdAt || new Date().toISOString()
          });
        }));
        localStorage.removeItem(STORAGE_KEY);
        notify("Datos migrados exitosamente a Firebase");
        isFirstSnapshot = false;
        return;
      } catch (err) {
        console.warn("Fallo en la migración:", err);
      }
    }
  }

  isFirstSnapshot = false;
  products = cloudItems;
  renderProducts();
}, (error) => {
  console.error("Error al sincronizar con Firestore:", error);
  setSyncStatus("error", "⚠️ Error de conexión");
  notify("Error al conectar con la base de datos");
});

// Suscripción en tiempo real al Historial de mercados
onSnapshot(historyCol, (snapshot) => {
  const entries = snapshot.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  })).sort((a, b) => {
    const dateCompare = String(b.marketDate || "").localeCompare(String(a.marketDate || ""));
    if (dateCompare !== 0) return dateCompare;
    return String(b.closedAt || "").localeCompare(String(a.closedAt || ""));
  });

  if (!hasInitializedHistoryExpansion && entries.length > 0) {
    expandedHistoryIds.add(entries[0].id);
    hasInitializedHistoryExpansion = true;
  }

  historyEntries = entries;
  renderHistory();
}, (error) => {
  console.error("Error al sincronizar historial:", error);
  notify("Error al cargar el historial");
});

// Agregar nuevo producto
form.addEventListener("submit", async event => {
  event.preventDefault();

  const name = nameInput.value.trim();

  if (!name) {
    nameInput.focus();
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  const product = {
    name: name,
    category: categoryInput.value,
    quantity: Math.max(1, Number(quantityInput.value) || 1),
    price: parseCopPrice(priceInput.value),
    priority: priorityInput.value,
    purchaseDate: purchaseDateInput.value,
    notes: notesInput.value.trim(),
    bought: false,
    createdAt: new Date().toISOString()
  };

  try {
    await addDoc(productsCol, product);

    activeCategory = "all";

    form.reset();
    purchaseDateInput.value = "";
    quantityInput.value = 1;
    categoryInput.value = "Mercado y despensa";
    priorityInput.value = "Normal";

    nameInput.focus();
    notify("Producto guardado en Firebase");
  } catch (error) {
    console.error("Error al agregar producto:", error);
    notify("Error al guardar: " + error.message);
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

// Modal de edición
function openEditModal(product) {
  editProductId.value = product.id;
  editProductName.value = product.name || "";
  editProductCategory.value = product.category || "Mercado y despensa";
  editProductQuantity.value = product.quantity || 1;
  editProductPrice.value = formatCopDots(product.price);
  editProductPriority.value = product.priority || "Normal";
  editPurchaseDate.value = product.purchaseDate || "";
  editProductNotes.value = product.notes || "";

  openModal(editModal);
  setTimeout(() => editProductName.focus(), 120);
}

if (closeEditModalBtn) closeEditModalBtn.addEventListener("click", () => closeModal(editModal));
if (cancelEditModalBtn) cancelEditModalBtn.addEventListener("click", () => closeModal(editModal));
if (modalBackdrop) modalBackdrop.addEventListener("click", () => closeModal(editModal));

if (editProductForm) {
  editProductForm.addEventListener("submit", async event => {
    event.preventDefault();

    const id = editProductId.value;
    const name = editProductName.value.trim();

    if (!id || !name) return;

    if (saveEditBtn) saveEditBtn.disabled = true;

    try {
      const updatedData = {
        name: name,
        category: editProductCategory.value,
        quantity: Math.max(1, Number(editProductQuantity.value) || 1),
        price: parseCopPrice(editProductPrice.value),
        priority: editProductPriority.value,
        purchaseDate: editPurchaseDate.value,
        notes: editProductNotes.value.trim()
      };

      await updateDoc(doc(db, "products", id), updatedData);
      closeModal(editModal);
      notify(`Se actualizó "${name}"`);
    } catch (error) {
      console.error("Error al actualizar producto:", error);
      notify("Error al actualizar: " + error.message);
    } finally {
      if (saveEditBtn) saveEditBtn.disabled = false;
    }
  });
}

// Modal Guardar en Historial
function getSelectedArchiveItems() {
  const scopeRadio = archiveForm.querySelector('input[name="archiveScope"]:checked');
  const scope = scopeRadio ? scopeRadio.value : "bought";
  return scope === "bought" ? products.filter(p => p.bought) : [...products];
}

function updateArchiveSummary() {
  const items = getSelectedArchiveItems();
  archiveSummaryCountEl.textContent = items.length;
  archiveSummaryTotalEl.textContent = money(computeTotalSpent(items));
  confirmArchiveBtn.disabled = items.length === 0;
}

function openArchiveModal() {
  if (!products.length) {
    notify("Tu lista actual está vacía");
    return;
  }

  const boughtCount = products.filter(p => p.bought).length;
  archiveTitleInput.value = suggestQuincenaTitle();
  archiveDateInput.value = todayISO();
  archiveBoughtCountEl.textContent = boughtCount;
  archiveAllCountEl.textContent = products.length;

  const boughtRadio = archiveForm.querySelector('input[name="archiveScope"][value="bought"]');
  const allRadio = archiveForm.querySelector('input[name="archiveScope"][value="all"]');

  boughtRadio.disabled = boughtCount === 0;
  if (boughtCount > 0) {
    boughtRadio.checked = true;
  } else {
    allRadio.checked = true;
  }

  const removeRadio = archiveForm.querySelector('input[name="afterArchiveAction"][value="remove"]');
  if (removeRadio) removeRadio.checked = true;

  updateArchiveSummary();
  openModal(archiveModal);
  setTimeout(() => archiveTitleInput.focus(), 120);
}

archiveMarketBtn.addEventListener("click", openArchiveModal);
bannerArchiveBtn.addEventListener("click", openArchiveModal);
closeArchiveModalBtn.addEventListener("click", () => closeModal(archiveModal));
cancelArchiveModalBtn.addEventListener("click", () => closeModal(archiveModal));

archiveForm.querySelectorAll('input[name="archiveScope"]').forEach(radio => {
  radio.addEventListener("change", updateArchiveSummary);
});

archiveForm.addEventListener("submit", async event => {
  event.preventDefault();

  const itemsToSave = getSelectedArchiveItems();
  if (!itemsToSave.length) {
    notify("No hay productos seleccionados para guardar");
    return;
  }

  const title = archiveTitleInput.value.trim() || suggestQuincenaTitle();
  const marketDate = archiveDateInput.value || todayISO();
  const afterRadio = archiveForm.querySelector('input[name="afterArchiveAction"]:checked');
  const afterAction = afterRadio ? afterRadio.value : "remove";

  confirmArchiveBtn.disabled = true;

  const cleanItems = itemsToSave.map(item => ({
    name: item.name || "",
    category: item.category || "Mercado y despensa",
    quantity: Number(item.quantity) || 1,
    price: Number(item.price) || 0,
    priority: item.priority || "Normal",
    purchaseDate: item.purchaseDate || marketDate,
    notes: item.notes || "",
    bought: true
  }));

  try {
    const newDocRef = await addDoc(historyCol, {
      title,
      marketDate,
      closedAt: new Date().toISOString(),
      totalSpent: computeTotalSpent(cleanItems),
      itemsCount: cleanItems.length,
      items: cleanItems
    });

    if (afterAction === "remove") {
      await commitBatchOps(itemsToSave.map(item => batch => {
        batch.delete(doc(db, "products", item.id));
      }));
    } else if (afterAction === "reset") {
      await commitBatchOps(itemsToSave.map(item => batch => {
        batch.update(doc(db, "products", item.id), { bought: false });
      }));
    }

    expandedHistoryIds.add(newDocRef.id);
    closeModal(archiveModal);

    if (afterAction === "reset") {
      notify("Guardado en historial y lista lista para nueva quincena");
    } else {
      switchTab("history");
      notify(`"${title}" guardado en tu historial`);
    }
  } catch (error) {
    console.error("Error al guardar en historial:", error);
    notify("Error al guardar historial: " + error.message);
  } finally {
    confirmArchiveBtn.disabled = false;
  }
});

// Modal Reutilizar Quincena
function updateReuseSummary() {
  const selectedCount = reuseDraftItems.filter(i => i.selected).length;
  reuseSelectedSummary.textContent = `${selectedCount} producto(s) seleccionado(s)`;
  confirmReuseBtn.disabled = selectedCount === 0;
}

function renderReuseItems() {
  const query = reuseSearchInput.value.trim().toLocaleLowerCase("es");
  const currentNames = new Set(
    products.map(p => String(p.name || "").trim().toLocaleLowerCase("es"))
  );

  const visibleDrafts = reuseDraftItems.filter(item => {
    if (!query) return true;
    const text = `${item.name} ${item.category} ${item.notes || ""}`.toLocaleLowerCase("es");
    return text.includes(query);
  });

  reuseItemsList.innerHTML = visibleDrafts.map(item => {
    const alreadyExists = currentNames.has(
      String(item.name || "").trim().toLocaleLowerCase("es")
    );

    return `
      <div class="reuse-item-row ${item.selected ? "" : "unchecked"}" data-draft-index="${item.draftIndex}">
        <input
          class="check-button"
          type="checkbox"
          data-reuse-action="toggle"
          ${item.selected ? "checked" : ""}
          aria-label="Incluir ${escapeHTML(item.name)}"
        >

        <div class="reuse-item-main">
          <div class="reuse-item-name">
            <span>${categoryInfo[item.category] || "📦"} ${escapeHTML(item.name)}</span>
            ${alreadyExists ? '<span class="already-tag">Ya en lista</span>' : ""}
          </div>
          <div class="reuse-item-sub">
            ${escapeHTML(item.category)}${item.notes ? ` • Nota: ${escapeHTML(item.notes)}` : ""}
          </div>
        </div>

        <div class="reuse-field-wrap">
          <label>Cantidad</label>
          <input
            type="number"
            min="1"
            value="${item.quantity}"
            data-reuse-action="quantity"
          >
        </div>

        <div class="reuse-field-wrap">
          <label>Precio c/u</label>
          <input
            type="text"
            inputmode="numeric"
            placeholder="0"
            value="${formatCopDots(item.price)}"
            data-reuse-action="price"
          >
        </div>
      </div>
    `;
  }).join("");

  updateReuseSummary();
}

function openReuseModal(entry) {
  const items = Array.isArray(entry.items) ? entry.items : [];
  reuseDraftItems = items.map((item, index) => ({
    draftIndex: index,
    selected: true,
    name: item.name || "",
    category: item.category || "Mercado y despensa",
    quantity: Math.max(1, Number(item.quantity) || 1),
    price: Number(item.price) || 0,
    priority: item.priority || "Normal",
    notes: item.notes || ""
  }));

  reuseModalSubtitle.textContent =
    `${entry.title || "Mercado"} (${items.length} productos) — Desmarca lo que no necesites o ajusta cantidades.`;
  reuseSearchInput.value = "";
  reuseReplaceCheckbox.checked = false;

  renderReuseItems();
  openModal(reuseModal);
}

closeReuseModalBtn.addEventListener("click", () => closeModal(reuseModal));
cancelReuseModalBtn.addEventListener("click", () => closeModal(reuseModal));
reuseSearchInput.addEventListener("input", renderReuseItems);

reuseItemsList.addEventListener("change", event => {
  const row = event.target.closest(".reuse-item-row");
  if (!row) return;
  const idx = Number(row.dataset.draftIndex);
  const draft = reuseDraftItems[idx];
  if (!draft) return;

  const action = event.target.dataset.reuseAction;
  if (action === "toggle") {
    draft.selected = event.target.checked;
    row.classList.toggle("unchecked", !draft.selected);
    updateReuseSummary();
  } else if (action === "quantity") {
    draft.quantity = Math.max(1, Number(event.target.value) || 1);
    event.target.value = draft.quantity;
  }
});

reuseItemsList.addEventListener("input", event => {
  if (event.target.dataset.reuseAction !== "price") return;
  const row = event.target.closest(".reuse-item-row");
  if (!row) return;
  const idx = Number(row.dataset.draftIndex);
  const draft = reuseDraftItems[idx];
  if (!draft) return;

  const digits = event.target.value.replace(/\D/g, "");
  event.target.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  draft.price = parseCopPrice(digits);
});

function setReuseSelectionForVisible(selected) {
  const query = reuseSearchInput.value.trim().toLocaleLowerCase("es");
  reuseDraftItems.forEach(item => {
    const text = `${item.name} ${item.category} ${item.notes || ""}`.toLocaleLowerCase("es");
    if (!query || text.includes(query)) {
      item.selected = selected;
    }
  });
  renderReuseItems();
}

reuseSelectAllBtn.addEventListener("click", () => setReuseSelectionForVisible(true));
reuseSelectNoneBtn.addEventListener("click", () => setReuseSelectionForVisible(false));

confirmReuseBtn.addEventListener("click", async () => {
  const selectedItems = reuseDraftItems.filter(i => i.selected);
  if (!selectedItems.length) {
    notify("Selecciona al menos un producto");
    return;
  }

  if (reuseReplaceCheckbox.checked && products.length > 0) {
    const ok = confirm(
      "Se eliminarán los productos de tu lista actual y se cargarán los seleccionados de la quincena pasada. ¿Continuar?"
    );
    if (!ok) return;
  }

  confirmReuseBtn.disabled = true;

  try {
    const ops = [];
    if (reuseReplaceCheckbox.checked) {
      products.forEach(p => {
        ops.push(batch => batch.delete(doc(db, "products", p.id)));
      });
    }

    const nowIso = new Date().toISOString();
    selectedItems.forEach(item => {
      ops.push(batch => {
        batch.set(doc(productsCol), {
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          price: item.price,
          priority: item.priority,
          purchaseDate: "",
          notes: item.notes,
          bought: false,
          createdAt: nowIso
        });
      });
    });

    await commitBatchOps(ops);
    activeCategory = "all";
    closeModal(reuseModal);
    switchTab("current");
    notify(`Se pasaron ${selectedItems.length} producto(s) a tu lista`);
  } catch (error) {
    console.error("Error al pasar productos:", error);
    notify("Error al pasar productos: " + error.message);
  } finally {
    confirmReuseBtn.disabled = false;
  }
});

// Cierre genérico por backdrop y Escape
document.querySelectorAll("[data-close-modal]").forEach(backdrop => {
  backdrop.addEventListener("click", () => {
    closeModal(document.getElementById(backdrop.dataset.closeModal));
  });
});

window.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".modal.show").forEach(modalEl => closeModal(modalEl));
});

// Marcar como comprado
productList.addEventListener("change", async event => {
  const target = event.target;

  if (target.dataset.action !== "toggle") return;

  const docId = target.dataset.id;
  const isBought = target.checked;

  try {
    await updateDoc(doc(db, "products", docId), {
      bought: isBought
    });

    notify(
      isBought
        ? "¡Producto marcado como comprado!"
        : "Producto devuelto a pendientes"
    );
  } catch (error) {
    console.error("Error al actualizar estado:", error);
    target.checked = !isBought;
    notify("Error al actualizar: " + error.message);
  }
});

// Delegación de clics: Editar o Eliminar en lista actual
productList.addEventListener("click", async event => {
  const editTrigger = event.target.closest("[data-action='edit']");
  if (editTrigger) {
    const product = products.find(item => item.id === editTrigger.dataset.id);
    if (product) {
      openEditModal(product);
    }
    return;
  }

  const deleteBtn = event.target.closest("button[data-action='delete']");
  if (deleteBtn) {
    const docId = deleteBtn.dataset.id;
    const product = products.find(item => item.id === docId);

    try {
      await deleteDoc(doc(db, "products", docId));
      notify(`Se eliminó "${product ? product.name : "producto"}"`);
    } catch (error) {
      console.error("Error al eliminar:", error);
      notify("Error al eliminar: " + error.message);
    }
  }
});

// Delegación de clics en Historial de mercados
historyListEl.addEventListener("click", async event => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id } = btn.dataset;
  const entry = historyEntries.find(item => item.id === id);
  if (!entry) return;

  if (action === "toggle-history") {
    if (expandedHistoryIds.has(id)) {
      expandedHistoryIds.delete(id);
    } else {
      expandedHistoryIds.add(id);
    }
    renderHistory();
  } else if (action === "reuse-history") {
    openReuseModal(entry);
  } else if (action === "delete-history") {
    const confirmed = confirm(
      `¿Eliminar "${entry.title}" del historial? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "history", id));
      expandedHistoryIds.delete(id);
      notify("Registro eliminado del historial");
    } catch (error) {
      console.error("Error al eliminar historial:", error);
      notify("Error al eliminar: " + error.message);
    }
  }
});

historySearchInput.addEventListener("input", renderHistory);

categoryChips.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");

  if (!button) return;

  activeCategory = button.dataset.category;
  renderProducts();
});

searchInput.addEventListener("input", renderProducts);
statusFilter.addEventListener("change", renderProducts);

document.getElementById("clearAllBtn").addEventListener("click", async () => {
  if (!products.length) {
    notify("Tu lista ya está vacía");
    return;
  }

  const confirmed = confirm(
    "¿Seguro que quieres borrar todos los productos de la lista actual? " +
    "Esta acción no se puede deshacer."
  );

  if (!confirmed) return;

  try {
    await commitBatchOps(products.map(p => batch => {
      batch.delete(doc(db, "products", p.id));
    }));

    activeCategory = "all";
    notify("Lista vaciada en Firebase");
  } catch (error) {
    console.error("Error al vaciar la lista:", error);
    notify("Error al vaciar lista: " + error.message);
  }
});

document.getElementById("exportBtn").addEventListener("click", () => {
  if (!products.length) {
    notify("Agrega productos antes de exportar");
    return;
  }

  const lines = [
    "MI LISTA DE COMPRAS",
    `Fecha: ${new Date().toLocaleDateString("es-CO")}`,
    ""
  ];

  Object.keys(categoryInfo).forEach(category => {
    const items = products.filter(p => p.category === category);

    if (!items.length) return;

    lines.push(category.toUpperCase());

    items.forEach(product => {
      const total = itemSubtotal(product);

      lines.push(
        `- [${product.bought ? "x" : " "}] ` +
        `${product.name} | ` +
        `Cantidad: ${product.quantity} | ` +
        `Precio unitario: ${
          Number(product.price) ? money(product.price) : "Sin definir"
        } | ` +
        `Total: ${Number(product.price) ? money(total) : "Sin definir"}` +
        `${
          product.purchaseDate
            ? " | Compra: " + formatDate(product.purchaseDate)
            : ""
        }` +
        `${product.notes ? " | Nota: " + product.notes : ""}`
      );
    });

    lines.push("");
  });

  lines.push(`TOTAL ESTIMADO: ${money(computeTotalSpent(products))}`);

  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "mi-lista-de-compras.txt";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);

  notify("Lista exportada correctamente");
});

renderProducts();
renderHistory();
