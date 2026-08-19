/* =====================================================
   KEMET CART
   Server-side cart for signed-in users, so the cart
   survives logout/login and switching devices. Guests
   keep using the existing localStorage cart already
   implemented in cart.html — this is an upgrade layer,
   not a replacement.
   ===================================================== */

const { randomUUID } = require("crypto");
const db = require("./database");

function getCart(req, res) {

    const rows = db.prepare(`
        SELECT
            cart_items.id AS cartItemId,
            cart_items.quantity,
            products.*
        FROM cart_items
        JOIN products ON products.id = cart_items.product_id
        WHERE cart_items.user_id = ?
    `).all(req.user.id);

    res.json({
        success: true,
        items: rows.map((row) => ({
            cartItemId: row.cartItemId,
            quantity: row.quantity,
            product: {
                id: row.id,
                name: { en: row.name_en, ar: row.name_ar },
                price: row.price,
                image: row.image
            }
        }))
    });

}

function addToCart(req, res) {

    const { productId, quantity } = req.body || {};

    const product = db
        .prepare("SELECT id FROM products WHERE id = ?")
        .get(productId);

    if (!product) {

        return res.status(404).json({
            success: false,
            message: "Product not found."
        });

    }

    const existing = db.prepare(`
        SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?
    `).get(req.user.id, productId);

    if (existing) {

        db.prepare(`
            UPDATE cart_items SET quantity = quantity + ? WHERE id = ?
        `).run(quantity || 1, existing.id);

    } else {

        db.prepare(`
            INSERT INTO cart_items (id, user_id, product_id, quantity, created_at)
            VALUES (?, ?, ?, ?, ?)
        `).run("cart_" + randomUUID(), req.user.id, productId, quantity || 1, Date.now());

    }

    res.json({ success: true });

}

function removeFromCart(req, res) {

    db.prepare(`
        DELETE FROM cart_items WHERE id = ? AND user_id = ?
    `).run(req.params.itemId, req.user.id);

    res.json({ success: true });

}

module.exports = {
    getCart,
    addToCart,
    removeFromCart
};
