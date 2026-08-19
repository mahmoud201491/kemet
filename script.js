/* =====================================================
   KEMET SHARED SCRIPT
   Loaded on every page. Provides three things every
   page needs:

   1) Session sync  — knows if you're logged in, keeps
      the header account link accurate, wires logout.
   2) Cart count    — keeps the header cart badge in sync.
   3) Translation   — a real EN <-> AR site-wide toggle
      that works without editing every page's markup:
      it walks visible text nodes and swaps them using
      a dictionary, then remembers your choice.

   Nothing here touches existing class names or ids —
   it only reads them and, where useful, updates text.
   ===================================================== */

(function () {

    "use strict";

    const LANG_KEY = "kemet_lang";
    const USER_KEY = "kemet_user";
    const CART_KEY = "kemet_cart";

    /* -----------------------------------------------------
       1) SESSION SYNC
    ----------------------------------------------------- */

    async function syncSession() {

        try {

            const response = await fetch("/api/auth/me", {
                credentials: "include"
            });

            const data = await response.json();

            if (data.success && data.user) {

                localStorage.setItem(USER_KEY, JSON.stringify(data.user));
                applyUserToHeader(data.user);

            } else {

                localStorage.removeItem(USER_KEY);
                applyUserToHeader(null);

            }

        } catch (error) {

            /* Backend not reachable — fall back silently to
               whatever is cached locally so the page still works. */

        }

    }

    function applyUserToHeader(user) {

        const nameEl = document.getElementById("accountName");
        const avatarEl = document.getElementById("accountAvatar");

        if (nameEl) {
            nameEl.textContent = user
                ? user.firstName
                : (document.documentElement.lang === "ar" ? "الحساب" : "Account");
        }

        if (avatarEl) {
            avatarEl.textContent = user
                ? user.firstName.charAt(0).toUpperCase()
                : "K";
        }

    }

    function wireGlobalLogout() {

        document.querySelectorAll("[data-kemet-logout]").forEach(function (el) {

            el.addEventListener("click", function () {
                doLogout();
            });

        });

    }

    async function doLogout() {

        try {

            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include"
            });

        } catch (error) {

            /* ignore network errors, still clear local state */

        }

        localStorage.removeItem(USER_KEY);
        window.location.href = "auth.html";

    }

    /* -----------------------------------------------------
       2) CART COUNT
    ----------------------------------------------------- */

    function syncCartCount() {

        const cartCountEl = document.getElementById("cartCount");

        if (!cartCountEl) return;

        try {

            const savedCart = JSON.parse(localStorage.getItem(CART_KEY));

            cartCountEl.textContent = Array.isArray(savedCart)
                ? savedCart.reduce(function (sum, item) {
                    return sum + (item.quantity || 1);
                }, 0)
                : "0";

        } catch (error) {

            cartCountEl.textContent = "0";

        }

    }

    /* -----------------------------------------------------
       3) TRANSLATION ENGINE
    ----------------------------------------------------- */

    const DICTIONARY = {
        "Home": "الرئيسية", "Shop": "المتجر", "Women": "نساء", "Men": "رجال",
        "Kids": "أطفال", "Babies": "أطفال رضّع", "Beauty": "الجمال",
        "Beauty & Health": "الجمال والصحة", "Bags": "حقائب", "All": "الكل",
        "Everything": "كل شيء", "Collections": "التشكيلات", "Marketplace": "السوق",
        "Cart": "السلة", "Account": "الحساب", "My Account": "حسابي",
        "Checkout": "إتمام الشراء", "Shopping Cart": "سلة التسوق",
        "Products": "المنتجات", "Product": "المنتج", "Orders": "الطلبات",
        "Dashboard": "لوحة التحكم", "Settings": "الإعدادات",
        "Sellers": "البائعون", "Customers": "العملاء", "Payments": "المدفوعات",
        "Analytics": "التحليلات", "About": "من نحن", "Contact": "تواصل معنا",
        "Help Center": "مركز المساعدة", "Returns": "الإرجاع", "Reviews": "التقييمات",
        "Language": "اللغة", "Security": "الأمان", "Privacy": "الخصوصية",
        "Privacy Policy": "سياسة الخصوصية", "Terms": "الشروط",
        "Terms & Conditions": "الشروط والأحكام", "Overview": "نظرة عامة",
        "Wishlist": "المفضلة", "Your wishlist": "مفضلتك", "Shipping": "الشحن",
        "Total": "الإجمالي", "Subtotal": "المجموع الفرعي", "Delivery": "التوصيل",
        "Payment": "الدفع", "Payment method": "طريقة الدفع",
        "Category": "الفئة", "Price": "السعر", "Reviews": "التقييمات",
        "Newest": "الأحدث", "Price: High to Low": "السعر: من الأعلى للأقل",
        "Price: Low to High": "السعر: من الأقل للأعلى",
        "Add New Product": "إضافة منتج جديد", "Add Product": "إضافة منتج",
        "My Products": "منتجاتي", "Manage Products": "إدارة المنتجات",
        "Manage Sellers": "إدارة البائعين", "Recent Sellers": "أحدث البائعين",
        "Recent Activity": "النشاط الأخير", "Recent orders": "أحدث الطلبات",
        "Total Orders": "إجمالي الطلبات", "Total Products": "إجمالي المنتجات",
        "Revenue": "الإيرادات", "No orders yet": "لا توجد طلبات بعد",
        "No sellers yet": "لا يوجد بائعون بعد",
        "No sellers registered yet.": "لا يوجد بائعون مسجلون بعد.",
        "Product Name": "اسم المنتج", "Product Description": "وصف المنتج",
        "Product Image": "صورة المنتج", "Stock Quantity": "الكمية المتوفرة",
        "Select category": "اختر الفئة", "Sold by": "يباع بواسطة",
        "You may also like": "قد يعجبك أيضاً", "Add to Cart": "أضف إلى السلة",
        "ADD TO CART": "أضف إلى السلة", "Buy Now": "اشترِ الآن", "BUY NOW": "اشترِ الآن",
        "Continue Shopping": "متابعة التسوق", "CONTINUE SHOPPING": "متابعة التسوق",
        "Proceed to Checkout": "المتابعة لإتمام الشراء",
        "PROCEED TO CHECKOUT": "المتابعة لإتمام الشراء",
        "Place Order": "إرسال الطلب", "PLACE ORDER": "إرسال الطلب",
        "Your cart is empty": "سلتك فارغة", "Your cart is waiting": "سلتك بانتظارك",
        "Your order": "طلبك", "Order Summary": "ملخص الطلب",
        "ORDER SUMMARY": "ملخص الطلب", "Customer information": "بيانات العميل",
        "First name": "الاسم الأول", "Last name": "اسم العائلة",
        "FIRST NAME": "الاسم الأول", "LAST NAME": "اسم العائلة",
        "Email address": "البريد الإلكتروني", "EMAIL ADDRESS": "البريد الإلكتروني",
        "Password": "كلمة المرور", "PASSWORD": "كلمة المرور",
        "Confirm Password": "تأكيد كلمة المرور", "CONFIRM PASSWORD": "تأكيد كلمة المرور",
        "Phone number": "رقم الهاتف", "Full address": "العنوان الكامل",
        "City": "المدينة", "Governorate": "المحافظة", "Select governorate": "اختر المحافظة",
        "Remember me": "تذكرني", "Forgot password?": "نسيت كلمة المرور؟",
        "Sign in to Kemet": "تسجيل الدخول إلى كيميت", "SIGN IN": "تسجيل الدخول",
        "SIGN IN TO KEMET": "تسجيل الدخول إلى كيميت",
        "Create your account": "أنشئ حسابك", "CREATE ACCOUNT": "إنشاء حساب",
        "CREATE MY KEMET ACCOUNT": "إنشاء حساب كيميت الخاص بي",
        "Choose Account Type": "اختر نوع الحساب", "CHOOSE ACCOUNT TYPE": "اختر نوع الحساب",
        "Customer": "عميل", "Seller": "بائع",
        "Welcome to Kemet": "مرحباً بك في كيميت", "WELCOME BACK": "مرحباً بعودتك",
        "Log out": "تسجيل الخروج", "LOG OUT": "تسجيل الخروج",
        "Sign out of KEMET?": "تسجيل الخروج من كيميت؟",
        "Back to store": "العودة إلى المتجر", "View Store": "عرض المتجر",
        "VIEW STORE": "عرض المتجر", "View All": "عرض الكل", "VIEW ALL": "عرض الكل",
        "Start selling": "ابدأ البيع", "Become a seller": "كن بائعاً",
        "Sell on Kemet": "بع على كيميت", "Seller Center": "مركز البائع",
        "Seller Dashboard": "لوحة تحكم البائع",
        "Administration": "الإدارة", "Administration Center": "مركز الإدارة",
        "Admin Dashboard": "لوحة تحكم المشرف",
        "Quick Actions": "إجراءات سريعة", "Security": "الأمان",
        "Loading...": "جاري التحميل...", "Loading product...": "جاري تحميل المنتج...",
        "Required": "مطلوب", "Optional": "اختياري", "(optional)": "(اختياري)",
        "Edit": "تعديل", "Remove": "إزالة", "Save": "حفظ",
        "SAVE CHANGES": "حفظ التغييرات", "Cancel": "إلغاء", "CANCEL": "إلغاء",
        "Confirm": "تأكيد", "CONFIRM": "تأكيد", "Clear": "مسح",
        "Filters": "الفلاتر", "⚙ Filters": "⚙ الفلاتر", "Search": "بحث",
        "Order notes": "ملاحظات الطلب", "Bank Card": "بطاقة بنكية",
        "Vodafone Cash": "فودافون كاش", "Available payment methods": "طرق الدفع المتاحة",
        "Available locations shown at checkout": "المواقع المتاحة تظهر عند إتمام الشراء",
        "Your addresses": "عناوينك", "Saved addresses": "العناوين المحفوظة",
        "Add New Address": "إضافة عنوان جديد", "ADD NEW ADDRESS": "إضافة عنوان جديد",
        "Main address": "العنوان الرئيسي", "Default": "افتراضي", "DEFAULT": "افتراضي",
        "Change Password": "تغيير كلمة المرور", "CHANGE PASSWORD": "تغيير كلمة المرور",
        "Change Photo": "تغيير الصورة", "CHANGE PHOTO": "تغيير الصورة",
        "Personal Information": "المعلومات الشخصية",
        "PERSONAL INFORMATION": "المعلومات الشخصية",
        "Account Overview": "نظرة عامة على الحساب",
        "Account Security": "أمان الحساب", "ACCOUNT SECURITY": "أمان الحساب",
        "Order History": "سجل الطلبات", "ORDER HISTORY": "سجل الطلبات",
        "All orders": "كل الطلبات", "Saved products": "المنتجات المحفوظة",
        "SAVED PRODUCTS": "المنتجات المحفوظة",
        "Login sessions": "جلسات تسجيل الدخول",
        "Verified": "موثّق", "VERIFIED": "موثّق", "Active": "نشط", "ACTIVE": "نشط",
        "Status": "الحالة", "STATUS": "الحالة", "Updated": "تم التحديث",
        "Done.": "تم.", "Ready": "جاهز", "New": "جديد",
        "Discover Products": "اكتشف المنتجات", "DISCOVER PRODUCTS": "اكتشف المنتجات",
        "Discover new brands": "اكتشف ماركات جديدة",
        "Explore Kemet": "استكشف كيميت", "EXPLORE KEMET": "استكشف كيميت",
        "Shop with confidence": "تسوّق بثقة", "SHOP WITH CONFIDENCE": "تسوّق بثقة",
        "Start Shopping": "ابدأ التسوق", "START SHOPPING": "ابدأ التسوق",
        "Load More Products": "تحميل المزيد من المنتجات",
        "LOAD MORE PRODUCTS": "تحميل المزيد من المنتجات",
        "Products available": "منتج متاح", "products available": "منتج متاح",
        "I agree to the KEMET": "أوافق على",
        "I agree to Kemet's": "أوافق على",
        "OR CONTINUE WITH": "أو تابع باستخدام",
        "MODERN MARKETPLACE": "سوق عصري",
        "KEMET MARKETPLACE": "سوق كيميت",
        "© 2026 Kemet. All rights reserved.": "© 2026 كيميت. جميع الحقوق محفوظة.",
        "EN": "AR"
    };

    /* Build reverse map once for AR -> EN (so the toggle works both ways) */
    const REVERSE_DICTIONARY = {};
    Object.keys(DICTIONARY).forEach(function (key) {
        REVERSE_DICTIONARY[DICTIONARY[key]] = key;
    });

    function collectTextNodes(root) {

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (node) {

                    const parentTag = node.parentElement
                        ? node.parentElement.tagName
                        : "";

                    if (parentTag === "SCRIPT" || parentTag === "STYLE") {
                        return NodeFilter.FILTER_REJECT;
                    }

                    if (!node.nodeValue || !node.nodeValue.trim()) {
                        return NodeFilter.FILTER_SKIP;
                    }

                    return NodeFilter.FILTER_ACCEPT;

                }
            }
        );

        const nodes = [];
        let current;

        while ((current = walker.nextNode())) {
            nodes.push(current);
        }

        return nodes;

    }

    function translatePage(targetLang) {

        const dict = targetLang === "ar" ? DICTIONARY : REVERSE_DICTIONARY;

        collectTextNodes(document.body).forEach(function (node) {

            const raw = node.nodeValue;
            const trimmed = raw.trim();

            if (dict[trimmed]) {

                node.nodeValue = raw.replace(trimmed, dict[trimmed]);

            }

        });

        document.documentElement.lang = targetLang;
        document.documentElement.dir = targetLang === "ar" ? "rtl" : "ltr";

        const languageButton = document.getElementById("languageButton");

        if (languageButton) {

            const label = languageButton.querySelector("span");
            const target = label || languageButton;

            target.textContent = targetLang === "ar" ? "EN" : "AR";

        }

    }

    function initTranslation() {

        const savedLang = localStorage.getItem(LANG_KEY) || "en";

        if (savedLang === "ar") {
            translatePage("ar");
        }

        const languageButton = document.getElementById("languageButton");

        if (languageButton) {

            languageButton.addEventListener("click", function () {

                const current = document.documentElement.lang === "ar" ? "ar" : "en";
                const next = current === "ar" ? "en" : "ar";

                translatePage(next);
                localStorage.setItem(LANG_KEY, next);

            });

        }

    }

    /* -----------------------------------------------------
       START
    ----------------------------------------------------- */

    document.addEventListener("DOMContentLoaded", function () {

        initTranslation();
        syncCartCount();
        syncSession();
        wireGlobalLogout();

    });

    /* Exposed for pages that want to react to auth state
       manually (e.g. account.html's own logout modal). */
    window.KemetAuth = {
        logout: doLogout,
        refresh: syncSession
    };

})();
