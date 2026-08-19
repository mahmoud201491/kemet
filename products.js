/* =====================================================
   KEMET PRODUCTS
   Read endpoints for the storefront (shop.html,
   product.html, index.html). Returns bilingual fields
   so the frontend translator can switch language
   without a second request.
   ===================================================== */

const { randomUUID } = require("crypto");
const db = require("./database");

function serialize(row) {

    return {
        id: row.id,
        name: { en: row.name_en, ar: row.name_ar },
        description: { en: row.description_en, ar: row.description_ar },
        category: row.category,
        price: row.price,
        image: row.image,
        stock: row.stock,
        rating: row.rating
    };

}

function listProducts(req, res) {

    const { category, search } = req.query;

    let query = "SELECT * FROM products WHERE 1 = 1";
    const params = [];

    if (category) {
        query += " AND category = ?";
        params.push(category);
    }

    if (search) {
        query += " AND (name_en LIKE ? OR name_ar LIKE ?)";
        params.push(`%${search}%`, `%${search}%`);
    }

    query += " ORDER BY created_at DESC";

    const rows = db.prepare(query).all(...params);

    res.json({
        success: true,
        products: rows.map(serialize)
    });

}

function getProduct(req, res) {

    const row = db
        .prepare("SELECT * FROM products WHERE id = ?")
        .get(req.params.id);

    if (!row) {

        return res.status(404).json({
            success: false,
            message: "Product not found."
        });

    }

    res.json({
        success: true,
        product: serialize(row)
    });

}

/* Seller: create a product under their own account */
function createProduct(req, res) {

    const {
        nameEn, nameAr, descriptionEn, descriptionAr,
        category, price, image
    } = req.body || {};

    if (!nameEn || !category || !price) {

        return res.status(400).json({
            success: false,
            message: "Name, category and price are required."
        });

    }

    const product = {
        id: "prod_" + randomUUID(),
        name_en: nameEn,
        name_ar: nameAr || nameEn,
        description_en: descriptionEn || "",
        description_ar: descriptionAr || "",
        category,
        price: Number(price),
        image: image || "",
        stock: 50,
        rating: 4.5,
        seller_id: req.user.id,
        created_at: Date.now()
    };

    db.prepare(`
        INSERT INTO products
            (id, name_en, name_ar, description_en, description_ar,
             category, price, image, stock, rating, seller_id, created_at)
        VALUES
            (@id, @name_en, @name_ar, @description_en, @description_ar,
             @category, @price, @image, @stock, @rating, @seller_id, @created_at)
    `).run(product);

    res.status(201).json({
        success: true,
        product: serialize(product)
    });

}

module.exports = {
    listProducts,
    getProduct,
    createProduct
};
