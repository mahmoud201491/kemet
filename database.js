/* =====================================================
   KEMET DATABASE
   SQLite via better-sqlite3 (file-based, no external DB
   server required). Creates schema on first run and
   seeds sample bilingual products.
   ===================================================== */

const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = path.join(__dirname, "kemet.db");
const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

/* -----------------------------------------------------
   SCHEMA
----------------------------------------------------- */

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id              TEXT PRIMARY KEY,
        first_name      TEXT NOT NULL,
        last_name       TEXT NOT NULL,
        email           TEXT UNIQUE NOT NULL,
        password_hash   TEXT NOT NULL,
        account_type    TEXT NOT NULL DEFAULT 'customer',
        role            TEXT NOT NULL DEFAULT 'user',
        verified        INTEGER NOT NULL DEFAULT 0,
        verify_token    TEXT,
        verify_expires  INTEGER,
        reset_token     TEXT,
        reset_expires   INTEGER,
        provider        TEXT NOT NULL DEFAULT 'local',
        created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
        id              TEXT PRIMARY KEY,
        name_en         TEXT NOT NULL,
        name_ar         TEXT NOT NULL,
        description_en  TEXT,
        description_ar  TEXT,
        category        TEXT NOT NULL,
        price           REAL NOT NULL,
        image           TEXT,
        stock           INTEGER NOT NULL DEFAULT 50,
        rating          REAL NOT NULL DEFAULT 4.5,
        seller_id       TEXT,
        created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
        id              TEXT PRIMARY KEY,
        user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id      TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity        INTEGER NOT NULL DEFAULT 1,
        created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
        id              TEXT PRIMARY KEY,
        user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
        total           REAL NOT NULL,
        status          TEXT NOT NULL DEFAULT 'pending',
        payment_method  TEXT,
        created_at      INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
        id              TEXT PRIMARY KEY,
        order_id        TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id      TEXT NOT NULL,
        quantity        INTEGER NOT NULL,
        price           REAL NOT NULL
    );
`);

/* -----------------------------------------------------
   SEED PRODUCTS (only if table is empty)
----------------------------------------------------- */

function seedProducts() {

    const count = db
        .prepare("SELECT COUNT(*) AS c FROM products")
        .get().c;

    if (count > 0) return;

    const sample = [
        {
            name_en: "Classic Linen Shirt",
            name_ar: "قميص كتان كلاسيكي",
            description_en: "Breathable linen shirt with a relaxed cut, perfect for warm days.",
            description_ar: "قميص كتان مريح وقابل للتنفس، مثالي للأيام الحارة.",
            category: "men",
            price: 890,
            image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600",
            rating: 4.6
        },
        {
            name_en: "Flowy Summer Dress",
            name_ar: "فستان صيفي انسيابي",
            description_en: "Lightweight floral dress designed for effortless summer style.",
            description_ar: "فستان صيفي خفيف بنقشة زهور، لإطلالة أنيقة وبسيطة.",
            category: "women",
            price: 1250,
            image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600",
            rating: 4.8
        },
        {
            name_en: "Kids Denim Jacket",
            name_ar: "جاكيت جينز أطفال",
            description_en: "Durable denim jacket built for everyday adventures.",
            description_ar: "جاكيت جينز متين مناسب لمغامرات الأطفال اليومية.",
            category: "kids",
            price: 650,
            image: "https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?w=600",
            rating: 4.4
        },
        {
            name_en: "Matte Lipstick Set",
            name_ar: "طقم أحمر شفاه مطفي",
            description_en: "Long-lasting matte lipstick set in five signature shades.",
            description_ar: "طقم أحمر شفاه مطفي طويل الثبات بخمسة ألوان مميزة.",
            category: "beauty",
            price: 480,
            image: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600",
            rating: 4.7
        },
        {
            name_en: "Leather Ankle Boots",
            name_ar: "بوت جلد قصير",
            description_en: "Premium leather ankle boots with a stacked heel.",
            description_ar: "بوت جلد فاخر بكعب متوسط الارتفاع.",
            category: "women",
            price: 2100,
            image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600",
            rating: 4.5
        },
        {
            name_en: "Wool Blend Coat",
            name_ar: "معطف مزيج صوف",
            description_en: "Tailored wool blend coat for cold-weather elegance.",
            description_ar: "معطف مصنوع من مزيج الصوف بقصة أنيقة لفصل الشتاء.",
            category: "men",
            price: 3200,
            image: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=600",
            rating: 4.9
        }
    ];

    const insert = db.prepare(`
        INSERT INTO products
            (id, name_en, name_ar, description_en, description_ar,
             category, price, image, stock, rating, seller_id, created_at)
        VALUES
            (@id, @name_en, @name_ar, @description_en, @description_ar,
             @category, @price, @image, @stock, @rating, @seller_id, @created_at)
    `);

    const insertMany = db.transaction((rows) => {
        rows.forEach((row) => insert.run(row));
    });

    insertMany(
        sample.map((item, index) => ({
            id: "prod_" + (index + 1),
            stock: 50,
            seller_id: null,
            created_at: Date.now(),
            ...item
        }))
    );
}

seedProducts();

module.exports = db;
