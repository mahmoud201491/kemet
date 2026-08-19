/* =====================================================
   KEMET PAYMENT
   Order creation + payment processing hook.

   If STRIPE_SECRET_KEY is set in .env, real Stripe
   PaymentIntents are created. Without it, the endpoint
   still works in "demo mode" so checkout.html can be
   tested end-to-end before real payment keys are added —
   no money moves in demo mode.
   ===================================================== */

const { randomUUID } = require("crypto");
const db = require("./database");

const hasStripe = !!process.env.STRIPE_SECRET_KEY;
let stripe = null;

if (hasStripe) {
    stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
}

async function createOrder(req, res) {

    const { items, paymentMethod } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {

        return res.status(400).json({
            success: false,
            message: "Your cart is empty."
        });

    }

    let total = 0;
    const validatedItems = [];

    for (const item of items) {

        const product = db
            .prepare("SELECT * FROM products WHERE id = ?")
            .get(item.productId);

        if (!product) continue;

        const quantity = Math.max(1, Number(item.quantity) || 1);

        total += product.price * quantity;

        validatedItems.push({
            productId: product.id,
            quantity,
            price: product.price
        });

    }

    if (validatedItems.length === 0) {

        return res.status(400).json({
            success: false,
            message: "No valid items in cart."
        });

    }

    const orderId = "order_" + randomUUID();

    db.prepare(`
        INSERT INTO orders (id, user_id, total, status, payment_method, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(orderId, req.user ? req.user.id : null, total, "pending", paymentMethod || "card", Date.now());

    const insertItem = db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, quantity, price)
        VALUES (?, ?, ?, ?, ?)
    `);

    validatedItems.forEach((item) => {

        insertItem.run(
            "orderitem_" + randomUUID(),
            orderId,
            item.productId,
            item.quantity,
            item.price
        );

    });

    if (hasStripe) {

        const intent = await stripe.paymentIntents.create({
            amount: Math.round(total * 100),
            currency: "egp",
            metadata: { orderId }
        });

        return res.json({
            success: true,
            orderId,
            total,
            demoMode: false,
            clientSecret: intent.client_secret
        });

    }

    /* Demo mode: mark the order paid immediately so the
       checkout flow can be demonstrated without real keys. */

    db.prepare(`UPDATE orders SET status = 'paid' WHERE id = ?`).run(orderId);

    return res.json({
        success: true,
        orderId,
        total,
        demoMode: true,
        message: "Order placed in demo mode (add STRIPE_SECRET_KEY in .env for real payments)."
    });

}

module.exports = { createOrder };
