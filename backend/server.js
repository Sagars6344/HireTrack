require('dotenv').config();
const express = require('express'), cors = require('cors'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const mongoose = require('mongoose'), multer = require('multer'), { PDFParse } = require('pdf-parse');
const { User, Job, Application, Notification, Message } = require('./models');
const { analyze, extract } = require('./ml');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const SECRET = process.env.JWT_SECRET || 'dev-secret';
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) { console.error('JWT_SECRET must be set in production'); process.exit(1); }

// Allowed frontend origins. Set CLIENT_URL (or CLIENT_ORIGIN) on Render, e.g. https://hire-track-delta.vercel.app
// Several origins can be given separated by commas. Trailing "/" is removed automatically.
const origins = (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json());

// ---------- helpers ----------
const wrap = (f) => (q, s, n) => Promise.resolve(f(q, s, n)).catch((e) => s.status(500).json({ error: e.message }));
const norm = (a) => (Array.isArray(a) ? a : String(a || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
const pub = (u) => { const o = u.toObject(); o.hasResume = !!o.resumeText; delete o.password; delete o.resumeText; return o; };
const token = (u) => jwt.sign({ id: u._id }, SECRET, { expiresIn: '7d' });
const match = (u, j) => (j.skills.length ? Math.round((100 * j.skills.filter((s) => u.skills.includes(s)).length) / j.skills.length) : 0);
const auth = (...roles) => wrap(async (q, s, n) => {
  try {
    const { id } = jwt.verify((q.headers.authorization || '').replace('Bearer ', ''), SECRET);
    q.user = await User.findById(id); if (!q.user) throw new Error();
  } catch { return s.status(401).json({ error: 'Please login' }); }
  if (roles.length && !roles.includes(q.user.role)) return s.status(403).json({ error: 'Not allowed' });
  n();
});

app.get('/', (q, s) => s.json({ app: 'HireTrack API', ok: true }));
app.get('/api/health', (q, s) => s.json({ status: 'ok' }));

// ---------- auth & profile ----------
app.post('/api/auth/register', wrap(async (q, s) => {
  const { name, email, password, role } = q.body;
  if (!name || !email || !password || password.length < 6) return s.status(400).json({ error: 'Name, email and 6+ char password required' });
  if (await User.findOne({ email: email.toLowerCase() })) return s.status(409).json({ error: 'Email already registered' });
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10), role: role === 'recruiter' ? 'recruiter' : 'student' });
  s.json({ token: token(u), user: pub(u) });
}));
app.post('/api/auth/login', wrap(async (q, s) => {
  const u = await User.findOne({ email: String(q.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(q.body.password || '', u.password))) return s.status(401).json({ error: 'Invalid email or password' });
  s.json({ token: token(u), user: pub(u) });
}));
app.get('/api/me', auth(), wrap(async (q, s) => {
  const o = pub(q.user);
  if (q.user.role === 'recruiter') o.followers = await User.countDocuments({ following: q.user._id });
  s.json(o);
}));
app.put('/api/me', auth(), wrap(async (q, s) => {
  const { name, bio, education, skills } = q.body;
  if (name) q.user.name = name;
  if (bio !== undefined) q.user.bio = bio;
  if (education !== undefined) q.user.education = education;
  if (skills !== undefined) q.user.skills = norm(skills);
  await q.user.save(); s.json(pub(q.user));
}));
app.post('/api/me/resume', auth('student'), upload.single('resume'), wrap(async (q, s) => {
  if (!q.file || q.file.mimetype !== 'application/pdf') return s.status(400).json({ error: 'Please upload a PDF resume' });
  const parser = new PDFParse({ data: q.file.buffer });
  let text = '';
  try { text = (await parser.getText()).text || ''; } finally { await parser.destroy().catch(() => {}); }
  if (text.trim().length < 20) return s.status(400).json({ error: 'Could not read text from this PDF (is it a scanned image?)' });
  const found = extract(text);
  q.user.resumeText = text.slice(0, 20000); q.user.resumeName = q.file.originalname;
  q.user.skills = [...new Set([...q.user.skills, ...found])];
  await q.user.save(); s.json({ user: pub(q.user), detected: found });
}));

// ---------- jobs ----------
app.get('/api/jobs', auth(), wrap(async (q, s) => {
  const f = {};
  if (q.query.q) { const r = new RegExp(String(q.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); f.$or = [{ title: r }, { company: r }, { skills: r }]; }
  if (q.user.role === 'recruiter') f.recruiter = q.user._id;
  const jobs = await Job.find(f).sort('-createdAt').lean();
  const applied = new Set((await Application.find({ student: q.user._id })).map((a) => String(a.job)));
  const counts = Object.fromEntries((await Application.aggregate([{ $group: { _id: '$job', n: { $sum: 1 } } }])).map((c) => [String(c._id), c.n]));
  const out = jobs.map((j) => ({ ...j, match: q.user.role === 'student' ? match(q.user, j) : undefined, applied: applied.has(String(j._id)), applicants: counts[String(j._id)] || 0 }));
  s.json(out.sort((a, b) => (b.match || 0) - (a.match || 0)));
}));
app.post('/api/jobs', auth('recruiter', 'admin'), wrap(async (q, s) => {
  const { title, company, location, type, skills, description } = q.body;
  if (!title || !company) return s.status(400).json({ error: 'Title and company required' });
  const job = await Job.create({ recruiter: q.user._id, title, company, location: location || 'Remote', type: type || 'Full-time', skills: norm(skills), description });
  // notify everyone who follows this recruiter
  const followers = await User.find({ following: q.user._id }).select('_id');
  if (followers.length) await Notification.insertMany(followers.map((f) => ({ user: f._id, type: 'job', title: `New job from ${q.user.name}`, message: `${job.title} · ${job.company} (${job.location})`, page: 'jobs' })));
  s.json(job);
}));
app.delete('/api/jobs/:id', auth('recruiter', 'admin'), wrap(async (q, s) => {
  const f = { _id: q.params.id, ...(q.user.role === 'admin' ? {} : { recruiter: q.user._id }) };
  if ((await Job.deleteOne(f)).deletedCount) await Application.deleteMany({ job: q.params.id });
  s.json({ ok: true });
}));

// ---------- applications (ML-scored) ----------
app.post('/api/jobs/:id/apply', auth('student'), wrap(async (q, s) => {
  const job = await Job.findById(q.params.id);
  if (!job) return s.status(404).json({ error: 'Job not found' });
  if (await Application.findOne({ job: job._id, student: q.user._id })) return s.status(409).json({ error: 'Already applied' });
  const r = await analyze({ resumeText: q.user.resumeText || q.user.skills.join(' '), jobText: `${job.title} ${job.description}`, jobSkills: job.skills });
  const appl = await Application.create({ job: job._id, student: q.user._id, score: r.score, missing: r.missing });
  await Notification.create({ user: job.recruiter, type: 'applicant', title: 'New applicant', message: `${q.user.name} applied for ${job.title} (${r.score}% match)`, page: 'apps' });
  s.json(appl);
}));
app.get('/api/applications', auth(), wrap(async (q, s) => {
  let f = {};
  if (q.user.role === 'student') f.student = q.user._id;
  if (q.user.role === 'recruiter') f.job = { $in: (await Job.find({ recruiter: q.user._id }).select('_id')).map((j) => j._id) };
  s.json(await Application.find(f).sort('-createdAt').populate('job', 'title company recruiter').populate('student', 'name email skills education resumeName'));
}));
app.patch('/api/applications/:id', auth('recruiter', 'admin'), wrap(async (q, s) => {
  const status = q.body.status;
  if (!['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'].includes(status)) return s.status(400).json({ error: 'Invalid status' });
  const a = await Application.findById(q.params.id).populate('job', 'title company recruiter');
  if (!a) return s.status(404).json({ error: 'Application not found' });
  if (q.user.role === 'recruiter' && String(a.job.recruiter) !== String(q.user._id)) return s.status(403).json({ error: 'Not your job' });
  if (a.status !== status) {
    a.status = status; await a.save();
    const { title, company } = a.job;
    const T = {
      Selected: ['🏆 You are selected!', `Congratulations! ${company} selected you for ${title}.`],
      Shortlisted: ['⭐ You are shortlisted', `You were shortlisted for ${title} at ${company}.`],
      Interview: ['🎤 Interview invite', `${company} wants to interview you for ${title}.`],
      Rejected: ['Application update', `Your application for ${title} at ${company} was not taken forward. Keep going!`],
    }[status];
    if (T) await Notification.create({ user: a.student, type: 'status', title: T[0], message: T[1], page: 'apps' });
  }
  s.json(a);
}));

// ---------- follow recruiters (LinkedIn-style) ----------
app.get('/api/recruiters', auth('student'), wrap(async (q, s) => {
  const recs = await User.find({ role: 'recruiter' }).lean();
  const jobs = Object.fromEntries((await Job.aggregate([{ $group: { _id: '$recruiter', n: { $sum: 1 }, company: { $first: '$company' } } }])).map((x) => [String(x._id), x]));
  const fol = Object.fromEntries((await User.aggregate([{ $unwind: '$following' }, { $group: { _id: '$following', n: { $sum: 1 } } }])).map((x) => [String(x._id), x.n]));
  const mine = new Set(q.user.following.map(String));
  s.json(recs.map((r) => ({ _id: r._id, name: r.name, bio: r.bio, company: jobs[String(r._id)]?.company || r.name, jobs: jobs[String(r._id)]?.n || 0, followers: fol[String(r._id)] || 0, following: mine.has(String(r._id)) })));
}));
app.post('/api/recruiters/:id/follow', auth('student'), wrap(async (q, s) => {
  const r = await User.findOne({ _id: q.params.id, role: 'recruiter' });
  if (!r) return s.status(404).json({ error: 'Recruiter not found' });
  const had = q.user.following.some((x) => String(x) === String(r._id));
  await User.updateOne({ _id: q.user._id }, { $addToSet: { following: r._id } });
  if (!had) await Notification.create({ user: r._id, type: 'follow', title: 'New follower', message: `${q.user.name} started following you`, page: 'home' });
  s.json({ ok: true });
}));
app.delete('/api/recruiters/:id/follow', auth('student'), wrap(async (q, s) => {
  await User.updateOne({ _id: q.user._id }, { $pull: { following: q.params.id } });
  s.json({ ok: true });
}));

// ---------- notifications (bell) ----------
app.get('/api/notifications', auth(), wrap(async (q, s) => {
  const list = await Notification.find({ user: q.user._id }).sort('-createdAt').limit(30);
  s.json({ list, unread: await Notification.countDocuments({ user: q.user._id, read: false }) });
}));
app.patch('/api/notifications/read-all', auth(), wrap(async (q, s) => {
  await Notification.updateMany({ user: q.user._id, read: false }, { read: true }); s.json({ ok: true });
}));
app.patch('/api/notifications/:id/read', auth(), wrap(async (q, s) => {
  await Notification.updateOne({ _id: q.params.id, user: q.user._id }, { read: true }); s.json({ ok: true });
}));

// ---------- messages (student <-> HR chat) ----------
const companyOf = async (ids) => Object.fromEntries((await Job.aggregate([{ $match: { recruiter: { $in: ids } } }, { $group: { _id: '$recruiter', company: { $first: '$company' } } }])).map((x) => [String(x._id), x.company]));
const lite = (u, cm = {}) => ({ _id: u._id, name: u.name, role: u.role, company: cm[String(u._id)] });
// students can message any recruiter; a recruiter can message a student who applied to their jobs or wrote to them first
async function canChat(me, other) {
  if (!other || me.role === 'admin' || other.role === 'admin' || me.role === other.role) return false;
  if (me.role === 'student') return true;
  const jobs = await Job.find({ recruiter: me._id }).select('_id');
  if (await Application.exists({ student: other._id, job: { $in: jobs.map((j) => j._id) } })) return true;
  return !!(await Message.exists({ from: other._id, to: me._id }));
}
const chatUser = async (id) => (mongoose.isValidObjectId(id) ? User.findById(id).select('name role') : null);

app.get('/api/messages/unread', auth('student', 'recruiter'), wrap(async (q, s) => {
  s.json({ unread: await Message.countDocuments({ to: q.user._id, read: false }) });
}));
app.get('/api/messages/conversations', auth('student', 'recruiter'), wrap(async (q, s) => {
  const me = String(q.user._id);
  const msgs = await Message.find({ $or: [{ from: q.user._id }, { to: q.user._id }] }).sort('-createdAt -_id').limit(500).lean();
  const map = new Map();
  for (const m of msgs) {
    const other = String(m.from) === me ? String(m.to) : String(m.from);
    if (!map.has(other)) map.set(other, { id: other, last: m, unread: 0 });
    if (String(m.to) === me && !m.read) map.get(other).unread++;
  }
  const users = await User.find({ _id: { $in: [...map.keys()] } }).select('name role').lean();
  const cm = await companyOf(users.filter((u) => u.role === 'recruiter').map((u) => u._id));
  s.json([...map.values()].map((c) => {
    const u = users.find((x) => String(x._id) === c.id);
    return u && { user: lite(u, cm), unread: c.unread, last: { text: c.last.text, at: c.last.createdAt, mine: String(c.last.from) === me } };
  }).filter(Boolean));
}));
app.get('/api/messages/:userId', auth('student', 'recruiter'), wrap(async (q, s) => {
  const other = await chatUser(q.params.userId);
  if (!other || other.role === q.user.role || other.role === 'admin') return s.status(404).json({ error: 'User not found' });
  const msgs = await Message.find({ $or: [{ from: q.user._id, to: other._id }, { from: other._id, to: q.user._id }] }).sort('createdAt _id').limit(200).lean();
  await Message.updateMany({ from: other._id, to: q.user._id, read: false }, { read: true });
  await Notification.updateMany({ user: q.user._id, type: 'message', title: `New message from ${other.name}`, read: false }, { read: true });
  s.json({ user: lite(other, await companyOf([other._id])), messages: msgs.map((m) => ({ _id: m._id, text: m.text, mine: String(m.from) === String(q.user._id), at: m.createdAt })) });
}));
app.post('/api/messages/:userId', auth('student', 'recruiter'), wrap(async (q, s) => {
  const text = String(q.body.text || '').trim().slice(0, 1000);
  if (!text) return s.status(400).json({ error: 'Message is empty' });
  const other = await chatUser(q.params.userId);
  if (!other) return s.status(404).json({ error: 'User not found' });
  if (!(await canChat(q.user, other))) return s.status(403).json({ error: 'You can only message students who applied to your jobs' });
  const m = await Message.create({ from: q.user._id, to: other._id, text });
  const title = `New message from ${q.user.name}`; // one bell alert per unread burst
  if (!(await Notification.exists({ user: other._id, type: 'message', title, read: false }))) await Notification.create({ user: other._id, type: 'message', title, message: text.slice(0, 80), page: 'chat' });
  s.json({ _id: m._id, text: m.text, mine: true, at: m.createdAt });
}));

// ---------- admin ----------
app.get('/api/stats', auth('admin'), wrap(async (q, s) => {
  const [students, recruiters, jobs, applications, selected] = await Promise.all([
    User.countDocuments({ role: 'student' }), User.countDocuments({ role: 'recruiter' }),
    Job.countDocuments(), Application.countDocuments(), Application.countDocuments({ status: 'Selected' })]);
  s.json({ students, recruiters, jobs, applications, selected });
}));

// JSON error handler (e.g. file too large) instead of Express's default HTML page
app.use((err, q, s, n) => {
  const tooBig = err.code === 'LIMIT_FILE_SIZE';
  s.status(tooBig ? 413 : 500).json({ error: tooBig ? 'File too large (max 5MB)' : err.message });
});

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hiretrack').then(() => {
  const P = process.env.PORT || 5000;
  app.listen(P, () => console.log(`HireTrack API → http://localhost:${P}`));
}).catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });