/* =====================================================
   ERP CRUD Product App — script.js
   شكراً لمنصة Sprix على المجهود العظيم في هذا الكورس.

   الفكرة العامة للملف:
   1) نحمّل المنتجات المحفوظة (لو موجودة) من localStorage أول ما الصفحة تفتح.
   2) كل عملية (إضافة / تعديل / حذف) بترجع تعمل render للجدول من جديد،
      وكمان بتحفظ النسخة المحدثة في localStorage.
   3) بنستخدم event delegation على الـ tbody عشان مانحطش addEventListener
      لكل صف لوحده.
   ===================================================== */

// ===== عناصر الصفحة =====
const productForm   = document.getElementById("productForm");
const nameInput      = document.getElementById("productName");
const priceInput     = document.getElementById("productPrice");
const qtyInput       = document.getElementById("productQty");
const formError      = document.getElementById("formError");

const productsBody   = document.getElementById("productsBody");
const emptyMsg        = document.getElementById("emptyMsg");
const tableCount      = document.getElementById("tableCount");

const statCount       = document.getElementById("statCount");
const statQty         = document.getElementById("statQty");
const statValue       = document.getElementById("statValue");

// اسم المفتاح اللي هنحفظ بيه المنتجات جوه localStorage
const STORAGE_KEY = "sprix_erp_products";

// المصفوفة اللي هتفضل ماسكة كل المنتجات وإحنا شغالين على الصفحة
let products = [];

// رقم بنستخدمه عشان نديله id فريد لكل منتج جديد (مش هيتكرر)
let idCounter = 1;

// ===== تحميل البيانات المحفوظة أول ما الصفحة تفتح =====
function loadProducts() {
  const saved = localStorage.getItem(STORAGE_KEY);

  // لو مفيش حاجة محفوظة قبل كده، نبدأ بمصفوفة فاضية وخلاص
  if (!saved) {
    products = [];
    return;
  }

  try {
    products = JSON.parse(saved);
  } catch (err) {
    // لو حصل خطأ غريب في قراءة البيانات، منسيبش الصفحة تقع
    console.error("حصلت مشكلة في قراءة البيانات المحفوظة:", err);
    products = [];
  }

  // نحسب أكبر id موجود عشان العداد يكمل من بعده ومايتكررش
  const maxId = products.reduce((max, p) => Math.max(max, p.id), 0);
  idCounter = maxId + 1;
}

// حفظ المصفوفة الحالية في localStorage (لازم نحولها لـ JSON الأول)
function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

// ===== إضافة منتج جديد =====
productForm.addEventListener("submit", function (e) {
  e.preventDefault(); // عشان الصفحة متعملش رفريش لوحدها

  const name = nameInput.value.trim();
  const price = parseFloat(priceInput.value);
  const qty = parseInt(qtyInput.value, 10);

  // تحقق بسيط قبل الإضافة
  if (name === "") {
    showFormError("اكتب اسم المنتج الأول");
    return;
  }
  if (isNaN(price) || price < 0) {
    showFormError("السعر لازم يكون رقم صحيح وأكبر من أو يساوي صفر");
    return;
  }
  if (isNaN(qty) || qty < 0) {
    showFormError("الكمية لازم تكون رقم صحيح وأكبر من أو يساوي صفر");
    return;
  }

  hideFormError();

  const newProduct = {
    id: idCounter++,
    name: name,
    price: price,
    qty: qty,
  };

  products.push(newProduct);
  saveProducts();
  renderProducts();

  // نفضي الفورم ونرجع الفوكس لحقل الاسم عشان يكمل يضيف بسرعة
  productForm.reset();
  nameInput.focus();
});

function showFormError(message) {
  formError.textContent = message;
  formError.classList.remove("hidden");
}

function hideFormError() {
  formError.textContent = "";
  formError.classList.add("hidden");
}

// ===== رسم/تحديث الجدول بالكامل من المصفوفة =====
function renderProducts() {
  // نفضي الجدول الأول ونعيد بناءه من جديد، أبسط طريقة تضمن إن العرض متزامن مع البيانات
  productsBody.innerHTML = "";

  products.forEach(function (product) {
    const row = buildProductRow(product);
    productsBody.appendChild(row);
  });

  updateEmptyState();
  updateStats();
}

