require('dotenv').config();

// Keep-alive: Render free tier sleeps after 15 min inactivity
// Frontend will ping /api/health every 10 min to prevent sleep
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = 'ertiqaa-secret-2026';
const DB_PATH = path.join(__dirname, 'data', 'db.json');

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  process.env.FRONTEND_URL,
  /\.vercel\.app$/,
  /\.netlify\.app$/,
  /\.onrender\.com$/,
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true); // allow curl / same origin
    const ok = allowedOrigins.some(o => o instanceof RegExp ? o.test(origin) : o === origin);
    cb(null, ok || process.env.NODE_ENV !== 'production');
  },
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── DB ──────────────────────────────────────────────────────────
const readDB  = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const writeDB = (d) => fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2));

// ── Multer ──────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${uuidv4()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } }); // 500MB for videos

// ── Auth ────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'لا يوجد رمز مصادقة' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'رمز غير صالح' }); }
};
const adminOnly = (req, res, next) => {
  if (!['super_admin','admin'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  next();
};
const instructorOrAdmin = (req, res, next) => {
  if (!['super_admin','admin','instructor'].includes(req.user.role)) return res.status(403).json({ error: 'غير مصرح' });
  next();
};

// ════════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════════
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = readDB();
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
    if (!user.isActive) return res.status(403).json({ error: 'الحساب محظور' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'البريد أو كلمة المرور غير صحيحة' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safe } = user;
    res.json({ success: true, token, user: safe });
  } catch { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'student' } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
    const db = readDB();
    if (db.users.find(u => u.email === email)) return res.status(409).json({ error: 'البريد مستخدم مسبقاً' });
    const hashedPw = await bcrypt.hash(password, 10);
    const colors = ['#3B82F6','#8B5CF6','#14B8A6','#F97316','#10B981','#F5C842'];
    const newUser = {
      id: `u-${uuidv4().slice(0,8)}`, name, nameEn: name, email,
      password: hashedPw,
      role: ['student','instructor'].includes(role) ? role : 'student',
      avatar: name.charAt(0), color: colors[Math.floor(Math.random()*colors.length)],
      points: 0, streak: 0,
      enrolledCourses: [], completedCourses: [], certificates: [], achievements: [],
      createdAt: new Date().toISOString(), isActive: true
    };
    db.users.push(newUser);
    writeDB(db);
    const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safe } = newUser;
    res.status(201).json({ success: true, token, user: safe });
  } catch { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

app.get('/api/auth/me', auth, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'غير موجود' });
  const { password: _, ...safe } = user;
  res.json({ success: true, user: safe });
});

// ════════════════════════════════════════════════════════════════
// COURSES
// ════════════════════════════════════════════════════════════════
app.get('/api/courses', (req, res) => {
  const db = readDB();
  const { category, level, search, featured, free, sort = 'popular', page = 1, limit = 12, instructorId, myOwn } = req.query;
  // Get instructor ID from token if present
  let tokenUserId = null;
  let tokenRole = null;
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) { const d = jwt.verify(token, JWT_SECRET); tokenUserId = d.id; tokenRole = d.role; }
  } catch {}
  
  let courses;
  if (myOwn && tokenUserId) {
    // Instructor viewing their own courses (all, including drafts)
    courses = db.courses.filter(c => c.instructorId === tokenUserId);
  } else if (instructorId) {
    // Filter by specific instructor
    courses = db.courses.filter(c => c.instructorId === instructorId && c.isPublished);
  } else {
    courses = db.courses.filter(c => c.isPublished);
  }
  if (category) courses = courses.filter(c => c.categoryId === category);
  if (level) courses = courses.filter(c => c.level === level);
  if (free === 'true') courses = courses.filter(c => c.isFree);
  if (featured === 'true') courses = courses.filter(c => c.isFeatured);
  if (search) { const q = search.toLowerCase(); courses = courses.filter(c => c.title.toLowerCase().includes(q) || (c.titleEn||'').toLowerCase().includes(q)); }
  if (sort === 'popular') courses.sort((a,b) => b.studentsCount - a.studentsCount);
  else if (sort === 'rating') courses.sort((a,b) => b.rating - a.rating);
  else if (sort === 'newest') courses.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  else if (sort === 'price_asc') courses.sort((a,b) => a.price - b.price);
  else if (sort === 'price_desc') courses.sort((a,b) => b.price - a.price);
  const total = courses.length;
  const paginated = courses.slice((page-1)*limit, page*limit);
  const enriched = paginated.map(c => ({
    ...c,
    instructor: (() => { const u = db.users.find(u => u.id === c.instructorId); return u ? { id:u.id,name:u.name,nameEn:u.nameEn,avatar:u.avatar,color:u.color,rating:u.rating,totalStudents:u.totalStudents } : null; })(),
    category: db.categories.find(cat => cat.id === c.categoryId) || null
  }));
  res.json({ success: true, courses: enriched, total, page: parseInt(page), totalPages: Math.ceil(total/limit) });
});

app.get('/api/courses/:id', (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id || c.slug === req.params.id);
  if (!course) return res.status(404).json({ error: 'الدورة غير موجودة' });
  const instructor = db.users.find(u => u.id === course.instructorId);
  const category = db.categories.find(c => c.id === course.categoryId);
  const reviews = (db.reviews||[]).filter(r => r.courseId === course.id);
  res.json({ success: true, course: { ...course, instructor: instructor ? { ...instructor, password: undefined } : null, category, reviews } });
});

app.post('/api/courses', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = {
    id: `c-${uuidv4().slice(0,8)}`,
    ...req.body,
    instructorId: req.user.role === 'instructor' ? req.user.id : (req.body.instructorId || req.user.id),
    studentsCount: 0, rating: 0, reviewsCount: 0,
    curriculum: [], quizzes: [], assignments: [],
    isPublished: req.body.isPublished !== false, createdAt: new Date().toISOString()
  };
  db.courses.push(course);
  writeDB(db);
  res.status(201).json({ success: true, course });
});

app.put('/api/courses/:id', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const idx = db.courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  db.courses[idx] = { ...db.courses[idx], ...req.body, id: db.courses[idx].id };
  writeDB(db);
  res.json({ success: true, course: db.courses[idx] });
});

app.delete('/api/courses/:id', auth, adminOnly, (req, res) => {
  const db = readDB();
  const idx = db.courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  db.courses.splice(idx, 1);
  writeDB(db);
  res.json({ success: true });
});

// ── Lectures (add/edit/delete inside course)
app.post('/api/courses/:id/sections', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const section = { id: `sec-${uuidv4().slice(0,8)}`, ...req.body, lectures: [] };
  if (!course.curriculum) course.curriculum = [];
  course.curriculum.push(section);
  writeDB(db);
  res.status(201).json({ success: true, section });
});

app.post('/api/courses/:id/sections/:sectionId/lectures', auth, instructorOrAdmin, upload.single('video'), (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const section = (course.curriculum||[]).find(s => s.id === req.params.sectionId);
  if (!section) return res.status(404).json({ error: 'الوحدة غير موجودة' });
  const lecture = {
    id: `lec-${uuidv4().slice(0,8)}`,
    title: req.body.title || '',
    titleEn: req.body.titleEn || '',
    duration: req.body.duration || '0:00',
    isFree: req.body.isFree === 'true',
    videoUrl: req.file ? `/uploads/${req.file.filename}` : (req.body.videoUrl || ''),
    videoType: req.file ? 'upload' : 'url',
    createdAt: new Date().toISOString()
  };
  if (!section.lectures) section.lectures = [];
  section.lectures.push(lecture);
  writeDB(db);
  res.status(201).json({ success: true, lecture });
});

// ── Quizzes
app.post('/api/courses/:id/quizzes', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const quiz = { id: `quiz-${uuidv4().slice(0,8)}`, ...req.body, createdAt: new Date().toISOString() };
  if (!course.quizzes) course.quizzes = [];
  course.quizzes.push(quiz);
  writeDB(db);
  res.status(201).json({ success: true, quiz });
});

// ── Assignments
app.post('/api/courses/:id/assignments', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const assignment = { id: `asn-${uuidv4().slice(0,8)}`, ...req.body, submissions: [], createdAt: new Date().toISOString() };
  if (!course.assignments) course.assignments = [];
  course.assignments.push(assignment);
  writeDB(db);
  res.status(201).json({ success: true, assignment });
});

// Submit assignment
app.post('/api/courses/:id/assignments/:asnId/submit', auth, upload.single('file'), (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const assignment = (course.assignments||[]).find(a => a.id === req.params.asnId);
  if (!assignment) return res.status(404).json({ error: 'الواجب غير موجود' });
  const submission = {
    id: `sub-${uuidv4().slice(0,8)}`,
    userId: req.user.id,
    userName: req.user.name,
    note: req.body.note || '',
    fileUrl: req.file ? `/uploads/${req.file.filename}` : '',
    fileName: req.file ? req.file.originalname : '',
    grade: null, feedback: '',
    submittedAt: new Date().toISOString()
  };
  if (!assignment.submissions) assignment.submissions = [];
  assignment.submissions.push(submission);
  writeDB(db);
  res.status(201).json({ success: true, submission });
});

// Grade submission
app.put('/api/courses/:id/assignments/:asnId/submissions/:subId/grade', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  const assignment = (course?.assignments||[]).find(a => a.id === req.params.asnId);
  const sub = (assignment?.submissions||[]).find(s => s.id === req.params.subId);
  if (!sub) return res.status(404).json({ error: 'غير موجود' });
  sub.grade = req.body.grade;
  sub.feedback = req.body.feedback || '';
  sub.gradedAt = new Date().toISOString();
  writeDB(db);
  res.json({ success: true, submission: sub });
});

// ════════════════════════════════════════════════════════════════
// CATEGORIES
// ════════════════════════════════════════════════════════════════
app.get('/api/categories', (req, res) => {
  const db = readDB();
  res.json({ success: true, categories: db.categories });
});

app.post('/api/categories', auth, adminOnly, (req, res) => {
  const db = readDB();
  const cat = { id: `cat-${uuidv4().slice(0,8)}`, ...req.body, courseCount: 0 };
  db.categories.push(cat);
  writeDB(db);
  res.status(201).json({ success: true, category: cat });
});

// ════════════════════════════════════════════════════════════════
// INSTRUCTORS (public cards)
// ════════════════════════════════════════════════════════════════
// Get courses by instructor ID
app.get('/api/instructors/:id/courses', (req, res) => {
  const db = readDB();
  const courses = db.courses.filter(c => c.instructorId === req.params.id && c.isPublished).map(c => ({
    ...c,
    instructor: (() => { const u = db.users.find(u=>u.id===c.instructorId); return u?{id:u.id,name:u.name,nameEn:u.nameEn,avatar:u.avatar,color:u.color}:null; })(),
    category: db.categories.find(cat=>cat.id===c.categoryId)||null
  }));
  res.json({ success: true, courses });
});

app.get('/api/instructors', (req, res) => {
  const db = readDB();
  const { search } = req.query;
  let instructors = db.users.filter(u => u.role === 'instructor' && u.isActive);
  if (search) { const q = search.toLowerCase(); instructors = instructors.filter(u => u.name.toLowerCase().includes(q) || (u.specialization||'').toLowerCase().includes(q)); }
  const enriched = instructors.map(u => {
    const { password, ...safe } = u;
    const courses = db.courses.filter(c => c.instructorId === u.id && c.isPublished);
    return { ...safe, coursesCount: courses.length };
  });
  res.json({ success: true, instructors: enriched });
});

