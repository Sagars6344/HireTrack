require('dotenv').config();
const mongoose = require('mongoose'), bcrypt = require('bcryptjs');
const { User, Job, Application, Notification, Message } = require('./models');

const J = (title, company, location, type, skills, description) => ({ title, company, location, type, skills, description });
// one recruiter account per company
const COMPANIES = [
  { email: 'hr@acme.com', name: 'NovaTech Careers', bio: 'Product company building delightful web apps.', jobs: [
    J('Frontend Intern', 'NovaTech', 'Remote', 'Internship', ['react', 'javascript', 'css'], 'Build delightful UIs with React and ship features weekly.'),
    J('UI Engineer Intern', 'NovaTech', 'Remote', 'Internship', ['html', 'css', 'javascript', 'tailwind'], 'Craft pixel-perfect, accessible interfaces.')] },
  { email: 'hr@cloudnine.com', name: 'CloudNine Labs', bio: 'Cloud-native engineering studio.', jobs: [
    J('Backend Developer', 'CloudNine Labs', 'Bhopal', 'Full-time', ['node', 'express', 'mongodb'], 'Design scalable REST APIs with Node.js and MongoDB.'),
    J('DevOps Intern', 'CloudNine Labs', 'Hyderabad', 'Internship', ['docker', 'aws', 'git'], 'Automate deployments and monitor cloud infrastructure.')] },
  { email: 'hr@pixelforge.com', name: 'PixelForge', bio: 'Python-first software services company.', jobs: [
    J('Python/Django Trainee', 'PixelForge', 'Indore', 'Internship', ['python', 'django', 'sql'], 'Work on Django services used by thousands of customers.'),
    J('Flask API Developer', 'PixelForge', 'Jaipur', 'Full-time', ['python', 'flask', 'sql', 'docker'], 'Build clean Python APIs for analytics products.')] },
  { email: 'hr@dataspring.com', name: 'DataSpring', bio: 'Data and full-stack product team.', jobs: [
    J('Full Stack Developer', 'DataSpring', 'Pune', 'Full-time', ['react', 'node', 'mongodb', 'git'], 'Own features end to end across React and Node.'),
    J('Data Analyst', 'DataSpring', 'Mumbai', 'Full-time', ['sql', 'python', 'pandas'], 'Turn business data into dashboards and insights.')] },
  { email: 'hr@orbitai.com', name: 'Orbit AI', bio: 'Applied AI and NLP startup.', jobs: [
    J('Machine Learning Intern', 'Orbit AI', 'Remote', 'Internship', ['python', 'machine learning', 'pandas', 'numpy'], 'Train and evaluate NLP models for resume understanding.'),
    J('Software Engineer Trainee', 'Orbit AI', 'Chennai', 'Full-time', ['python', 'javascript', 'sql', 'git'], 'Rotate across teams and learn production engineering.')] },
  { email: 'hr@healthloop.com', name: 'HealthLoop', bio: 'Digital health apps used across India.', jobs: [
    J('React Native Developer', 'HealthLoop', 'Bengaluru', 'Full-time', ['react', 'javascript', 'typescript'], 'Build a health-tracking mobile app.'),
    J('Java Developer', 'HealthLoop', 'Noida', 'Full-time', ['java', 'sql', 'git'], 'Maintain enterprise services and improve performance.')] },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hiretrack');
  await Promise.all([User.deleteMany({}), Job.deleteMany({}), Application.deleteMany({}), Notification.deleteMany({}), Message.deleteMany({})]);
  const h = (p) => bcrypt.hashSync(p, 10);

  await User.create({ name: 'TPO Admin', email: 'admin@hiretrack.com', password: h('admin123'), role: 'admin' });
  const recs = await User.create(COMPANIES.map((c) => ({ name: c.name, email: c.email, password: h('hr12345'), role: 'recruiter', bio: c.bio })));
  const jobs = [];
  for (let i = 0; i < COMPANIES.length; i++) jobs.push(...(await Job.create(COMPANIES[i].jobs.map((j) => ({ ...j, recruiter: recs[i]._id })))));
  const by = (t) => jobs.find((j) => j.title === t)._id;

  const [demo, priya, rohan] = await User.create([
    { name: 'Demo Student', email: 'student@demo.com', password: h('student123'), skills: ['react', 'python', 'django', 'javascript'], education: 'B.Tech CSE, 2026', bio: 'Full-stack learner who loves building products.', following: [recs[0]._id, recs[2]._id] },
    { name: 'Priya Verma', email: 'priya@demo.com', password: h('student123'), skills: ['python', 'machine learning', 'pandas', 'sql'], education: 'B.Tech IT, 2026', bio: 'ML enthusiast.', following: [recs[4]._id] },
    { name: 'Rohan Mehta', email: 'rohan@demo.com', password: h('student123'), skills: ['node', 'express', 'mongodb', 'javascript', 'git'], education: 'B.Tech CSE, 2026', bio: 'Backend developer in the making.', following: [recs[1]._id, recs[3]._id] },
  ]);
  const A = (job, student, status, score, missing = []) => ({ job: by(job), student: student._id, status, score, missing });
  await Application.create([
    A('Frontend Intern', demo, 'Interview', 82, ['css']), A('Python/Django Trainee', demo, 'Shortlisted', 91),
    A('Full Stack Developer', demo, 'Applied', 54, ['node', 'mongodb', 'git']), A('Machine Learning Intern', priya, 'Selected', 88),
    A('Data Analyst', priya, 'Interview', 93), A('Backend Developer', rohan, 'Shortlisted', 95), A('Full Stack Developer', rohan, 'Applied', 71, ['react']),
  ]);
  await Notification.create([
    { user: demo._id, type: 'status', title: '🎤 Interview invite', message: 'NovaTech wants to interview you for Frontend Intern.', page: 'apps' },
    { user: demo._id, type: 'job', title: 'New job from PixelForge', message: 'Flask API Developer · PixelForge (Jaipur)', page: 'jobs' },
    { user: demo._id, type: 'status', title: '⭐ You are shortlisted', message: 'You were shortlisted for Python/Django Trainee at PixelForge.', page: 'apps', read: true },
    { user: recs[0]._id, type: 'follow', title: 'New follower', message: 'Demo Student started following you', page: 'home' },
    { user: recs[0]._id, type: 'applicant', title: 'New applicant', message: 'Demo Student applied for Frontend Intern (82% match)', page: 'apps' },
  ]);
  const chat = [
    [recs[0], demo, 'Hi! Thanks for applying to the Frontend Intern role at NovaTech. Your React projects look great.', true],
    [demo, recs[0], 'Thank you! I am really excited about this opportunity.', true],
    [recs[0], demo, 'Great! Are you free for a quick interview on Friday at 11 AM?', false],
    [recs[2], demo, 'Congrats on being shortlisted for Python/Django Trainee! We will share the next steps soon.', false],
  ];
  for (const [f, t, text, read] of chat) await Message.create({ from: f._id, to: t._id, text, read });
  console.log(`Seeded ✅  (${jobs.length} jobs, ${recs.length} recruiters, 3 students)`); process.exit(0);
})();
