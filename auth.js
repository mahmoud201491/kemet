/**
 * ============================================================================
 * AUTH.JS - Full Client-Side Authentication Engine
 * ============================================================================
 * يعمل هذا الملف مباشرة في المتصفح وبدون الحاجة لتشغيل أي سيرفر محلي أو فتح الترمينال.
 */

(function () {
    const CONFIG = {
  OFFLINE_DEMO_MODE: true, // يضمن التشغيل بدون سيرفر وبدون ترمينال
  REDIRECT_SUCCESS_URL: 'index.html', // اسم الصفحة بعد الدخول
  TOKEN_KEY: 'app_auth_token',
  USER_KEY: 'app_user_data'
};
  'use strict';

  // ============================================================================
  // 1. الإعدادات العامة والتكوين (Configuration)
  // ============================================================================
  const CONFIG = {
    // وضع التجربة المباشرة (true = يعمل بدون سيرفر/ترمينال، false = يتصل بسيرفر أونلاين)
    OFFLINE_DEMO_MODE: true,
    
    // رابط السيرفر الخارجي (يُستخدم فقط إذا كان OFFLINE_DEMO_MODE = false)
    API_ENDPOINT: 'https://example.com/api/login',
    
    // مفاتيح حفظ الجلسة في المتصفح
    TOKEN_KEY: 'app_auth_token',
    USER_KEY: 'app_user_data',
    
    // الصفحة التي يتم التوجيه إليها بعد النجاح
    REDIRECT_SUCCESS_URL: 'index.html',
    
    // مدة إظهار التنبيهات (بالمللي ثانية)
    TOAST_DURATION: 3500
  };

  // ============================================================================
  // 2. وحدة إدارة التخزين والجلسات (Storage Controller)
  // ============================================================================
  const AuthStorage = {
    /**
     * حفظ بيانات الجلسة بناءً على اختيار "تذكرني"
     */
    saveSession: function (token, userData, rememberMe) {
      const storage = rememberMe ? localStorage : sessionStorage;
      this.clearSession(); // مسح البيانات القديمة لضمان عدم التضارب
      
      storage.setItem(CONFIG.TOKEN_KEY, token);
      storage.setItem(CONFIG.USER_KEY, JSON.stringify(userData));
    },

    /**
     * جلب توكن الأمان من التخزين
     */
    getToken: function () {
      return localStorage.getItem(CONFIG.TOKEN_KEY) || sessionStorage.getItem(CONFIG.TOKEN_KEY);
    },

    /**
     * جلب بيانات المستخدم المسجل
     */
    getUser: function () {
      const data = localStorage.getItem(CONFIG.USER_KEY) || sessionStorage.getItem(CONFIG.USER_KEY);
      try {
        return data ? JSON.parse(data) : null;
      } catch (e) {
        console.error('خطأ في قراءة بيانات المستخدم:', e);
        return null;
      }
    },

    /**
     * مسح الجلسة وتسجيل الخروج
     */
    clearSession: function () {
      localStorage.removeItem(CONFIG.TOKEN_KEY);
      localStorage.removeItem(CONFIG.USER_KEY);
      sessionStorage.removeItem(CONFIG.TOKEN_KEY);
      sessionStorage.removeItem(CONFIG.USER_KEY);
    }
  };

  // ============================================================================
  // 3. وحدة التحكم بواجهة المستخدم والتنبيهات (UI Controller)
  // ============================================================================
  const UIController = {
    /**
     * إظهار إشعارات راقية على الشاشة بدلاً من alert العادية
     */
    showNotice: function (message, type = 'info') {
      const existingNotice = document.getElementById('auth-custom-notice');
      if (existingNotice) existingNotice.remove();

      const notice = document.createElement('div');
      notice.id = 'auth-custom-notice';
      notice.innerText = message;

      // اختيار اللون حسب نوع التنبيه
      const bgColor = type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#3B82F6';

      Object.assign(notice.style, {
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%) translateY(-20px)',
        backgroundColor: bgColor,
        color: '#FFFFFF',
        padding: '12px 24px',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: 'bold',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2)',
        zIndex: '999999',
        direction: 'rtl',
        opacity: '0',
        transition: 'all 0.3s ease'
      });

      document.body.appendChild(notice);

      // تأثير الظهور
      setTimeout(() => {
        notice.style.opacity = '1';
        notice.style.transform = 'translateX(-50%) translateY(0)';
      }, 10);

      // الإخفاء التلقائي
      setTimeout(() => {
        notice.style.opacity = '0';
        notice.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => notice.remove(), 300);
      }, CONFIG.TOAST_DURATION);
    },

    /**
     * تغيير حالة الزر أثناء معالجة الطلب
     */
    setLoadingState: function (button, isLoading) {
      if (!button) return;

      if (isLoading) {
        button.dataset.originalText = button.innerHTML;
        button.disabled = true;
        button.style.opacity = '0.7';
        button.style.cursor = 'not-allowed';
        button.innerHTML = 'جاري تسجيل الدخول...';
      } else {
        if (button.dataset.originalText) {
          button.innerHTML = button.dataset.originalText;
        }
        button.disabled = false;
        button.style.opacity = '1';
        button.style.cursor = 'pointer';
      }
    }
  };

  // ============================================================================
  // 4. وحدة التحقق والمنطق (Validation & Authentication Engine)
  // ============================================================================
  const AuthEngine = {
    /**
     * التحقق من صحة المدخلات قبل الإرسال
     */
    validateForm: function (email, password) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!email) {
        UIController.showNotice('يرجى إدخال البريد الإلكتروني.', 'error');
        return false;
      }

      if (!emailRegex.test(email)) {
        UIController.showNotice('يرجى إدخال بريد إلكتروني صحيح.', 'error');
        return false;
      }

      if (!password) {
        UIController.showNotice('يرجى إدخال كلمة السر.', 'error');
        return false;
      }

      if (password.length < 6) {
        UIController.showNotice('كلمة السر يجب ألا تقل عن 6 أحرف.', 'error');
        return false;
      }

      return true;
    },

    /**
     * محاكاة تسجيل الدخول في وضع التجربة (بدون سيرفر)
     */
    simulateLocalLogin: function (email, password, rememberMe) {
      return new Promise((resolve) => {
        setTimeout(() => {
          // إنشاء توكن وهمي وبيانات مستخدم
          const mockToken = 'demo_token_' + Math.random().toString(36).substring(2);
          const mockUser = {
            id: Date.now(),
            email: email,
            name: email.split('@')[0]
          };

          AuthStorage.saveSession(mockToken, mockUser, rememberMe);
          resolve({ success: true, message: 'تم تسجيل الدخول بنجاح (وضع التجربة المباشرة).' });
        }, 1000); // محاكاة وقت الاتصال بالشبكة (ثانية واحدة)
      });
    },

    /**
     * إرسال الطلب إلى سيرفر حقيقي (إذا تم إيقاف وضع التجربة)
     */
    remoteLogin: async function (email, password, rememberMe) {
      const response = await fetch(CONFIG.API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        AuthStorage.saveSession(data.token, data.user, rememberMe);
        return { success: true, message: data.message || 'تم تسجيل الدخول بنجاح.' };
      } else {
        return { success: false, message: data.message || 'بيانات الدخول غير صحيحة.' };
      }
    },

    /**
     * تهيئة الأحداث والربط بالواجهة
     */
    init: function () {
      document.addEventListener('DOMContentLoaded', () => {
        // فحص ما إذا كان المستخدم مسجل دخول بالفعل
        const existingToken = AuthStorage.getToken();
        if (existingToken) {
          console.log('المستخدم مسجل دخول بالفعل.');
        }

        const form = document.querySelector('form');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
          e.preventDefault();

          // البحث عن عناصر الإدخال
          const emailInput = form.querySelector('input[type="email"]') || form.querySelector('input[name*="mail"]');
          const passwordInput = form.querySelector('input[type="password"]') || form.querySelector('input[name*="pass"]');
          const rememberInput = form.querySelector('input[type="checkbox"]');
          const submitBtn = form.querySelector('button[type="submit"]') || form.querySelector('button');

          if (!emailInput || !passwordInput) {
            UIController.showNotice('لم يتم العثور على حقول البريد الإلكتروني أو كلمة السر في الصفحة.', 'error');
            return;
          }

          const email = emailInput.value.trim();
          const password = passwordInput.value.trim();
          const rememberMe = rememberInput ? rememberInput.checked : true;

          // التحقق من المدخلات
          if (!this.validateForm(email, password)) return;

          UIController.setLoadingState(submitBtn, true);

          try {
            let result;

            if (CONFIG.OFFLINE_DEMO_MODE) {
              // معالجة تسجيل الدخول محلياً بدون سيرفر وبدون ترمينال
              result = await this.simulateLocalLogin(email, password, rememberMe);
            } else {
              // الاتصال بالسيرفر
              result = await this.remoteLogin(email, password, rememberMe);
            }

            if (result.success) {
              UIController.showNotice(result.message, 'success');
              setTimeout(() => {
                window.location.href = CONFIG.REDIRECT_SUCCESS_URL;
              }, 1200);
            } else {
              UIController.showNotice(result.message, 'error');
            }

          } catch (error) {
            console.error('Login Error:', error);
            UIController.showNotice('حدث خطأ أثناء معالجة الطلب، يرجى المحاولة لاحقاً.', 'error');
          } finally {
            UIController.setLoadingState(submitBtn, false);
          }
        });
      });
    }
  };

  // تشغيل المحرك تلقائياً
  AuthEngine.init();

  // إتاحة دالة تسجيل الخروج عالمياً
  window.logoutUser = function () {
    AuthStorage.clearSession();
    window.location.reload();
  };

})();