// ════════════════════════════════════════════════════════════════
// ENROLLMENTS
// ════════════════════════════════════════════════════════════════
app.post('/api/enrollments', auth, (req, res) => {
  const { courseId } = req.body;
  const db = readDB();
  if (db.enrollments.find(e => e.userId === req.user.id && e.courseId === courseId))
    return res.status(409).json({ error: 'مسجّل مسبقاً' });
  const enrollment = { id: `enr-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, progress: 0, completedLectures: [], enrolledAt: new Date().toISOString() };
  db.enrollments.push(enrollment);
  const course = db.courses.find(c => c.id === courseId);
  if (course) course.studentsCount = (course.studentsCount||0) + 1;
  writeDB(db);
  res.status(201).json({ success: true, enrollment });
});

app.get('/api/enrollments/my', auth, (req, res) => {
  const db = readDB();
  const enrollments = db.enrollments.filter(e => e.userId === req.user.id).map(e => ({
    ...e, course: db.courses.find(c => c.id === e.courseId)
  }));
  res.json({ success: true, enrollments });
});

app.put('/api/enrollments/:id/progress', auth, (req, res) => {
  const db = readDB();
  const idx = db.enrollments.findIndex(e => e.id === req.params.id && e.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  const { progress, lectureId } = req.body;
  db.enrollments[idx].progress = Math.min(100, Math.max(0, progress));
  if (lectureId && !db.enrollments[idx].completedLectures.includes(lectureId))
    db.enrollments[idx].completedLectures.push(lectureId);
  writeDB(db);
  res.json({ success: true, enrollment: db.enrollments[idx] });
});

// ════════════════════════════════════════════════════════════════
// PAYMENTS & COUPONS
// ════════════════════════════════════════════════════════════════
app.post('/api/coupons/validate', (req, res) => {
  const db = readDB();
  const coupon = db.coupons.find(c => c.code === req.body.code && c.isActive);
  if (!coupon || coupon.usageCount >= coupon.maxUsage) return res.status(404).json({ error: 'كوبون غير صالح' });
  res.json({ success: true, coupon });
});

app.post('/api/payments', auth, (req, res) => {
  const { courseId, amount, couponCode } = req.body;
  const db = readDB();
  const course = db.courses.find(c => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'الدورة غير موجودة' });
  let finalAmount = amount || course.price;
  if (couponCode) { const c = db.coupons.find(c => c.code === couponCode && c.isActive); if (c) { finalAmount *= (1 - c.discountValue/100); c.usageCount++; } }
  const payment = { id: `pay-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, amount: Math.max(0, finalAmount), status: 'completed', createdAt: new Date().toISOString() };
  if (!db.payments) db.payments = [];
  db.payments.push(payment);
  if (!db.enrollments.find(e => e.userId === req.user.id && e.courseId === courseId))
    db.enrollments.push({ id: `enr-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, progress: 0, completedLectures: [], enrolledAt: new Date().toISOString() });
  writeDB(db);
  res.status(201).json({ success: true, payment });
});

// ════════════════════════════════════════════════════════════════
// CERTIFICATES
// ════════════════════════════════════════════════════════════════
app.get('/api/certificates/my', auth, (req, res) => {
  const db = readDB();
  const certs = (db.certificates||[]).filter(c => c.userId === req.user.id).map(c => ({ ...c, course: db.courses.find(co => co.id === c.courseId) }));
  res.json({ success: true, certificates: certs });
});

app.post('/api/certificates/issue', auth, (req, res) => {
  const { courseId } = req.body;
  const db = readDB();
  const enr = db.enrollments.find(e => e.userId === req.user.id && e.courseId === courseId);
  if (!enr || enr.progress < 100) return res.status(400).json({ error: 'أكمل الدورة أولاً (100%)' });
  const existing = (db.certificates||[]).find(c => c.userId === req.user.id && c.courseId === courseId);
  if (existing) return res.json({ success: true, certificate: existing });
  const certNum = `ERQ-${new Date().getFullYear()}-${String((db.certificates||[]).length+1).padStart(5,'0')}`;
  const cert = { id: `cert-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, certificateNumber: certNum, issuedAt: new Date().toISOString() };
  if (!db.certificates) db.certificates = [];
  db.certificates.push(cert);
  writeDB(db);
  res.status(201).json({ success: true, certificate: cert });
});

// ════════════════════════════════════════════════════════════════
// REVIEWS
// ════════════════════════════════════════════════════════════════
app.post('/api/reviews', auth, (req, res) => {
  const { courseId, rating, comment } = req.body;
  const db = readDB();
  if ((db.reviews||[]).find(r => r.userId === req.user.id && r.courseId === courseId))
    return res.status(409).json({ error: 'قيّمت مسبقاً' });
  const review = { id: `rev-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, rating, comment, userName: req.user.name, createdAt: new Date().toISOString() };
  if (!db.reviews) db.reviews = [];
  db.reviews.push(review);
  const cReviews = db.reviews.filter(r => r.courseId === courseId);
  const course = db.courses.find(c => c.id === courseId);
  if (course) { course.rating = Math.round(cReviews.reduce((s,r)=>s+r.rating,0)/cReviews.length*10)/10; course.reviewsCount = cReviews.length; }
  writeDB(db);
  res.status(201).json({ success: true, review });
});

// ════════════════════════════════════════════════════════════════
// USERS (Admin)
// ════════════════════════════════════════════════════════════════
app.get('/api/users', auth, adminOnly, (req, res) => {
  const db = readDB();
  const { role, search } = req.query;
  let users = db.users.map(({ password, ...u }) => u);
  if (role) users = users.filter(u => u.role === role);
  if (search) { const q = search.toLowerCase(); users = users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)); }
  res.json({ success: true, users, total: users.length });
});

app.put('/api/users/:id', auth, (req, res) => {
  if (req.user.id !== req.params.id && !['super_admin','admin'].includes(req.user.role))
    return res.status(403).json({ error: 'غير مصرح' });
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  const { password, ...updates } = req.body;
  db.users[idx] = { ...db.users[idx], ...updates };
  writeDB(db);
  const { password: _, ...safe } = db.users[idx];
  res.json({ success: true, user: safe });
});

app.delete('/api/users/:id', auth, adminOnly, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  db.users[idx].isActive = false;
  writeDB(db);
  res.json({ success: true });
});

// ════════════════════════════════════════════════════════════════
// BLOG
// ════════════════════════════════════════════════════════════════
app.get('/api/blog', (req, res) => {
  const db = readDB();
  const { search } = req.query;
  // Check if user is admin/instructor — they see all posts including drafts
  let userRole = null;
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) { const d = require('jsonwebtoken').verify(token, JWT_SECRET); userRole = d.role; }
  } catch {}
  const canSeeAll = ['super_admin','admin','instructor'].includes(userRole);
  let posts = canSeeAll ? (db.blog||[]) : (db.blog||[]).filter(b => b.isPublished);
  if (search) { const q = search.toLowerCase(); posts = posts.filter(b => b.title.toLowerCase().includes(q)); }
  const enriched = posts.map(p => ({ ...p, author: (() => { const u = db.users.find(u => u.id === p.authorId); return u ? { name: u.name, nameEn: u.nameEn } : null; })() }));
  res.json({ success: true, posts: enriched });
});

// ════════════════════════════════════════════════════════════════
// ANALYTICS
// ════════════════════════════════════════════════════════════════
app.get('/api/stats', (req, res) => {
  const db = readDB();
  res.json({ success: true, stats: db.stats });
});

app.get('/api/admin/analytics', auth, adminOnly, (req, res) => {
  const db = readDB();
  const totalRevenue = (db.payments||[]).reduce((s,p) => s+p.amount, 0);
  res.json({ success: true, analytics: {
    totalStudents: db.users.filter(u => u.role === 'student').length,
    totalInstructors: db.users.filter(u => u.role === 'instructor').length,
    totalCourses: db.courses.filter(c => c.isPublished).length,
    totalEnrollments: db.enrollments.length,
    totalRevenue,
    averageRating: db.courses.filter(c=>c.rating>0).reduce((s,c)=>s+c.rating,0) / (db.courses.filter(c=>c.rating>0).length||1),
    topCourses: db.courses.sort((a,b)=>b.studentsCount-a.studentsCount).slice(0,5).map(c=>({ id:c.id,title:c.title,studentsCount:c.studentsCount,rating:c.rating }))
  }});
});

app.get('/api/instructor/analytics', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const instId = req.user.role === 'instructor' ? req.user.id : (req.query.instructorId || req.user.id);
  const courses = db.courses.filter(c => c.instructorId === instId); // all courses including drafts
  const payments = (db.payments||[]).filter(p => courses.map(c=>c.id).includes(p.courseId));
  res.json({ success: true, analytics: {
    totalCourses: courses.length,
    publishedCourses: courses.filter(c=>c.isPublished).length,
    totalStudents: courses.reduce((s,c)=>s+(c.studentsCount||0),0),
    totalRevenue: payments.reduce((s,p)=>s+p.amount,0),
    averageRating: courses.filter(c=>c.rating>0).reduce((s,c)=>s+c.rating,0) / (courses.filter(c=>c.rating>0).length||1),
    courses: courses.map(c => ({ id:c.id,title:c.title,titleEn:c.titleEn,studentsCount:c.studentsCount,rating:c.rating,isPublished:c.isPublished, revenue: payments.filter(p=>p.courseId===c.id).reduce((s,p)=>s+p.amount,0) }))
  }});
});

// ════════════════════════════════════════════════════════════════
// MISC
// ════════════════════════════════════════════════════════════════
app.get('/api/achievements', (req, res) => { const db = readDB(); res.json({ success: true, achievements: db.achievements }); });
app.get('/api/leaderboard', (req, res) => {
  const db = readDB();
  const lb = db.users.filter(u=>u.role==='student'&&u.isActive).map(({password,...u})=>u).sort((a,b)=>(b.points||0)-(a.points||0)).slice(0,10);
  res.json({ success: true, leaderboard: lb });
});
app.get('/api/health', (req, res) => res.json({ success: true, message: '✅ Ertiqaa API Running', port: PORT }));

// Upload general
app.post('/api/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'لا يوجد ملف' });
  res.json({ success: true, url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

// ── Start ───────────────────────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// AI PROXY — Claude API (avoids CORS in browser)
// ════════════════════════════════════════════════════════════════
app.post('/api/ai/chat', auth, (req, res) => {
  const https = require('https');
  const apiKey = process.env.ANTHROPIC_API_KEY || '';
  
  if (!apiKey) {
    // Smart AI fallback that actually answers the question
    const msgs = req.body.messages || [];
    const q = msgs.slice(-1)[0]?.content || '';
    const isAr = /[\u0600-\u06FF]/.test(q);
    const ql = q.toLowerCase();

    let reply = '';
    
    // Primavera P6 questions
    if (ql.includes('primavera') || ql.includes('p6') || ql.includes('برنامج') && ql.includes('مشروع')) {
      reply = isAr
        ? `Primavera P6 هو برنامج متخصص لإدارة وجدولة المشاريع الهندسية والإنشائية.\n\n**المفاهيم الأساسية:**\n• WBS (Work Breakdown Structure) - هيكل تقسيم العمل\n• Activities - الأنشطة والمهام\n• Resources - الموارد البشرية والمادية\n• Baseline - خط الأساس للمقارنة\n• Critical Path - المسار الحرج\n\nهل تريد شرحاً تفصيلياً لأي من هذه المفاهيم؟`
        : `Primavera P6 is specialized project scheduling software for engineering and construction.\n\n**Key Concepts:**\n• WBS - Work Breakdown Structure\n• Activities & Milestones\n• Resources (Labor, Material, Equipment)\n• Baseline Comparison\n• Critical Path Method (CPM)\n\nWould you like details on any of these?`;
    }
    // API questions  
    else if (ql.includes('api') || ql.includes('endpoint') || ql.includes('rest')) {
      reply = isAr
        ? `**API (Application Programming Interface)** هو واجهة تتيح للتطبيقات التواصل مع بعضها.\n\n**أنواع HTTP Methods:**\n• GET - جلب البيانات\n• POST - إرسال/إنشاء بيانات جديدة\n• PUT/PATCH - تحديث بيانات\n• DELETE - حذف بيانات\n\n**مثال REST API:**\nGET /api/courses → يجلب قائمة الدورات\nPOST /api/courses → ينشئ دورة جديدة\n\nما الذي تريد بناءه بالتحديد؟`
        : `**API (Application Programming Interface)** lets applications communicate with each other.\n\n**HTTP Methods:**\n• GET - Fetch data\n• POST - Create new data\n• PUT/PATCH - Update data\n• DELETE - Remove data\n\n**Example:**\nGET /api/courses → fetch all courses\nPOST /api/courses → create new course\n\nWhat are you building?`;
    }
    // React questions
    else if (ql.includes('react') || ql.includes('component') || ql.includes('hook') || ql.includes('usestate')) {
      reply = isAr
        ? `**React** مكتبة JavaScript لبناء واجهات المستخدم.\n\n**أهم المفاهيم:**\n\`\`\`jsx\n// Component\nfunction MyCard({ title, price }) {\n  const [clicked, setClicked] = useState(false);\n  return (\n    <div onClick={() => setClicked(true)}>\n      <h2>{title}</h2>\n      <p>{price} $</p>\n    </div>\n  );\n}\n\`\`\`\n\n**Hooks الأساسية:**\n• useState - إدارة الحالة\n• useEffect - التأثيرات الجانبية\n• useContext - مشاركة البيانات`
        : `**React** is a JavaScript library for building UIs.\n\n\`\`\`jsx\nfunction MyCard({ title, price }) {\n  const [clicked, setClicked] = useState(false);\n  return <div onClick={() => setClicked(true)}><h2>{title}</h2></div>;\n}\n\`\`\`\n\n**Core Hooks:**\n• useState - state management\n• useEffect - side effects\n• useContext - shared data`;
    }
    // Node.js / Express
    else if (ql.includes('node') || ql.includes('express') || ql.includes('server') || ql.includes('خادم')) {
      reply = isAr
        ? `**Node.js** بيئة تشغيل JavaScript على الخادم.\n\n\`\`\`javascript\nconst express = require('express');\nconst app = express();\n\napp.get('/api/hello', (req, res) => {\n  res.json({ message: 'مرحباً من السيرفر!' });\n});\n\napp.listen(3000, () => console.log('Server running'));\n\`\`\`\n\n**المزايا:**\n• سريع وخفيف الوزن\n• نفس اللغة (JS) في الجهتين\n• مكتبات npm ضخمة`
        : `**Node.js** is JavaScript on the server side.\n\n\`\`\`js\nconst express = require('express');\nconst app = express();\napp.get('/api/hello', (req,res) => res.json({msg:'Hello!'}));\napp.listen(3000);\n\`\`\`\n\n**Advantages:**\n• Fast & lightweight\n• Same language (JS) frontend + backend\n• Huge npm ecosystem`;
    }
    // SQL / Database
    else if (ql.includes('sql') || ql.includes('database') || ql.includes('قاعدة بيانات') || ql.includes('mysql')) {
      reply = isAr
        ? `**SQL** لغة للتعامل مع قواعد البيانات العلائقية.\n\n\`\`\`sql\n-- استعلام أساسي\nSELECT * FROM courses WHERE price > 0;\n\n-- إنشاء جدول\nCREATE TABLE students (\n  id INT PRIMARY KEY,\n  name VARCHAR(100),\n  email VARCHAR(150) UNIQUE\n);\n\n-- إدخال بيانات\nINSERT INTO students (name, email)\nVALUES ('خالد', 'khalid@test.com');\n\`\`\``
        : `**SQL** is the language for relational databases.\n\n\`\`\`sql\nSELECT * FROM courses WHERE price > 0;\nINSERT INTO students (name) VALUES ('John');\nUPDATE courses SET price = 49 WHERE id = 1;\nDELETE FROM users WHERE inactive = 1;\n\`\`\``;
    }
    // Python
    else if (ql.includes('python') || ql.includes('بايثون')) {
      reply = isAr
        ? `**Python** لغة برمجة متعددة الاستخدامات، مثالية للذكاء الاصطناعي وتحليل البيانات.\n\n\`\`\`python\n# قائمة وعمليات أساسية\nstudents = ['خالد', 'سارة', 'أحمد']\nfor student in students:\n    print(f'مرحباً {student}')\n\n# دالة\ndef calculate_avg(grades):\n    return sum(grades) / len(grades)\n\nprint(calculate_avg([90, 85, 92, 78]))\n\`\`\``
        : `**Python** is versatile — great for AI, data science, and web.\n\n\`\`\`python\nstudents = ['John', 'Sara', 'Ahmed']\nfor s in students:\n    print(f'Hello {s}')\n\ndef avg(grades):\n    return sum(grades)/len(grades)\n\`\`\``;
    }
    // Certificate questions
    else if (ql.includes('شهاد') || ql.includes('certif') || ql.includes('إتمام') || ql.includes('complete')) {
      reply = isAr
        ? `**للحصول على شهادتك:**\n1. أكمل جميع محاضرات الدورة (التقدم = 100%)\n2. اجتز الاختبارات إن وجدت\n3. انقر زر "احصل على الشهادة" في لوحة تحكمك\n4. ستحصل على شهادة رقمية برمز QR للتحقق\n\nالشهادات تُضاف تلقائياً إلى قسم "شهاداتي" في لوحة الطالب. 🏆`
        : `**To get your certificate:**\n1. Complete all course lectures (100% progress)\n2. Pass any quizzes\n3. Click "Get Certificate" in your dashboard\n4. You'll receive a digital certificate with QR code\n\nCertificates appear automatically in "My Certificates" section. 🏆`;
    }
    // General greeting / intro
    else if (ql.length < 15 || ql.includes('مرحب') || ql.includes('hello') || ql.includes('hi') || ql.includes('كيف حالك')) {
      reply = isAr
        ? `مرحباً! أنا مساعد أكاديمية ارتقاء التعليمي 🤖\n\nأستطيع مساعدتك في:\n• **Primavera P6** - جدولة وإدارة المشاريع\n• **البرمجة** - React, Node.js, Python, SQL\n• **الدورات** - كيفية التسجيل والحصول على الشهادات\n• **أسئلة تقنية** - API, Databases, Algorithms\n\nاسألني عن أي شيء! 💡`
        : `Hello! I'm Ertiqaa Academy's AI assistant 🤖\n\nI can help with:\n• **Primavera P6** - Project scheduling & management\n• **Programming** - React, Node.js, Python, SQL\n• **Courses** - How to enroll and get certificates\n• **Technical Q&A** - APIs, Databases, Algorithms\n\nAsk me anything! 💡`;
    }
    // Default - try to be helpful based on keywords
    else {
      const topic = q.slice(0, 40);
      reply = isAr
        ? `سؤال جيد عن "${topic}"!\n\nلمساعدتك بشكل أفضل، هل تقصد:\n• موضوع تقني في البرمجة أو الكود؟\n• شيء يخص دوراتك أو تقدمك؟\n• مفهوم في Primavera P6 أو إدارة المشاريع؟\n\nوضّح سؤالك أكثر وسأعطيك إجابة تفصيلية مع أمثلة عملية 💡`
        : `Good question about "${topic}"!\n\nTo help better, do you mean:\n• A programming or coding topic?\n• Something about your courses or progress?\n• A Primavera P6 / project management concept?\n\nPlease elaborate and I'll give a detailed answer with examples 💡`;
    }
    
    return res.json({ content: [{ type: 'text', text: reply }] });
  }

  const body = JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    system: req.body.system || 'You are a helpful educational assistant.',
    messages: req.body.messages || []
  });

  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      'x-api-key': apiKey
    }
  };

  const apiReq = https.request(options, (apiRes) => {
    let data = '';
    apiRes.on('data', chunk => data += chunk);
    apiRes.on('end', () => {
      try { res.json(JSON.parse(data)); }
      catch { res.status(500).json({ error: 'Parse error' }); }
    });
  });
  apiReq.on('error', err => res.status(500).json({ error: err.message }));
  apiReq.write(body);
  apiReq.end();
});