// بناء صف واحد في الجدول (وضع العرض العادي، مش وضع التعديل)
function buildProductRow(product) {
  const tr = document.createElement("tr");
  tr.dataset.id = product.id;

  const total = product.price * product.qty;

  tr.innerHTML = `
    <td class="col-name product-row__name"></td>
    <td class="col-price"></td>
    <td class="col-qty"></td>
    <td class="col-total"></td>
    <td class="col-actions">
      <div class="row-actions">
        <button type="button" class="icon-btn icon-btn--edit" title="تعديل">✎</button>
        <button type="button" class="icon-btn icon-btn--delete" title="حذف">🗑</button>
      </div>
    </td>
  `;

  // بنحط النصوص بـ textContent بدل ما نكتبها جوه innerHTML مباشرة،
  // عشان لو اسم المنتج فيه رموز HTML متتفسرش غلط
  tr.querySelector(".col-name").textContent = product.name;
  tr.querySelector(".col-price").textContent = formatMoney(product.price);
  tr.querySelector(".col-qty").textContent = product.qty;
  tr.querySelector(".col-total").textContent = formatMoney(total);

  return tr;
}

// ===== كل الأحداث اللي بتحصل جوا الجدول (تعديل / حذف / حفظ / إلغاء) =====
// بنستخدم event delegation على tbody عشان يشتغل حتى مع الصفوف المضافة بعدين
productsBody.addEventListener("click", function (e) {
  const row = e.target.closest("tr");
  if (!row) return;

  const productId = Number(row.dataset.id);

  if (e.target.classList.contains("icon-btn--delete")) {
    deleteProduct(productId);
  }

  if (e.target.classList.contains("icon-btn--edit")) {
    startEditRow(row, productId);
  }

  if (e.target.classList.contains("icon-btn--save")) {
    saveEditRow(row, productId);
  }

  if (e.target.classList.contains("icon-btn--cancel")) {
    renderProducts(); // أبسط طريقة نلغي التعديل: نرجع نرسم الجدول تاني من البيانات الأصلية
  }
});

// حذف منتج من المصفوفة والصفحة
function deleteProduct(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const confirmDelete = confirm(`متأكد إنك عايز تحذف "${product.name}"؟`);
  if (!confirmDelete) return;

  products = products.filter((p) => p.id !== productId);
  saveProducts();
  renderProducts();
}

// تحويل صف معين لوضع التعديل (يظهر حقول بدل النصوص)
function startEditRow(row, productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  row.innerHTML = `
    <td class="col-name">
      <input type="text" class="edit-input edit-name" value="${escapeAttr(product.name)}" />
    </td>
    <td class="col-price">
      <input type="number" min="0" step="0.01" class="edit-input edit-input--number edit-price" value="${product.price}" />
    </td>
    <td class="col-qty">
      <input type="number" min="0" step="1" class="edit-input edit-input--number edit-qty" value="${product.qty}" />
    </td>
    <td class="col-total">—</td>
    <td class="col-actions">
      <div class="row-actions">
        <button type="button" class="icon-btn icon-btn--save" title="حفظ">✔</button>
        <button type="button" class="icon-btn icon-btn--cancel" title="إلغاء">✕</button>
      </div>
    </td>
  `;

  row.querySelector(".edit-name").focus();
}

// حفظ التعديلات اللي المستخدم كتبها في الصف
function saveEditRow(row, productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const newName = row.querySelector(".edit-name").value.trim();
  const newPrice = parseFloat(row.querySelector(".edit-price").value);
  const newQty = parseInt(row.querySelector(".edit-qty").value, 10);

  if (newName === "") {
    alert("اسم المنتج مينفعش يكون فاضي");
    return;
  }
  if (isNaN(newPrice) || newPrice < 0) {
    alert("السعر لازم يكون رقم صحيح");
    return;
  }
  if (isNaN(newQty) || newQty < 0) {
    alert("الكمية لازم تكون رقم صحيح");
    return;
  }

  product.name = newName;
  product.price = newPrice;
  product.qty = newQty;

  saveProducts();
  renderProducts();
}

// عشان القيمة متبوظش الـ HTML لو المستخدم كتب علامات تنصيص جوه الاسم
function escapeAttr(text) {
  return String(text).replace(/"/g, "&quot;");
}

// تنسيق الأرقام كعملة بسيطة (جنيه مصري)
function formatMoney(value) {
  return `${value.toFixed(2)} ج.م`;
}

// ===== إظهار/إخفاء رسالة "مفيش منتجات" =====
function updateEmptyState() {
  if (products.length === 0) {
    emptyMsg.classList.remove("hidden");
  } else {
    emptyMsg.classList.add("hidden");
  }
}

// ===== تحديث شريط الإحصائيات فوق =====
function updateStats() {
  const count = products.length;
  const totalQty = products.reduce((sum, p) => sum + p.qty, 0);
  const totalValue = products.reduce((sum, p) => sum + p.price * p.qty, 0);

  statCount.textContent = count;
  statQty.textContent = totalQty;
  statValue.textContent = formatMoney(totalValue);

  tableCount.textContent = count === 1 ? "منتج واحد" : `${count} منتج`;
}

// ===== أول تشغيل للصفحة =====
loadProducts();
renderProducts();
