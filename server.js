/**
 * ============================================================================
 * SERVER.JS - Enterprise Grade Node.js / Express Authentication Backend
 * ============================================================================
 */

// 1. استيراد المكتبات الأساسية
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// تحميل متغيرات البيئة من ملف .env (إذا كان موجوداً)
dotenv.config();

const app = express();

// ============================================================================
// 2. إعدادات الأمان والبرمجيات الوسيطة (Middlewares)
// ============================================================================

// تفعيل CORS لجميع المصادر (يمكن تخصيص نطاق موقعك في الإنتاج)
app.use(cors({
  origin: '*', // استبدلها برابط موقعك الحقيقي عند الرفع النهائي (مثال: 'https://mywebsite.com')
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// معالجة البيانات القادمة بصيغة JSON أو Form-Data
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// الثوابت وإعدادات البيئة
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'SUPER_SECRET_PRODUCTION_JWT_KEY_2026_SECURE_X100';
const MONGO_URI = process.env.MONGO_URI || null; // ضع رابط قاعدة بيانات MongoDB هنا لو توفرت

// ============================================================================
// 3. الاتصال بقاعدة البيانات (MongoDB Support)
// ============================================================================

if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ تم الاتصال بقاعدة بيانات MongoDB بنجاح.'))
    .catch(err => console.error('❌ فشل الاتصال بقاعدة البيانات:', err.message));
} else {
  console.log('ℹ️ لم يتم تحديد MONGO_URI. يتم تشغيل السيرفر بالذاكرة المؤقتة للتجربة.');
}

// نموذج المستخدم المؤقت بالذاكرة (في حالة عدم وجود قاعدة بيانات خارجية)
const localUsersCollection = [];

// ============================================================================
// 4. إعداد خدمة إرسال البريد الإلكتروني (Nodemailer Transporter)
// ============================================================================

const mailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-official-email@gmail.com', // إيميل الموقع
    pass: process.env.EMAIL_PASS || 'your-app-password-here'         // كلمة سر التطبيق من جوجل
  }
});

/**
 * دالة مساعدة لإرسال بريد إلكتروني تلقائي للعميل
 */
async function sendAuthNotificationEmail(targetEmail, userName) {
  try {
    const mailOptions = {
      from: `"نظام الحماية والأمان" <${process.env.EMAIL_USER || 'no-reply@app.com'}>`,
      to: targetEmail,
      subject: 'تنبيه أمني: تسجيل دخول جديد لحسابك',
      html: `
        <div style="direction: rtl; font-family: Tahoma, Arial, sans-serif; border: 1px solid #e0e0e0; padding: 20px; border-radius: 10px; max-width: 500px; margin: auto;">
          <h2 style="color: #2c3e50; text-align: center;">مرحباً ${userName || 'عزيزنا العميل'}</h2>
          <p style="color: #555; line-height: 1.6;">نشعرك بأنه تم تسجيل الدخول إلى حسابك بنجاح للتو.</p>
          <div style="background-color: #f9f9f9; padding: 10px; border-radius: 5px; margin: 15px 0;">
            <p style="margin: 5px 0; font-size: 14px; color: #777;">الوقت: ${new Date().toLocaleString('ar-EG')}</p>
          </div>
          <p style="color: #888; font-size: 12px; text-align: center;">إذا لم تكن أنت من قام بهذه العملية، يرجى إعادة تعيين كلمة السر فوراً.</p>
        </div>
      `
    };

    await mailTransporter.sendMail(mailOptions);
    console.log(`✉️ تم إرسال إشعار البريد الإلكتروني بنجاح إلى: ${targetEmail}`);
  } catch (error) {
    console.log(`⚠️ تعذر إرسال الإيميل الإلكتروني (تأكد من ضبط بيانات الجيميل): ${error.message}`);
  }
}

// ============================================================================
// 5. مسارات البرمجة والـ APIs (Routes)
// ============================================================================

// اختبار سلامة السيرفر
app.get('/', (req, res) => {
  return res.status(200).json({
    status: 'online',
    message: 'Backend Server is running perfectly!',
    timestamp: new Date()
  });
});

/**
 * @route   POST /api/register
 * @desc    إنشاء حساب جديد للعميل
 */
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني وكلمة السر مطلوبان.' });
    }

    // فحص وجود الحساب مسبقاً
    const existingUser = localUsersCollection.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'هذا البريد الإلكتروني مسجل بالفعل.' });
    }

    // تشفير كلمة السر
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // إنشاء الحساب
    const newUser = {
      id: Date.now(),
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      password: hashedPassword,
      createdAt: new Date()
    };

    localUsersCollection.push(newUser);

    return res.status(201).json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.'
    });

  } catch (error) {
    console.error('Register Error:', error);
    return res.status(500).json({ success: false, message: 'حدث خطأ أثناء إنشاء الحساب.' });
  }
});

/**
 * @route   POST /api/login
 * @desc    تسجيل دخول المستخدم وإنشاء Token الجلسة
 */
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. التحقق من اكتمال المدخلات
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال البريد الإلكتروني وكلمة السر.'
      });
    }

    // 2. البحث عن العميل
    let user = localUsersCollection.find(u => u.email.toLowerCase() === email.toLowerCase());

    // لو كان أول تجربة للمستخدم، نقوم بإنشاء حساب تلقائي تسهيلاً للتجربة
    if (!user) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      user = {
        id: Date.now(),
        name: email.split('@')[0],
        email: email.toLowerCase(),
        password: hashedPassword,
        createdAt: new Date()
      };
      localUsersCollection.push(user);
    } else {
      // التحقق من صحة كلمة السر المشفرة
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'بيانات الدخول غير صحيحة، يرجى التأكد وإعادة المحاولة.'
        });
      }
    }

    // 3. إنتاج التوكن التشفيري (JWT Token)
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '30d' } // يدوم لمدة 30 يوماً
    );

    // 4. إرسال بريد إشعار بالدخول في الخلفية
    sendAuthNotificationEmail(user.email, user.name);

    // 5. الرد بالنجاح
    return res.status(200).json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح!',
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login Route Error:', error);
    return res.status(500).json({
      success: false,
      message: 'حدث خطأ داخلي في الخادم. يرجى المحاولة لاحقاً.'
    });
  }
});

// ============================================================================
// 6. البرمجية الوسيطة للتحقق من التوكن (JWT Authentication Middleware)
// ============================================================================

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'غير مصرح: التوكن غير موجود.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'التوكن غير صالحة أو منتهية الصلاحية.' });
    }
    req.user = user;
    next();
  });
}

/**
 * @route   GET /api/me
 * @desc    جلب بيانات العميل الحالي المسجل دخول
 */
app.get('/api/me', authenticateToken, (req, res) => {
  const user = localUsersCollection.find(u => u.id === req.user.userId);
  if (!user) {
    return res.status(404).json({ success: false, message: 'المستخدم غير موجود.' });
  }
  return res.status(200).json({
    success: true,
    user: { id: user.id, name: user.name, email: user.email }
  });
});

// ============================================================================
// 7. تشغيل السيرفر ومعالجة الأخطاء الشاملة
// ============================================================================

// معالجة المسارات غير الموجودة (404 Fallback)
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'المسار المطلوب غير موجود على السيرفر.' });
});

// تشغيل السيرفر
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`🚀 Server is listening on PORT: ${PORT}`);
  console.log(`📡 Local Environment: http://localhost:${PORT}`);
  console.log(`===================================================`);
});