// ════════════════════════════════════════════════════════════════
// MESSAGING SYSTEM (Instructor <-> Student)
// ════════════════════════════════════════════════════════════════
app.get('/api/messages/conversations', auth, (req, res) => {
  const db = readDB();
  const msgs = db.messages || [];
  const uid = req.user.id;
  // Get unique conversations
  const convMap = {};
  msgs.filter(m => m.from === uid || m.to === uid).forEach(m => {
    const otherId = m.from === uid ? m.to : m.from;
    if (!convMap[otherId] || new Date(m.createdAt) > new Date(convMap[otherId].lastAt)) {
      const other = db.users.find(u => u.id === otherId);
      convMap[otherId] = { userId: otherId, name: other?.name || 'Unknown', avatar: other?.avatar || '?', color: other?.color || '#3B82F6', role: other?.role, lastMessage: m.text, lastAt: m.createdAt, unread: msgs.filter(x => x.from === otherId && x.to === uid && !x.read).length };
    }
  });
  res.json({ success: true, conversations: Object.values(convMap).sort((a,b) => new Date(b.lastAt) - new Date(a.lastAt)) });
});

app.get('/api/messages/:userId', auth, (req, res) => {
  const db = readDB();
  const uid = req.user.id;
  const other = req.params.userId;
  const msgs = (db.messages || []).filter(m => (m.from===uid && m.to===other) || (m.from===other && m.to===uid));
  // Mark as read
  msgs.forEach(m => { if (m.to === uid) m.read = true; });
  writeDB(db);
  res.json({ success: true, messages: msgs.sort((a,b) => new Date(a.createdAt)-new Date(b.createdAt)) });
});

