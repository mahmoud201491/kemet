/* =====================================================
   KEMET ROUTES
   Wires all /api endpoints used by the frontend pages.
   ===================================================== */

const express = require("express");
const router = express.Router();

const auth = require("./auth");
const products = require("./products");
const cart = require("./cart");
const payment = require("./payment");
const db = require("./database");

/* -----------------------------------------------------
   AUTH
----------------------------------------------------- */

router.post("/auth/register", auth.register);
router.get("/auth/verify", auth.verifyEmail);
router.post("/auth/login", auth.login);
router.post("/auth/logout", auth.logout);
router.get("/auth/me", auth.me);
router.post("/auth/forgot-password", auth.forgotPassword);
router.post("/auth/reset-password", auth.resetPassword);

/* Social login placeholders — wiring real Google/Facebook
   OAuth requires app credentials from each provider.
   These routes explain that clearly instead of failing silently. */

router.get("/auth/google", (req, res) => {
    res.redirect("/auth.html?social=google-not-configured");
});

router.get("/auth/facebook", (req, res) => {
    res.redirect("/auth.html?social=facebook-not-configured");
});

/* -----------------------------------------------------
   PRODUCTS
----------------------------------------------------- */

router.get("/products", products.listProducts);
router.get("/products/:id", products.getProduct);
router.post("/products", auth.requireAuth, auth.requireRole("user"), products.createProduct);

/* -----------------------------------------------------
   CART (signed-in users)
----------------------------------------------------- */

router.get("/cart", auth.requireAuth, cart.getCart);
router.post("/cart", auth.requireAuth, cart.addToCart);
router.delete("/cart/:itemId", auth.requireAuth, cart.removeFromCart);

/* -----------------------------------------------------
   ORDERS / PAYMENT
----------------------------------------------------- */

router.post("/orders", payment.createOrder);

/* -----------------------------------------------------
   ADMIN DASHBOARD
----------------------------------------------------- */

router.get("/admin/dashboard", (req, res) => {

    const customers = db.prepare(
        "SELECT COUNT(*) AS c FROM users WHERE account_type = 'customer'"
    ).get().c;

    const sellers = db.prepare(
        "SELECT COUNT(*) AS c FROM users WHERE account_type = 'seller'"
    ).get().c;

    const productCount = db.prepare(
        "SELECT COUNT(*) AS c FROM products"
    ).get().c;

    const orders = db.prepare(
        "SELECT COUNT(*) AS c FROM orders"
    ).get().c;

    const revenue = db.prepare(
        "SELECT COALESCE(SUM(total), 0) AS r FROM orders WHERE status = 'paid'"
    ).get().r;

    const sellerRows = db.prepare(
        "SELECT id, first_name, last_name, email, created_at FROM users WHERE account_type = 'seller' ORDER BY created_at DESC LIMIT 20"
    ).all();

    res.json({
        success: true,
        stats: { customers, sellers, products: productCount, orders, revenue },
        sellers: sellerRows
    });

});

module.exports = router;
