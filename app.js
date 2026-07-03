(function () {
  "use strict";

  const STORAGE = {
    catalog: "aerune.catalog.v1",
    cart: "aerune.cart.v1",
    orders: "aerune.orders.v1",
    studio: "aerune.studio.unlocked.v1"
  };

  const app = document.getElementById("app");
  const cartCount = document.getElementById("cartCount");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartDrawerContent = document.getElementById("cartDrawerContent");
  const toastEl = document.getElementById("toast");

  const clone = (value) => JSON.parse(JSON.stringify(value));

  const state = {
    catalog: loadCatalog(),
    cart: loadJson(STORAGE.cart, []),
    orders: loadJson(STORAGE.orders, []),
    adminSelectedId: null,
    lastOrder: null
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : clone(fallback);
    } catch (error) {
      return clone(fallback);
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function loadCatalog() {
    const seed = clone(window.AERUNE_SEED);
    const saved = loadJson(STORAGE.catalog, null);
    if (!saved || !Array.isArray(saved.products) || !Array.isArray(saved.collections)) return seed;
    return saved;
  }

  function saveCatalog() {
    state.catalog.version = new Date().toISOString();
    saveJson(STORAGE.catalog, state.catalog);
  }

  function saveCart() {
    state.cart = state.cart.filter((item) => getProduct(item.id) && item.qty > 0);
    saveJson(STORAGE.cart, state.cart);
    renderCartCount();
    renderCartDrawer();
  }

  function saveOrders() {
    saveJson(STORAGE.orders, state.orders);
  }

  function h(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function money(value) {
    try {
      return new Intl.NumberFormat("en-NP", {
        style: "currency",
        currency: state.catalog.currency || "NPR",
        maximumFractionDigits: 0
      }).format(Number(value || 0));
    } catch (error) {
      return `NPR ${Number(value || 0).toLocaleString("en-US")}`;
    }
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  function getCollection(id) {
    return state.catalog.collections.find((collection) => collection.id === id);
  }

  function getProduct(id) {
    return state.catalog.products.find((product) => product.id === id);
  }

  function publicProducts() {
    return state.catalog.products.filter((product) => product.status === "published");
  }

  function productsForCollection(collectionId, includeDrafts = false) {
    const products = includeDrafts ? state.catalog.products : publicProducts();
    return products.filter((product) => product.collection === collectionId);
  }

  function stateLabel(product) {
    if (!product) return "Unavailable";
    if (product.sellState === "sold_out") return "Sold out";
    if (product.sellState === "preorder") return "Pre-order open";
    if (Number(product.stock) <= 0) return "Sold out";
    return `${Number(product.stock)} in stock`;
  }

  function stateClass(product) {
    if (!product || product.sellState === "sold_out" || (product.sellState !== "preorder" && Number(product.stock) <= 0)) return "soldout";
    if (product.sellState === "preorder") return "preorder";
    return "instock";
  }

  function canBuy(product) {
    if (!product || product.sellState === "sold_out") return false;
    if (product.sellState === "preorder") return true;
    return Number(product.stock) > 0;
  }

  function cartLineItems() {
    return state.cart
      .map((item) => ({ product: getProduct(item.id), qty: Number(item.qty || 0) }))
      .filter((line) => line.product && line.qty > 0);
  }

  function cartTotal() {
    return cartLineItems().reduce((sum, line) => sum + Number(line.product.price || 0) * line.qty, 0);
  }

  function renderCartCount() {
    const count = state.cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
    cartCount.textContent = String(count);
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function setRoute(route) {
    window.location.hash = `#/${route.replace(/^\/+/, "")}`;
  }

  function parseRoute() {
    const raw = window.location.hash.replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    return { name: parts[0] || "home", id: parts[1] || "" };
  }

  function statusTag(product) {
    return `<span class="tag"><i class="stock-dot ${stateClass(product)}"></i>${h(stateLabel(product))}</span>`;
  }

  function renderProductCards(products) {
    if (!products.length) {
      return `<div class="empty-state"><p>No published products here yet. Open Studio to publish a draft or add a new product.</p></div>`;
    }

    return `<div class="grid product-grid">${products.map((product) => `
      <article class="product-card">
        <a class="product-card-media" href="#/product/${h(product.id)}" aria-label="View ${h(product.title)} ${h(product.edition)}">
          <img loading="lazy" src="${h(product.heroImage)}" alt="${h(product.title)} ${h(product.edition)}">
          ${statusTag(product)}
        </a>
        <div class="product-card-body">
          <div>
            <p class="eyebrow">${h(getCollection(product.collection)?.name || product.collection)} ${product.badge ? `| ${h(product.badge)}` : ""}</p>
            <h3>${h(product.title)}</h3>
            <p>${h(product.edition)}</p>
          </div>
          <div class="price-row">
            <strong>${money(product.price)}</strong>
            ${product.compareAt ? `<s>${money(product.compareAt)}</s>` : ""}
          </div>
          <div class="card-actions">
            <a class="mini-button" href="#/product/${h(product.id)}">View details</a>
            <button class="mini-button primary" type="button" data-action="add-cart" data-id="${h(product.id)}" ${canBuy(product) ? "" : "disabled"}>${product.sellState === "preorder" ? "Pre-order" : "Add to cart"}</button>
          </div>
        </div>
      </article>
    `).join("")}</div>`;
  }

  function renderHome() {
    const collections = state.catalog.collections;
    const featured = publicProducts().slice(0, 8);

    app.innerHTML = `
      <section class="hero" style="--hero-image: url('assets/images/mountain-hero.jpg')">
        <div class="hero-content">
          <p class="eyebrow">Aerune ${h(state.catalog.brand.signature)}</p>
          <h1>Luxury mountain bags.</h1>
          <p class="hero-copy">Altitude, Sera, Atlas, and Traverse are built as one mountain identity: refined enough for a luxury launch, practical enough for customers to order, and ready for a future stock system when you decide to connect it.</p>
          <div class="hero-actions">
            <a class="pill-button light" href="#/collection/altitude">Explore collections</a>
            <a class="ghost-button" href="#/admin">Open Studio</a>
          </div>
        </div>
      </section>

      <section class="section flush" aria-labelledby="collectionsTitle">
        <div class="section-inner">
          <div class="section-head">
            <h2 id="collectionsTitle">Four lines. One mountain house.</h2>
            <p>Aerune is separate from The Work Room POS today. The data model is designed so stock, published status, pre-orders, and product content can later sync with a backend, Shopify, or a future central control system.</p>
          </div>
        </div>
        <div class="collection-rail">
          ${collections.map((collection) => `
            <a class="collection-card" href="#/collection/${h(collection.id)}">
              <img loading="lazy" src="${h(collection.image)}" alt="${h(collection.name)} ${h(collection.line)} collection">
              <span class="collection-card-content">
                <p class="eyebrow">${h(collection.line)}</p>
                <h3>${h(collection.name)}</h3>
                <p>${h(collection.headline)}</p>
              </span>
            </a>
          `).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-inner">
          <div class="section-head">
            <h2>Founder-ready drops.</h2>
            <p>Customers can browse product pages, add to cart, and place COD orders. You can mark products as draft, published, in stock, pre-order, or sold out from Studio.</p>
          </div>
          ${renderProductCards(featured)}
        </div>
      </section>

      <section class="section flush dark">
        <div class="cinema-panel">
          <img loading="lazy" src="assets/images/altitude-campaign.jpg" alt="Altitude Ridge campaign with mountain view and Lali Gurans pack">
          <div class="cinema-copy">
            <p class="eyebrow">Altitude Ridge Pro</p>
            <h2>Lali Gurans release.</h2>
            <p>The public launch can feel cinematic and luxury-level while the private Studio keeps the catalog editable. This first build is GitHub Pages-ready, then a real backend can turn it into live synced commerce.</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-inner split-band">
          <article class="line-card">
            <img loading="lazy" src="assets/images/aerune-logo-altitude.jpg" alt="Aerune mountain logo seal">
            <div class="line-card-body">
              <p class="eyebrow">Brand system</p>
              <h3>Aerune by Manzo</h3>
              <p>The public-facing brand is Aerune, with a subtle by Manzo transition mark. Each line can later become its own dedicated website without being forced to share the POS.</p>
            </div>
          </article>
          <article class="line-card">
            <img loading="lazy" src="assets/images/altitude-stamp.jpg" alt="Altitude brass stamp and wax seal">
            <div class="line-card-body">
              <p class="eyebrow">Premium detail</p>
              <h3>Luxury cues</h3>
              <p>Strong product imagery, restrained typography, deep texture, and clean product pages create the Apple-level feeling you asked for without hiding the actual bags.</p>
            </div>
          </article>
        </div>
      </section>
    `;
  }

  function renderCollection(id) {
    const collection = getCollection(id);
    if (!collection) return renderNotFound("Collection not found.");
    const products = productsForCollection(id);

    app.innerHTML = `
      <section class="hero" style="--hero-image: url('${h(collection.image)}')">
        <div class="hero-content">
          <p class="eyebrow">${h(collection.line)} collection</p>
          <h1>${h(collection.name)}</h1>
          <p class="hero-copy">${h(collection.description)}</p>
          <div class="hero-actions">
            <a class="pill-button light" href="#/checkout">Checkout</a>
            <a class="ghost-button" href="#/">Back home</a>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="section-inner">
          <div class="section-head">
            <h2>${h(collection.name)} ${h(collection.line)} products.</h2>
            <p>${h(collection.headline)} Products marked draft in Studio are hidden from customers until you publish them.</p>
          </div>
          ${renderProductCards(products)}
        </div>
      </section>
      ${renderCollectionStory(collection)}
    `;
  }

  function renderCollectionStory(collection) {
    const featureMap = {
      altitude: [
        ["Quick access", "assets/images/altitude-feature-top-access.jpg", "Fast reach to essentials, camera batteries, cards, and phone storage."],
        ["Main storage", "assets/images/altitude-feature-storage.jpg", "Wide opening storage with a protected top quick-access zone."],
        ["Camera module", "assets/images/altitude-feature-camera.jpg", "Lower padded camera insert for creators who need gear quickly."]
      ],
      sera: [
        ["Rose Dust", "assets/images/sera-rose-dust.jpg", "Soft limited launch color with lightweight everyday carry."],
        ["Ocean Teal", "assets/images/sera-ocean-teal.jpg", "Cool travel color with all Sera Air pocketing and comfort."],
        ["Charcoal Black", "assets/images/sera-charcoal-black.jpg", "Understated technical black for daily movement."]
      ],
      atlas: [
        ["Rusty Ridge", "assets/images/atlas-rusty-ridge.jpg", "Warm expedition color with Trek 45 modular function."],
        ["Dune Stone", "assets/images/atlas-dune-stone.jpg", "Sun-bleached color for open routes and dry terrain."],
        ["Midnight Fjord", "assets/images/atlas-midnight-fjord.jpg", "Dark modern explorer finish with full Atlas capability."]
      ],
      traverse: [
        ["Quick stash", "assets/images/traverse-quick-stash.jpg", "Expandable front utility panel for layers and changing routes."],
        ["Trail bridge", "assets/images/atlas-moss-forest.jpg", "Designed to sit between daily utility and expedition carry."],
        ["Future line", "assets/images/altitude-feature-storage.jpg", "Ready for a dedicated Traverse page as the collection grows."]
      ]
    };
    const cards = featureMap[collection.id] || [];
    return `
      <section class="section dark">
        <div class="section-inner">
          <div class="section-head">
            <h2>${h(collection.name)} design language.</h2>
            <p>Each collection can become a dedicated website later. For now this single Aerune storefront lets customers browse everything in one luxury house.</p>
          </div>
          <div class="grid product-grid">
            ${cards.map(([title, image, copy]) => `
              <article class="feature-card">
                <img loading="lazy" src="${h(image)}" alt="${h(title)}">
                <h3>${h(title)}</h3>
                <p>${h(copy)}</p>
              </article>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  }

  function renderProduct(id) {
    const product = publicProducts().find((item) => item.id === id);
    if (!product) return renderNotFound("Product not found or still in draft.");
    const collection = getCollection(product.collection);
    const related = productsForCollection(product.collection).filter((item) => item.id !== product.id).slice(0, 4);
    const mainImage = product.gallery?.[0] || product.heroImage;

    app.innerHTML = `
      <section class="section">
        <div class="section-inner product-page">
          <div class="product-hero">
            <div class="product-gallery">
              <div class="main-image-frame">
                <img id="mainProductImage" src="${h(mainImage)}" alt="${h(product.title)} ${h(product.edition)}">
              </div>
              <div class="thumbs" aria-label="Product images">
                ${(product.gallery || [product.heroImage]).map((image, index) => `
                  <button type="button" data-action="gallery-set" data-image="${h(image)}" aria-label="View image ${index + 1}">
                    <img loading="lazy" src="${h(image)}" alt="${h(product.title)} image ${index + 1}">
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="product-info">
              <div>
                <p class="eyebrow">${h(collection?.name || product.collection)} ${product.badge ? `| ${h(product.badge)}` : ""}</p>
                <h1>${h(product.title)}</h1>
                <p class="subtitle">${h(product.edition)}. ${h(product.subtitle)}</p>
              </div>
              <div class="price-row">
                <strong>${money(product.price)}</strong>
                ${product.compareAt ? `<s>${money(product.compareAt)}</s>` : ""}
              </div>
              <div class="availability-strip">
                <i class="stock-dot ${stateClass(product)}"></i>
                <strong>${h(stateLabel(product))}</strong>
                <span class="muted">${product.sellState === "preorder" ? "Reserve now with COD details." : "Stock shown from the website catalog."}</span>
              </div>
              <div class="button-row">
                <button class="pill-button" type="button" data-action="add-cart" data-id="${h(product.id)}" ${canBuy(product) ? "" : "disabled"}>${product.sellState === "preorder" ? "Reserve pre-order" : "Add to cart"}</button>
                <a class="ghost-button" href="#/checkout">Checkout</a>
              </div>
              <p class="story-block">${h(product.story)}</p>
            </div>
          </div>

          <section>
            <div class="section-head">
              <h2>Specifications.</h2>
              <p>These details are editable from Studio and can later be controlled from a real backend or Shopify product fields.</p>
            </div>
            <div class="grid spec-grid">
              ${Object.entries(product.specs || {}).map(([key, value]) => `
                <div class="spec-item"><strong>${h(key)}</strong><span>${h(value)}</span></div>
              `).join("")}
            </div>
          </section>

          <section>
            <div class="section-head">
              <h2>Product features.</h2>
              <p>Built for cinematic product storytelling, not just a plain inventory list.</p>
            </div>
            <div class="grid feature-grid">
              ${(product.features || []).map((feature, index) => `
                <article class="feature-card">
                  <p class="eyebrow">0${index + 1}</p>
                  <h3>${h(feature.split(" ").slice(0, 3).join(" "))}</h3>
                  <p>${h(feature)}</p>
                </article>
              `).join("")}
            </div>
          </section>

          <section>
            <div class="section-head">
              <h2>More from ${h(collection?.name || "Aerune")}.</h2>
              <p>Related products stay inside the same collection for a cleaner customer journey.</p>
            </div>
            ${renderProductCards(related)}
          </section>
        </div>
      </section>
    `;
  }

  function renderCheckout() {
    const lines = cartLineItems();
    if (state.lastOrder) {
      const order = state.lastOrder;
      app.innerHTML = `
        <section class="section">
          <div class="section-inner">
            <div class="order-card">
              <p class="eyebrow">Order confirmation</p>
              <h1 class="display-title">Reserved.</h1>
              <p class="muted">Order ${h(order.id)} is saved in this browser's Aerune Studio orders. For a public launch, we will connect this to email, WhatsApp, Shopify, or a backend so you receive every customer order automatically.</p>
              <dl>
                <div><dt>Name</dt><dd>${h(order.customer.name)}</dd></div>
                <div><dt>Phone</dt><dd>${h(order.customer.phone)}</dd></div>
                <div><dt>Total</dt><dd>${money(order.total)}</dd></div>
                <div><dt>Payment</dt><dd>Cash on delivery</dd></div>
              </dl>
              <div class="button-row">
                <a class="pill-button" href="#/">Back to home</a>
                <a class="ghost-button" href="#/admin">View in Studio</a>
              </div>
            </div>
          </div>
        </section>
      `;
      return;
    }

    app.innerHTML = `
      <section class="section">
        <div class="section-inner">
          <div class="section-head">
            <h1 class="display-title">Checkout.</h1>
            <p>Customer checkout is built for COD and delivery details. Right now orders save into local Studio storage. In Phase 2 production, connect this to Shopify, Supabase, Firebase, or your own backend for real customer order notifications.</p>
          </div>

          ${lines.length ? `
            <div class="split-band">
              <form class="checkout-box" id="checkoutForm">
                <div class="form-grid two">
                  <label>Full name
                    <input name="name" required autocomplete="name" placeholder="Customer name">
                  </label>
                  <label>Phone
                    <input name="phone" required autocomplete="tel" placeholder="+977...">
                  </label>
                  <label>Email
                    <input name="email" type="email" autocomplete="email" placeholder="Optional email">
                  </label>
                  <label>City
                    <input name="city" required autocomplete="address-level2" placeholder="Kathmandu">
                  </label>
                </div>
                <div class="form-grid" style="margin-top:14px">
                  <label>Delivery address
                    <textarea name="address" required autocomplete="street-address" placeholder="Full delivery address"></textarea>
                  </label>
                  <label>Order note
                    <textarea name="note" placeholder="Color request, delivery time, landmark, or pre-order note"></textarea>
                  </label>
                  <label>Payment method
                    <select name="payment">
                      <option value="cod">Cash on delivery</option>
                      <option value="manual">Manual confirmation</option>
                    </select>
                  </label>
                  <button class="pill-button" type="submit">Confirm order</button>
                  <p class="help-text">COD is ready for Nepal. International shipping can be added later without rebuilding the visual site.</p>
                </div>
              </form>

              <aside class="checkout-box">
                <p class="eyebrow">Order summary</p>
                ${renderCartSummaryLines(lines)}
                <div class="cart-total"><span>Total</span><strong>${money(cartTotal())}</strong></div>
              </aside>
            </div>
          ` : `
            <div class="empty-state">
              <div>
                <h2>Your cart is empty.</h2>
                <p>Add a bag before checkout.</p>
                <a class="pill-button" href="#/">Shop Aerune</a>
              </div>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderCartSummaryLines(lines) {
    return lines.map((line) => `
      <div class="cart-line">
        <img loading="lazy" src="${h(line.product.heroImage)}" alt="${h(line.product.title)}">
        <div>
          <h3>${h(line.product.title)}</h3>
          <p>${h(line.product.edition)} x ${line.qty}</p>
          <strong>${money(Number(line.product.price || 0) * line.qty)}</strong>
        </div>
      </div>
    `).join("");
  }

  function renderCartDrawer() {
    const lines = cartLineItems();
    if (!lines.length) {
      cartDrawerContent.innerHTML = `
        <div class="empty-state">
          <div>
            <h3>Your cart is empty.</h3>
            <p>Add an Aerune bag to begin.</p>
            <a class="pill-button" href="#/" data-action="close-cart">Shop</a>
          </div>
        </div>
      `;
      return;
    }

    cartDrawerContent.innerHTML = `
      ${lines.map((line) => `
        <div class="cart-line">
          <img loading="lazy" src="${h(line.product.heroImage)}" alt="${h(line.product.title)}">
          <div>
            <h3>${h(line.product.title)}</h3>
            <p>${h(line.product.edition)} | ${money(line.product.price)}</p>
            <div class="qty-row">
              <button type="button" data-action="cart-dec" data-id="${h(line.product.id)}" aria-label="Decrease quantity">-</button>
              <strong>${line.qty}</strong>
              <button type="button" data-action="cart-inc" data-id="${h(line.product.id)}" aria-label="Increase quantity">+</button>
              <button type="button" class="mini-button" data-action="cart-remove" data-id="${h(line.product.id)}">Remove</button>
            </div>
          </div>
        </div>
      `).join("")}
      <div class="cart-total"><span>Total</span><strong>${money(cartTotal())}</strong></div>
      <a class="pill-button" href="#/checkout" data-action="close-cart">Checkout</a>
    `;
  }

  function renderAdmin() {
    if (sessionStorage.getItem(STORAGE.studio) !== "yes") {
      app.innerHTML = `
        <section class="section">
          <div class="section-inner">
            <div class="checkout-box">
              <p class="eyebrow">Private Studio</p>
              <h1 class="display-title">Catalog control.</h1>
              <p class="muted">Prototype passcode: <strong>${h(state.catalog.brand.studioPasscode)}</strong>. This is not production security. A live business site needs real login and a backend.</p>
              <form id="adminUnlockForm" class="form-grid">
                <label>Studio passcode
                  <input name="passcode" required autocomplete="off" placeholder="Enter passcode">
                </label>
                <button class="pill-button" type="submit">Open Studio</button>
              </form>
            </div>
          </div>
        </section>
      `;
      return;
    }

    ensureAdminSelection();
    const selected = getProduct(state.adminSelectedId);
    app.innerHTML = `
      <section class="section">
        <div class="section-inner">
          <div class="section-head">
            <h1 class="display-title">Studio.</h1>
            <p>Edit products, stock, draft or publish state, pre-order controls, prices, specs, and orders. These edits are local in this browser until you export and upload the catalog, or until we connect a backend.</p>
          </div>
          <div class="sync-note">
            <strong>Important:</strong> GitHub Pages alone cannot privately and automatically update every customer's website from Studio or POS. This Studio proves the control booth. For true shared live stock between POS, Aerune, and future individual websites, we connect one database later, such as Shopify Storefront API, Supabase, Firebase, or a custom server.
          </div>

          <div class="admin-toolbar">
            <button class="mini-button primary" type="button" data-action="admin-new">New product</button>
            <button class="mini-button" type="button" data-action="admin-duplicate">Duplicate selected</button>
            <button class="mini-button" type="button" data-action="admin-export">Export catalog JSON</button>
            <label class="mini-button" style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
              Import catalog
              <input id="catalogImport" type="file" accept="application/json" style="display:none">
            </label>
            <button class="mini-button danger" type="button" data-action="admin-reset">Reset local demo</button>
          </div>

          <div class="admin-layout" style="margin-top:18px">
            <aside class="admin-panel">
              <h2>Products</h2>
              <div class="product-admin-list">
                ${state.catalog.products.map((product) => `
                  <button type="button" class="admin-product-button ${product.id === state.adminSelectedId ? "active" : ""}" data-action="admin-select" data-id="${h(product.id)}">
                    <strong>${h(product.title)}</strong>
                    <span>${h(product.edition)}</span>
                    <span class="admin-meta">
                      <span>${h(getCollection(product.collection)?.name || product.collection)}</span>
                      <span class="${product.status === "published" ? "status-published" : "status-draft"}">${h(product.status)}</span>
                      <span>${h(stateLabel(product))}</span>
                    </span>
                  </button>
                `).join("")}
              </div>
            </aside>

            <div class="grid">
              ${selected ? renderEditor(selected) : `<div class="admin-panel">Select a product.</div>`}
              ${renderOrdersPanel()}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function ensureAdminSelection() {
    if (!state.catalog.products.length) {
      state.adminSelectedId = null;
      return;
    }
    if (!getProduct(state.adminSelectedId)) {
      state.adminSelectedId = state.catalog.products[0].id;
    }
  }

  function renderEditor(product) {
    const collectionOptions = state.catalog.collections.map((collection) => `
      <option value="${h(collection.id)}" ${product.collection === collection.id ? "selected" : ""}>${h(collection.name)} ${h(collection.line)}</option>
    `).join("");

    return `
      <form class="admin-panel" id="productEditorForm">
        <input type="hidden" name="id" value="${h(product.id)}">
        <h2>Edit product</h2>
        <div class="editor-grid">
          <label>Title
            <input name="title" required value="${h(product.title)}">
          </label>
          <label>Edition
            <input name="edition" required value="${h(product.edition)}">
          </label>
          <label>Collection
            <select name="collection">${collectionOptions}</select>
          </label>
          <label>Badge
            <input name="badge" value="${h(product.badge || "")}">
          </label>
          <label>Publish status
            <select name="status">
              <option value="published" ${product.status === "published" ? "selected" : ""}>Published</option>
              <option value="draft" ${product.status === "draft" ? "selected" : ""}>Draft</option>
            </select>
          </label>
          <label>Selling state
            <select name="sellState">
              <option value="in_stock" ${product.sellState === "in_stock" ? "selected" : ""}>In stock</option>
              <option value="preorder" ${product.sellState === "preorder" ? "selected" : ""}>Pre-order</option>
              <option value="sold_out" ${product.sellState === "sold_out" ? "selected" : ""}>Sold out</option>
            </select>
          </label>
          <label>Price
            <input name="price" type="number" min="0" step="1" required value="${h(product.price)}">
          </label>
          <label>Compare at
            <input name="compareAt" type="number" min="0" step="1" value="${h(product.compareAt || "")}">
          </label>
          <label>Stock
            <input name="stock" type="number" min="0" step="1" required value="${h(product.stock)}">
          </label>
          <label>Hero image path
            <input name="heroImage" required value="${h(product.heroImage)}">
          </label>
        </div>
        <div class="form-grid" style="margin-top:14px">
          <label>Subtitle
            <textarea name="subtitle" required>${h(product.subtitle)}</textarea>
          </label>
          <label>Story
            <textarea name="story" required>${h(product.story)}</textarea>
          </label>
          <label>Gallery image paths, one per line
            <textarea name="gallery">${h((product.gallery || []).join("\n"))}</textarea>
          </label>
          <label>Colors, comma separated
            <input name="colors" value="${h((product.colors || []).join(", "))}">
          </label>
          <label>Specs, one per line as Key: Value
            <textarea name="specs">${h(Object.entries(product.specs || {}).map(([key, value]) => `${key}: ${value}`).join("\n"))}</textarea>
          </label>
          <label>Features, one per line
            <textarea name="features">${h((product.features || []).join("\n"))}</textarea>
          </label>
          <div class="button-row">
            <button class="pill-button" type="submit">Save product</button>
            <button class="ghost-button" type="button" data-action="admin-delete" data-id="${h(product.id)}">Delete selected</button>
          </div>
        </div>
      </form>
    `;
  }

  function renderOrdersPanel() {
    const orders = state.orders.slice().reverse();
    return `
      <section class="admin-panel">
        <h2>Orders</h2>
        ${orders.length ? `
          <table class="table-lite">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${orders.map((order) => `
                <tr>
                  <td>${h(order.id)}<br><span class="muted">${new Date(order.createdAt).toLocaleString()}</span></td>
                  <td>${h(order.customer.name)}<br>${h(order.customer.phone)}<br><span class="muted">${h(order.customer.city)}</span></td>
                  <td>${order.items.map((item) => `${h(item.title)} x ${item.qty}`).join("<br>")}</td>
                  <td>${money(order.total)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        ` : `<p class="muted">No checkout orders in this browser yet.</p>`}
      </section>
    `;
  }

  function renderNotFound(message) {
    app.innerHTML = `
      <section class="section">
        <div class="section-inner empty-state">
          <div>
            <h1>${h(message)}</h1>
            <p>Go back to the Aerune homepage or open Studio to publish catalog content.</p>
            <a class="pill-button" href="#/">Home</a>
          </div>
        </div>
      </section>
    `;
  }

  function addToCart(id) {
    const product = getProduct(id);
    if (!canBuy(product)) {
      toast("This product is sold out.");
      return;
    }
    const existing = state.cart.find((item) => item.id === id);
    const maxQty = product.sellState === "preorder" ? 99 : Number(product.stock || 0);
    if (existing) {
      existing.qty = Math.min(maxQty, Number(existing.qty || 0) + 1);
    } else {
      state.cart.push({ id, qty: 1 });
    }
    saveCart();
    toast(`${product.title} added to cart.`);
  }

  function updateCartQty(id, delta) {
    const item = state.cart.find((line) => line.id === id);
    const product = getProduct(id);
    if (!item || !product) return;
    const maxQty = product.sellState === "preorder" ? 99 : Number(product.stock || 0);
    item.qty = Math.max(0, Math.min(maxQty, Number(item.qty || 0) + delta));
    saveCart();
  }

  function removeCartItem(id) {
    state.cart = state.cart.filter((item) => item.id !== id);
    saveCart();
  }

  function openCart() {
    renderCartDrawer();
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
  }

  function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }

  function submitCheckout(form) {
    const lines = cartLineItems();
    if (!lines.length) {
      toast("Add a product before checkout.");
      return;
    }

    const data = new FormData(form);
    const order = {
      id: `AER-${Date.now().toString().slice(-8)}`,
      createdAt: new Date().toISOString(),
      status: "new",
      payment: data.get("payment") || "cod",
      customer: {
        name: data.get("name"),
        phone: data.get("phone"),
        email: data.get("email"),
        city: data.get("city"),
        address: data.get("address"),
        note: data.get("note")
      },
      items: lines.map((line) => ({
        id: line.product.id,
        title: line.product.title,
        edition: line.product.edition,
        price: Number(line.product.price || 0),
        qty: line.qty
      })),
      total: cartTotal()
    };

    state.orders.push(order);
    state.lastOrder = order;
    lines.forEach((line) => {
      if (line.product.sellState !== "in_stock") return;
      line.product.stock = Math.max(0, Number(line.product.stock || 0) - line.qty);
      if (line.product.stock === 0) line.product.sellState = "sold_out";
    });
    state.cart = [];
    saveOrders();
    saveCatalog();
    saveCart();
    renderCheckout();
    toast("Order reserved.");
  }

  function parseLines(value) {
    return String(value || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function parseSpecs(value) {
    return parseLines(value).reduce((specs, line) => {
      const index = line.indexOf(":");
      if (index < 0) return specs;
      const key = line.slice(0, index).trim();
      const val = line.slice(index + 1).trim();
      if (key && val) specs[key] = val;
      return specs;
    }, {});
  }

  function saveProductFromForm(form) {
    const data = new FormData(form);
    const id = data.get("id");
    const product = getProduct(id);
    if (!product) {
      toast("Product not found.");
      return;
    }

    product.title = String(data.get("title") || "").trim();
    product.edition = String(data.get("edition") || "").trim();
    product.collection = data.get("collection");
    product.badge = String(data.get("badge") || "").trim();
    product.status = data.get("status");
    product.sellState = data.get("sellState");
    product.price = Number(data.get("price") || 0);
    product.compareAt = Number(data.get("compareAt") || 0);
    product.stock = Number(data.get("stock") || 0);
    product.heroImage = String(data.get("heroImage") || "").trim();
    product.subtitle = String(data.get("subtitle") || "").trim();
    product.story = String(data.get("story") || "").trim();
    product.gallery = parseLines(data.get("gallery"));
    product.colors = String(data.get("colors") || "")
      .split(",")
      .map((color) => color.trim())
      .filter(Boolean);
    product.specs = parseSpecs(data.get("specs"));
    product.features = parseLines(data.get("features"));

    if (!product.gallery.includes(product.heroImage)) {
      product.gallery.unshift(product.heroImage);
    }

    saveCatalog();
    renderAdmin();
    toast("Product saved.");
  }

  function newProduct() {
    const id = `aerune-product-${Date.now()}`;
    const product = {
      id,
      status: "draft",
      sellState: "preorder",
      collection: state.catalog.collections[0]?.id || "altitude",
      title: "New Aerune Bag",
      edition: "Draft Edition",
      subtitle: "Describe the bag here.",
      badge: "Draft",
      price: 0,
      compareAt: 0,
      stock: 0,
      heroImage: "assets/images/altitude-ridge-lali-gurans.jpg",
      gallery: ["assets/images/altitude-ridge-lali-gurans.jpg"],
      colors: [],
      specs: { Volume: "Add volume", Carry: "Add carry system" },
      features: ["Add the first feature."],
      story: "Write the product story here."
    };
    state.catalog.products.unshift(product);
    state.adminSelectedId = id;
    saveCatalog();
    renderAdmin();
    toast("Draft product created.");
  }

  function duplicateProduct() {
    const product = getProduct(state.adminSelectedId);
    if (!product) return;
    const copy = clone(product);
    copy.id = `${slugify(copy.title)}-${Date.now().toString().slice(-5)}`;
    copy.status = "draft";
    copy.edition = `${copy.edition} Copy`;
    state.catalog.products.unshift(copy);
    state.adminSelectedId = copy.id;
    saveCatalog();
    renderAdmin();
    toast("Product duplicated as draft.");
  }

  function deleteProduct(id) {
    const product = getProduct(id);
    if (!product) return;
    if (!confirm(`Delete ${product.title} ${product.edition} from this local catalog?`)) return;
    state.catalog.products = state.catalog.products.filter((item) => item.id !== id);
    state.cart = state.cart.filter((item) => item.id !== id);
    state.adminSelectedId = null;
    saveCatalog();
    saveCart();
    renderAdmin();
    toast("Product deleted locally.");
  }

  function exportCatalog() {
    const data = JSON.stringify(state.catalog, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aerune-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast("Catalog exported.");
  }

  function importCatalog(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result || ""));
        if (!Array.isArray(imported.products) || !Array.isArray(imported.collections)) {
          throw new Error("Invalid Aerune catalog");
        }
        state.catalog = imported;
        state.adminSelectedId = null;
        saveCatalog();
        renderAdmin();
        toast("Catalog imported.");
      } catch (error) {
        toast("That file is not a valid Aerune catalog.");
      }
    };
    reader.readAsText(file);
  }

  function resetLocalCatalog() {
    if (!confirm("Reset local Studio edits and return to the built-in Aerune demo catalog?")) return;
    localStorage.removeItem(STORAGE.catalog);
    state.catalog = clone(window.AERUNE_SEED);
    state.adminSelectedId = null;
    renderAdmin();
    toast("Local catalog reset.");
  }

  function onClick(event) {
    const trigger = event.target.closest("[data-action]");
    if (!trigger) return;
    const action = trigger.dataset.action;
    const id = trigger.dataset.id;

    if (action === "open-cart") {
      event.preventDefault();
      openCart();
    } else if (action === "close-cart") {
      closeCart();
    } else if (action === "add-cart") {
      event.preventDefault();
      addToCart(id);
    } else if (action === "cart-inc") {
      updateCartQty(id, 1);
    } else if (action === "cart-dec") {
      updateCartQty(id, -1);
    } else if (action === "cart-remove") {
      removeCartItem(id);
    } else if (action === "gallery-set") {
      const image = trigger.dataset.image;
      const main = document.getElementById("mainProductImage");
      if (main && image) main.src = image;
    } else if (action === "admin-select") {
      state.adminSelectedId = id;
      renderAdmin();
    } else if (action === "admin-new") {
      newProduct();
    } else if (action === "admin-duplicate") {
      duplicateProduct();
    } else if (action === "admin-delete") {
      deleteProduct(id || state.adminSelectedId);
    } else if (action === "admin-export") {
      exportCatalog();
    } else if (action === "admin-reset") {
      resetLocalCatalog();
    }
  }

  function onSubmit(event) {
    const form = event.target;
    if (form.id === "adminUnlockForm") {
      event.preventDefault();
      const data = new FormData(form);
      if (String(data.get("passcode")).trim() === state.catalog.brand.studioPasscode) {
        sessionStorage.setItem(STORAGE.studio, "yes");
        renderAdmin();
        toast("Studio unlocked.");
      } else {
        toast("Passcode is not correct.");
      }
    } else if (form.id === "checkoutForm") {
      event.preventDefault();
      submitCheckout(form);
    } else if (form.id === "productEditorForm") {
      event.preventDefault();
      saveProductFromForm(form);
    }
  }

  function onChange(event) {
    if (event.target.id === "catalogImport") {
      importCatalog(event.target.files?.[0]);
      event.target.value = "";
    }
  }

  function render() {
    closeCart();
    state.lastOrder = null;
    const route = parseRoute();
    if (route.name === "home") renderHome();
    else if (route.name === "collection") renderCollection(route.id);
    else if (route.name === "product") renderProduct(route.id);
    else if (route.name === "checkout") renderCheckout();
    else if (route.name === "admin") renderAdmin();
    else renderNotFound("Page not found.");
    renderCartCount();
    renderCartDrawer();
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  document.addEventListener("click", onClick);
  document.addEventListener("submit", onSubmit);
  document.addEventListener("change", onChange);
  window.addEventListener("hashchange", render);
  render();
})();