app.post('/api/messages', auth, (req, res) => {
  const db = readDB();
  const { to, text } = req.body;
  if (!to || !text?.trim()) return res.status(400).json({ error: 'Missing fields' });
  const msg = { id: `msg-${uuidv4().slice(0,8)}`, from: req.user.id, to, text: text.trim(), read: false, createdAt: new Date().toISOString() };
  if (!db.messages) db.messages = [];
  db.messages.push(msg);
  writeDB(db);
  res.status(201).json({ success: true, message: msg });
});

// ════════════════════════════════════════════════════════════════
// LECTURE DELETE & EDIT
// ════════════════════════════════════════════════════════════════
app.delete('/api/courses/:id/sections/:secId/lectures/:lecId', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  const sec = (course.curriculum||[]).find(s => s.id === req.params.secId);
  if (!sec) return res.status(404).json({ error: 'الوحدة غير موجودة' });
  sec.lectures = (sec.lectures||[]).filter(l => l.id !== req.params.lecId);
  writeDB(db);
  res.json({ success: true });
});

app.put('/api/courses/:id/sections/:secId/lectures/:lecId', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  const sec = (course?.curriculum||[]).find(s => s.id === req.params.secId);
  const lec = (sec?.lectures||[]).find(l => l.id === req.params.lecId);
  if (!lec) return res.status(404).json({ error: 'غير موجود' });
  Object.assign(lec, req.body);
  writeDB(db);
  res.json({ success: true, lecture: lec });
});

