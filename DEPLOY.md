# 🚀 دليل النشر على الإنترنت

## الطريقة الأسرع: Railway + Vercel (مجاني)

---

## 1️⃣ Backend على Railway

### الخطوات:
1. افتحي **https://railway.app** وسجلي دخول بـ GitHub
2. اضغطي **"New Project"** → **"Deploy from GitHub repo"**
3. اختاري مجلد `backend` فقط (أو ارفعي الـ backend كـ repo منفصل)
4. Railway سيكتشف Node.js تلقائياً

### Variables (إعدادات البيئة في Railway):
```
PORT=3002
JWT_SECRET=ertiqaa-secret-2026-random-string-here
NODE_ENV=production
FRONTEND_URL=https://your-app.vercel.app
ANTHROPIC_API_KEY=sk-ant-api03-xxxxx   (اختياري للـ AI)
```

5. بعد النشر ستحصلين على رابط مثل:
   `https://ertiqaa-backend.railway.app`

---

## 2️⃣ Frontend على Vercel

### الخطوات:
1. افتحي **https://vercel.com** وسجلي دخول بـ GitHub
2. اضغطي **"New Project"** → اختاري مجلد `frontend`
3. في **Environment Variables** أضيفي:
```
REACT_APP_BACKEND_URL=https://ertiqaa-backend.railway.app
```
4. اضغطي **Deploy**
5. ستحصلين على رابط مثل:
   `https://ertiqaa-academy.vercel.app`

---

## 3️⃣ بعد النشر — حدّثي Railway

في Railway أضيفي:
```
FRONTEND_URL=https://ertiqaa-academy.vercel.app
```

---

## ✅ النتيجة النهائية:
- **الموقع:** https://ertiqaa-academy.vercel.app
- **API:**    https://ertiqaa-backend.railway.app/api/health

---

## ⚠️ ملاحظات مهمة:

### قاعدة البيانات (JSON File):
- Railway يحفظ البيانات طالما التطبيق يعمل
- للحفاظ على البيانات بشكل دائم، استخدمي **Railway PostgreSQL** أو **MongoDB Atlas** لاحقاً

### الملفات المرفوعة (Videos/Files):
- الفيديوات المرفوعة على الـ server لا تُحفظ في Railway (temporary storage)
- استخدمي روابط YouTube للفيديوات ✅
- للملفات: استخدمي **Cloudinary** أو **AWS S3** لاحقاً

---

## 🔄 تحديث الكود:
```bash
git add .
git commit -m "Update"
git push
```
Railway و Vercel يُعيدان النشر تلقائياً بعد كل push.
