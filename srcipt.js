const products = [
      { id: 1, name: "Riz 5kg", price: 25000, stock: 50 },
      { id: 2, name: "Huile 1L", price: 8500, stock: 30 },
      { id: 3, name: "Savon", price: 3500, stock: 100 },
      { id: 4, name: "Coca 1.5L", price: 6000, stock: 24 },
      { id: 5, name: "Pain", price: 4500, stock: 15 }
    ];

    const cashiers = [
      { id: 1, name: "Jean" },
      { id: 2, name: "Marie" }
    ];

    let cart = [];
    let sales = JSON.parse(localStorage.getItem("sales")) || [];

    function saveSales() {
      localStorage.setItem("sales", JSON.stringify(sales));
    }

    function formatPrice(price) {
      return price.toLocaleString("fr-MG");
    }

    function initCashiers() {
      const select = document.getElementById("cashier");
      cashiers.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        select.appendChild(opt);
      });
    }

    function renderProducts() {
      const container = document.getElementById("products-list");
      const search = document.getElementById("search").value.toLowerCase();
      container.innerHTML = "";

      const filtered = products.filter(p => p.name.toLowerCase().includes(search));

      if (filtered.length === 0) {
        container.innerHTML = '<div class="empty">Aucun produit</div>';
        return;
      }

      filtered.forEach(p => {
        const inCart = cart.find(item => item.productId === p.id);
        const qtyInCart = inCart ? inCart.quantity : 0;
        const available = p.stock - qtyInCart;

        const div = document.createElement("div");
        div.className = "product";
        div.innerHTML =
          '<span class="product-name">' + p.name + '</span>' +
          '<span class="product-price">' + formatPrice(p.price) + ' Ar</span>' +
          '<button class="btn-add" data-id="' + p.id + '"' + (available <= 0 ? ' disabled' : '') + '>+</button>';

        container.appendChild(div);
      });

      container.querySelectorAll(".btn-add").forEach(btn => {
        btn.addEventListener("click", () => {
          addToCart(Number(btn.getAttribute("data-id")));
        });
      });
    }

    function addToCart(productId) {
      const product = products.find(p => p.id === productId);
      if (!product) return;

      const item = cart.find(i => i.productId === productId);
      const currentQty = item ? item.quantity : 0;

      if (currentQty + 1 > product.stock) {
        showNotification("Stock insuffisant", "danger");
        return;
      }

      if (item) {
        item.quantity += 1;
      } else {
        cart.push({ productId: product.id, quantity: 1, unitPrice: product.price });
      }

      renderCart();
      renderProducts();
      showNotification(product.name + " ajoute");
    }

    function renderCart() {
      const container = document.getElementById("cart");
      container.innerHTML = "";

      if (cart.length === 0) {
        container.innerHTML = '<div class="empty">Panier vide</div>';
        document.getElementById("btn-checkout").disabled = true;
        updateTotals(0);
        return;
      }

      let subtotal = 0;

      cart.forEach((item, index) => {
        const product = products.find(p => p.id === item.productId);
        if (!product) return;

        const amount = item.unitPrice * item.quantity;
        subtotal += amount;

        const div = document.createElement("div");
        div.className = "cart-item";
        div.innerHTML =
          '<span>' + product.name + '</span>' +
          '<div class="qty-controls">' +
            '<button class="btn-qty btn-minus" data-index="' + index + '">-</button>' +
            '<span>' + item.quantity + '</span>' +
            '<button class="btn-qty btn-plus" data-index="' + index + '">+</button>' +
          '</div>' +
          '<span>' + formatPrice(amount) + ' Ar</span>' +
          '<button class="btn-remove" data-index="' + index + '">x</button>';

        container.appendChild(div);
      });

      updateTotals(subtotal);
      document.getElementById("btn-checkout").disabled = false;

      container.querySelectorAll(".btn-minus").forEach(btn => {
        btn.addEventListener("click", () => changeQty(Number(btn.getAttribute("data-index")), -1));
      });

      container.querySelectorAll(".btn-plus").forEach(btn => {
        btn.addEventListener("click", () => changeQty(Number(btn.getAttribute("data-index")), 1));
      });

      container.querySelectorAll(".btn-remove").forEach(btn => {
        btn.addEventListener("click", () => {
          cart.splice(Number(btn.getAttribute("data-index")), 1);
          renderCart();
          renderProducts();
        });
      });
    }

    function changeQty(index, delta) {
      const item = cart[index];
      if (!item) return;

      const product = products.find(p => p.id === item.productId);
      if (!product) return;

      const newQty = item.quantity + delta;

      if (newQty <= 0) {
        cart.splice(index, 1);
      } else if (newQty > product.stock) {
        showNotification("Stock max", "danger");
        return;
      } else {
        item.quantity = newQty;
      }

      renderCart();
      renderProducts();
    }

    function updateTotals(subtotal) {
      const tax = subtotal * 0.20;
      const total = subtotal + tax;

      document.getElementById("subtotal").textContent = formatPrice(subtotal) + " Ar";
      document.getElementById("tax").textContent = formatPrice(tax) + " Ar";
      document.getElementById("total").textContent = formatPrice(total) + " Ar";
    }

    function showNotification(message, type) {
      const notif = document.createElement("div");
      notif.className = "notification" + (type === "danger" ? " danger" : "");
      notif.textContent = message;
      document.body.appendChild(notif);

      setTimeout(() => {
        notif.style.opacity = "0";
        notif.style.transition = "opacity 0.3s";
        setTimeout(() => notif.remove(), 300);
      }, 2000);
    }

    function printTicket(sale) {
      const cashier = cashiers.find(c => c.id == sale.cashierId);
      const cashierName = cashier ? cashier.name : "Inconnu";

      const date = new Date(sale.date);
      const dateStr = date.toLocaleDateString("fr-FR") + " " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

      let lines = "";
      sale.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        const name = product ? product.name : "?";
        const amount = item.unitPrice * item.quantity;
        lines += '<div>' + item.quantity + ' x ' + name + ' - ' + formatPrice(amount) + ' Ar</div>';
      });

      const html =
        '<html><head><meta charset="UTF-8"><title>Ticket</title>' +
        '<style>' +
          'body{font-family:monospace;max-width:80mm;margin:15mm auto}' +
          '.ticket{border:2px solid #000;padding:5mm}' +
          '.center{text-align:center}' +
          '.sep{border-top:2px dashed #000;margin:8px 0}' +
          '.total{font-weight:bold;border-top:2px solid #000;padding-top:5px;margin-top:5px}' +
          '@media print{.no-print{display:none}}' +
        '</style></head><body>' +
        '<div class="ticket">' +
          '<div class="center"><h2>BOUTIQUE</h2></div>' +
          '<div class="center">Ticket #' + sale.id + '</div>' +
          '<div class="center">' + dateStr + '</div>' +
          '<div class="center">Caissier: ' + cashierName + '</div>' +
          '<div class="sep"></div>' +
          lines +
          '<div class="sep"></div>' +
          '<div>Sous-total: ' + formatPrice(sale.subtotal) + ' Ar</div>' +
          '<div>TVA 20%: ' + formatPrice(sale.tax) + ' Ar</div>' +
          '<div class="total">TOTAL: ' + formatPrice(sale.total) + ' Ar</div>' +
          '<div>Mode: ' + sale.payment + '</div>' +
          '<div class="center" style="margin-top:10px">Merci!</div>' +
        '</div>' +
        '<button class="no-print" onclick="window.print()" style="margin:20px auto;display:block;padding:10px 20px;background:#7c3aed;color:white;border:none;border-radius:8px;cursor:pointer">Imprimer</button>' +
        '</body></html>';

      const win = window.open("", "_blank");
      if (win) {
        win.document.write(html);
        win.document.close();
      } else {
        showNotification("Popup bloque", "danger");
      }
    }

    document.getElementById("search").addEventListener("input", renderProducts);

    document.getElementById("btn-checkout").addEventListener("click", () => {
      if (cart.length === 0) {
        showNotification("Panier vide", "danger");
        return;
      }

      const cashierId = Number(document.getElementById("cashier").value);
      const payment = document.getElementById("payment").value;

      let subtotal = 0;
      cart.forEach(item => {
        subtotal += item.unitPrice * item.quantity;
      });

      const tax = subtotal * 0.20;
      const total = subtotal + tax;

      cart.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        if (product && product.stock >= item.quantity) {
          product.stock -= item.quantity;
        }
      });

      const newSale = {
        id: sales.length + 1,
        date: new Date().toISOString(),
        cashierId,
        items: JSON.parse(JSON.stringify(cart)),
        subtotal,
        tax,
        total,
        payment
      };

      sales.push(newSale);
      saveSales();
      printTicket(newSale);

      cart = [];
      renderCart();
      renderProducts();
      showNotification("Vente validee");
    });

    initCashiers();
    renderProducts();
    renderCart();