app.delete('/api/courses/:id/sections/:secId', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'غير موجود' });
  course.curriculum = (course.curriculum||[]).filter(s => s.id !== req.params.secId);
  writeDB(db);
  res.json({ success: true });
});

// ════════════════════════════════════════════════════════════════
// PAYMENT — Enhanced with gateway simulation
// ════════════════════════════════════════════════════════════════
app.post('/api/payments/process', auth, async (req, res) => {
  try {
    const { courseId, paymentMethod, couponCode } = req.body;
    const db = readDB();
    const course = db.courses.find(c => c.id === courseId);
    if (!course) return res.status(404).json({ error: 'الدورة غير موجودة' });
    if (db.enrollments.find(e => e.userId === req.user.id && e.courseId === courseId))
      return res.status(409).json({ error: 'مسجّل مسبقاً' });

    let finalPrice = course.price;
    if (couponCode) {
      const c = (db.coupons||[]).find(c => c.code === couponCode && c.isActive && c.usageCount < c.maxUsage);
      if (c) { finalPrice = finalPrice * (1 - c.discountValue/100); c.usageCount++; }
    }

    const settings = db.paymentSettings || { instructorShare: 80, platformShare: 20 };
    const instructorEarnings = parseFloat((finalPrice * settings.instructorShare / 100).toFixed(2));
    const platformEarnings = parseFloat((finalPrice * settings.platformShare / 100).toFixed(2));

    const payment = {
      id: `pay-${uuidv4().slice(0,8)}`,
      userId: req.user.id, userName: req.user.name,
      courseId, courseTitle: course.title,
      instructorId: course.instructorId,
      amount: parseFloat(finalPrice.toFixed(2)),
      originalPrice: course.price, couponCode,
      paymentMethod: paymentMethod || 'card',
      instructorEarnings, platformEarnings,
      status: 'completed',
      invoiceNumber: `INV-${new Date().getFullYear()}-${String((db.payments||[]).length+1).padStart(5,'0')}`,
      createdAt: new Date().toISOString()
    };
    if (!db.payments) db.payments = [];
    db.payments.push(payment);
    db.enrollments.push({ id: `enr-${uuidv4().slice(0,8)}`, userId: req.user.id, courseId, progress: 0, completedLectures: [], enrolledAt: new Date().toISOString() });
    if (course) course.studentsCount = (course.studentsCount||0) + 1;

    // Instructor wallet
    if (!db.wallets) db.wallets = [];
    let wallet = db.wallets.find(w => w.userId === course.instructorId);
    if (!wallet) { wallet = { userId: course.instructorId, balance: 0, totalRevenue: 0, totalWithdrawn: 0, pendingRevenue: 0, transactions: [] }; db.wallets.push(wallet); }
    wallet.balance = parseFloat((wallet.balance + instructorEarnings).toFixed(2));
    wallet.totalRevenue = parseFloat((wallet.totalRevenue + instructorEarnings).toFixed(2));
    wallet.transactions.push({ id: `tx-${uuidv4().slice(0,8)}`, type: 'credit', amount: instructorEarnings, description: `بيع: ${course.title}`, date: new Date().toISOString() });

    writeDB(db);
    res.status(201).json({ success: true, payment, invoiceNumber: payment.invoiceNumber });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/payments/my', auth, (req, res) => {
  const db = readDB();
  const payments = (db.payments||[]).filter(p => p.userId === req.user.id).map(p => ({ ...p, course: db.courses.find(c => c.id === p.courseId) }));
  res.json({ success: true, payments });
});

// Payment settings
app.get('/api/payment-settings', auth, (req, res) => {
  const db = readDB();
  res.json({ success: true, settings: db.paymentSettings || { instructorShare: 80, platformShare: 20, currency: 'USD' } });
});
app.put('/api/payment-settings', auth, adminOnly, (req, res) => {
  const db = readDB();
  db.paymentSettings = { ...req.body, updatedAt: new Date().toISOString() };
  writeDB(db);
  res.json({ success: true, settings: db.paymentSettings });
});

// Wallet
app.get('/api/wallet/my', auth, (req, res) => {
  const db = readDB();
  let wallet = (db.wallets||[]).find(w => w.userId === req.user.id);
  if (!wallet) { wallet = { userId: req.user.id, balance: 0, totalRevenue: 0, totalWithdrawn: 0, pendingRevenue: 0, transactions: [] }; if(!db.wallets) db.wallets=[]; db.wallets.push(wallet); writeDB(db); }
  res.json({ success: true, wallet });
});

// Withdrawals
app.post('/api/withdrawals', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const { amount, method, accountDetails } = req.body;
  const wallet = (db.wallets||[]).find(w => w.userId === req.user.id);
  if (!wallet || wallet.balance < parseFloat(amount)) return res.status(400).json({ error: 'الرصيد غير كافٍ' });
  const wd = { id: `wd-${uuidv4().slice(0,8)}`, userId: req.user.id, userName: req.user.name, amount: parseFloat(amount), method, accountDetails, status: 'pending', requestedAt: new Date().toISOString(), processedAt: null, note: '' };
  if (!db.withdrawals) db.withdrawals = [];
  db.withdrawals.push(wd);
  wallet.balance -= parseFloat(amount);
  wallet.pendingRevenue = (wallet.pendingRevenue||0) + parseFloat(amount);
  writeDB(db);
  res.status(201).json({ success: true, withdrawal: wd });
});
app.get('/api/withdrawals/my', auth, (req, res) => { const db = readDB(); res.json({ success: true, withdrawals: (db.withdrawals||[]).filter(w=>w.userId===req.user.id) }); });
app.get('/api/withdrawals', auth, adminOnly, (req, res) => { const db = readDB(); res.json({ success: true, withdrawals: db.withdrawals||[] }); });
app.put('/api/withdrawals/:id', auth, adminOnly, (req, res) => {
  const db = readDB();
  const wd = (db.withdrawals||[]).find(w=>w.id===req.params.id);
  if (!wd) return res.status(404).json({ error: 'غير موجود' });
  const prev = wd.status;
  wd.status = req.body.status; wd.note = req.body.note||''; wd.processedAt = new Date().toISOString();
  const wallet = (db.wallets||[]).find(w=>w.userId===wd.userId);
  if (wallet) {
    if (wd.status==='rejected' && prev==='pending') { wallet.balance+=wd.amount; wallet.pendingRevenue=Math.max(0,(wallet.pendingRevenue||0)-wd.amount); }
    if (wd.status==='paid' && prev==='pending') { wallet.totalWithdrawn=(wallet.totalWithdrawn||0)+wd.amount; wallet.pendingRevenue=Math.max(0,(wallet.pendingRevenue||0)-wd.amount); }
  }
  writeDB(db); res.json({ success: true, withdrawal: wd });
});

// Admin finance
app.get('/api/admin/finance', auth, adminOnly, (req, res) => {
  const db = readDB();
  const payments = db.payments||[];
  const withdrawals = db.withdrawals||[];
  res.json({ success: true, finance: {
    totalRevenue: payments.reduce((s,p)=>s+p.amount,0),
    platformRevenue: payments.reduce((s,p)=>s+(p.platformEarnings||0),0),
    instructorRevenue: payments.reduce((s,p)=>s+(p.instructorEarnings||0),0),
    totalTransactions: payments.length,
    pendingWithdrawals: withdrawals.filter(w=>w.status==='pending').reduce((s,w)=>s+w.amount,0),
    recentPayments: payments.slice(-10).reverse(),
    settings: db.paymentSettings||{instructorShare:80,platformShare:20}
  }});
});

// ════════════════════════════════════════════════════════════════
// BLOG CRUD (Admin + Instructor can add/edit/delete articles)
// ════════════════════════════════════════════════════════════════
app.post('/api/blog', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const { title, titleEn, excerpt, excerptEn, content, contentEn, thumbnail, thumbnailColor, readTime, categoryId } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'العنوان مطلوب' });
  const post = {
    id: `blog-${uuidv4().slice(0,8)}`,
    title: title.trim(), titleEn: (titleEn||'').trim(),
    slug: title.trim().toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'') + '-' + Date.now(),
    excerpt: (excerpt||'').trim(), excerptEn: (excerptEn||'').trim(),
    content: (content||'').trim(), contentEn: (contentEn||'').trim(),
    thumbnail: thumbnail || '📝', thumbnailColor: thumbnailColor || 'blue',
    readTime: readTime || 5, categoryId: categoryId || '',
    authorId: req.user.id, isPublished: req.body.isPublished !== false,
    createdAt: new Date().toISOString()
  };
  if (!db.blog) db.blog = [];
  db.blog.push(post);
  writeDB(db);
  res.status(201).json({ success: true, post });
});

app.put('/api/blog/:id', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const idx = (db.blog||[]).findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'غير موجود' });
  db.blog[idx] = { ...db.blog[idx], ...req.body, id: db.blog[idx].id };
  writeDB(db);
  res.json({ success: true, post: db.blog[idx] });
});

app.delete('/api/blog/:id', auth, instructorOrAdmin, (req, res) => {
  const db = readDB();
  const before = (db.blog||[]).length;
  db.blog = (db.blog||[]).filter(b => b.id !== req.params.id);
  if (db.blog.length === before) return res.status(404).json({ error: 'غير موجود' });
  writeDB(db);
  res.json({ success: true });
});

// ════════════════════════════════════════════════════════════════
// EXPORT (Admin — CSV/JSON)
// ════════════════════════════════════════════════════════════════
app.get('/api/admin/export/:type', auth, adminOnly, (req, res) => {
  const db = readDB();
  const type = req.params.type; // payments | users | courses | withdrawals
  const fmt  = req.query.format || 'csv'; // csv | json

  let data = [];
  let filename = type;
  
  if (type === 'payments') {
    data = (db.payments||[]).map(p => ({
      'رقم الفاتورة': p.invoiceNumber||'', 'الطالب': p.userName||'', 'الدورة': p.courseTitle||'',
      'المبلغ': p.amount||0, 'طريقة الدفع': p.paymentMethod||'', 'التاريخ': p.createdAt?.slice(0,10)||'',
      'حصة المدرب': p.instructorEarnings||0, 'حصة المنصة': p.platformEarnings||0
    }));
  } else if (type === 'users') {
    data = db.users.map(u => ({ 'الاسم': u.name||'', 'الإيميل': u.email||'', 'الدور': u.role||'', 'النقاط': u.points||0, 'تاريخ الانضمام': u.createdAt?.slice(0,10)||'' }));
  } else if (type === 'courses') {
    data = db.courses.map(c => ({ 'عنوان الدورة': c.title||'', 'السعر': c.price||0, 'الطلاب': c.studentsCount||0, 'التقييم': c.rating||0, 'الحالة': c.isPublished?'منشور':'مسودة' }));
  } else if (type === 'withdrawals') {
    data = (db.withdrawals||[]).map(w => ({ 'المدرب': w.userName||'', 'المبلغ': w.amount||0, 'الطريقة': w.method||'', 'الحالة': w.status||'', 'التاريخ': w.requestedAt?.slice(0,10)||'' }));
  } else {
    return res.status(400).json({ error: 'نوع غير معروف' });
  }

  if (fmt === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
    return res.send(JSON.stringify(data, null, 2));
  }

  // CSV
  if (!data.length) return res.send('لا توجد بيانات');
  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(','), ...data.map(row => headers.map(h => `"${String(row[h]||'').replace(/"/g,'""')}"`).join(','))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
  res.send('\uFEFF' + csvRows.join('\n')); // BOM for Excel Arabic
});

app.listen(PORT, () => {
  console.log('\n====================================');
  console.log(` Ertiqaa Academy - Backend`);
  console.log(` http://localhost:${PORT}`);
  console.log('====================================');
  console.log(' admin@ertiqaa.iq      | password');
  console.log(' instructor@ertiqaa.iq | password');
  console.log(' student@ertiqaa.iq    | password\n');
});
