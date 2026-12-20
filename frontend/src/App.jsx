import { useState, useEffect, useRef } from 'react';
import { api, getToken, setToken } from './api';

const NAV = {
  student: [['home', 'Dashboard'], ['jobs', 'Jobs'], ['companies', 'Companies'], ['apps', 'My Applications'], ['chat', 'Messages'], ['profile', 'Profile']],
  recruiter: [['home', 'Dashboard'], ['jobs', 'My Jobs'], ['post', 'Post Job'], ['apps', 'Applicants'], ['chat', 'Messages'], ['profile', 'Profile']],
  admin: [['stats', 'Dashboard'], ['jobs', 'All Jobs'], ['apps', 'Applications'], ['profile', 'Profile']],
};
const STATUS = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];
const first = (r) => (r === 'admin' ? 'stats' : 'home');
const hue = (s = 'A') => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
const Logo = ({ name = 'A' }) => <div className="lg" style={{ background: `linear-gradient(135deg,hsl(${hue(name)} 80% 55%),hsl(${(hue(name) + 50) % 360} 80% 42%))` }}>{name[0].toUpperCase()}</div>;
const Empty = ({ e = '📭', t }) => <div className="empty glass"><span>{e}</span>{t}</div>;
const Footer = () => <footer>⚡ HireTrack · Smart Job & Placement Platform · Final Year Project · Built with React, Node.js, MongoDB & Python ML</footer>;

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('home');
  const [boot, setBoot] = useState(!!getToken());
  const [msg, setMsg] = useState('');
  const [view, setView] = useState('landing'); // landing | login | register
  const [chatTo, setChatTo] = useState(null);
  const [menu, setMenu] = useState(false); // mobile hamburger menu
  useEffect(() => { setMenu(false); }, [page, user]);
  const [theme, setTheme] = useState(localStorage.getItem('ht_theme') || 'dark');
  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('ht_theme', theme); }, [theme]);
  useEffect(() => {
    if (!getToken()) return;
    api('/me').then((u) => { setUser(u); setPage(first(u.role)); }).catch(() => setToken(null)).finally(() => setBoot(false));
  }, []);

  const login = ({ token, user }) => { setToken(token); setUser(user); setPage(first(user.role)); toast('Welcome, ' + user.name + ' 🎉'); };
  const logout = () => { setToken(null); setUser(null); setView('landing'); };
  const themeBtn = <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button>;
  const Page = { home: Home, chat: Chat, companies: Companies, jobs: Jobs, apps: Apps, post: Post, stats: Stats, profile: Profile }[page];
  const openChat = (id) => { setChatTo(id); setPage('chat'); };

  return (
    <>
      <div className="blob b1" /><div className="blob b2" />
      {boot ? <p className="sub" style={{ textAlign: 'center', marginTop: '30vh' }}>⚡ Waking up the server…</p>
        : !user ? (view === 'landing' ? <Landing setView={setView} themeBtn={themeBtn} /> : <Auth key={view} reg={view === 'register'} setView={setView} onAuth={login} toast={toast} themeBtn={themeBtn} />)
        : (
          <>
              <nav>
                <span className="logo">⚡ HireTrack</span>
                <div className={'links' + (menu ? ' open' : '')}>
                  {NAV[user.role].map(([k, l]) => (k === 'chat' ? <MsgBtn key={k} label={l} active={page === k} onClick={() => setPage(k)} /> : <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}>{l}</button>))}
                  <div className="m-only">{themeBtn}<button onClick={logout}>Logout</button></div>
                </div>
                <Bell setPage={setPage} toast={toast} />
                <span className="d-only">{themeBtn}</span><button className="d-only" onClick={logout}>Logout</button>
                <button className="burger" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? '✕' : '☰'}</button>
              </nav>
            <main key={page}><Page user={user} setUser={setUser} toast={toast} setPage={setPage} chatTo={chatTo} openChat={openChat} /></main>
            <Footer />
          </>
        )}
      <div id="toast" className={msg ? 'show' : ''}>{msg}</div>
    </>
  );
}

function Landing({ setView, themeBtn }) {
  const feats = [['🎯', 'Smart Skill Matching', 'See a match % for every job based on your skills.'], ['📄', 'Resume Analyzer', 'Upload a PDF and skills are auto-detected with NLP.'],
    ['📊', 'Application Tracker', 'Follow every application from Applied to Selected.'], ['🧑‍💼', 'Recruiter Dashboard', 'Post jobs and review applicants ranked by ML score.'],
    ['🏫', 'TPO Analytics', 'Live placement stats for the whole campus.'], ['🌗', 'Dark & Light Mode', 'A smooth, modern interface that fits your style.']];
  return (
    <>
      <div className="land">
        <div className="lnav"><span className="logo">⚡ HireTrack</span>{themeBtn}
          <button className="btn ghost" onClick={() => setView('login')}>Login</button><button className="btn" onClick={() => setView('register')}>Sign up</button></div>
        <section className="hero">
          <div>
            <span className="badge">🚀 AI-powered campus placements</span>
            <h1>Get hired faster with <span className="grad">smart resume matching</span></h1>
            <p className="lead">HireTrack connects students, recruiters and the placement cell on one platform. Upload your resume, see how well you fit every job, and track each application in real time.</p>
            <div className="cta"><button className="btn" onClick={() => setView('register')}>Get started free →</button><button className="btn ghost" onClick={() => setView('login')}>I have an account</button></div>
            <div className="trust"><span>✅ ML resume scoring</span><span>✅ Skill-gap hints</span><span>✅ Live status tracking</span></div>
          </div>
          <div className="visual">
            <div className="fl a glass"><div className="row"><div><b>Frontend Intern</b><div className="sub" style={{ margin: 0 }}>NovaTech · Remote</div></div><div className="ring" style={{ '--p': 92 }}><span>92%</span></div></div><span className="tag have">react</span><span className="tag have">css</span><span className="tag">javascript</span></div>
            <div className="fl b glass"><div className="row"><b>Application update</b><span className="st Interview">Interview</span></div><p className="sub" style={{ margin: '8px 0 0' }}>CloudNine Labs invited you 🎤</p></div>
            <div className="fl c glass"><b>🧠 Resume analysed</b><p className="sub" style={{ margin: '6px 0 0' }}>8 skills detected · 2 missing for your top job</p><div className="bar"><i style={{ width: '78%' }} /></div></div>
          </div>
        </section>
        <div className="sec"><h2>Everything placements need</h2><p>One platform for students, recruiters and TPO</p></div>
        <div className="grid">{feats.map(([i, t, d], k) => <div key={t} className="card glass feat" style={{ animationDelay: k * 70 + 'ms' }}><div className="ico">{i}</div><b>{t}</b><p>{d}</p></div>)}</div>
        <div className="sec"><h2>How it works</h2><p>From sign-up to offer in 3 steps</p></div>
        <div className="steps">{[['Create your profile', 'Add skills and upload your PDF resume.'], ['Apply with confidence', 'See your match score and missing skills before you apply.'], ['Track to offer', 'Watch your status move from Applied to Selected.']].map(([t, d], i) =>
          <div key={t} className="card glass step"><div className="n">{i + 1}</div><b>{t}</b><p className="sub" style={{ margin: '6px 0 0' }}>{d}</p></div>)}</div>
        <div className="ctaban glass"><h2>Ready to land your first job?</h2><p>Join HireTrack and let your skills do the talking.</p><button className="btn" onClick={() => setView('register')}>Create free account</button></div>
      </div>
      <Footer />
    </>
  );
}

function Auth({ reg, setView, onAuth, toast, themeBtn }) {
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => { try { onAuth(await api(reg ? '/auth/register' : '/auth/login', 'POST', f)); } catch (e) { toast(e.message); } };
  return (
    <>
      <div style={{ position: 'absolute', top: 16, left: 20, right: 20, display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn ghost sm" onClick={() => setView('landing')}>← Home</button><span className="btn ghost sm">{themeBtn}</span></div>
      <div className="auth glass">
        <h1 style={{ textAlign: 'center' }}><span className="logo">⚡ HireTrack</span></h1>
        <p className="sub" style={{ textAlign: 'center' }}>{reg ? 'Create your account' : 'Welcome back! Login to continue'}</p>
        {reg && <><label>Full name</label><input value={f.name} onChange={set('name')} placeholder="Sagar Sharma" />
          <label>I am a</label><select value={f.role} onChange={set('role')}><option value="student">Student</option><option value="recruiter">Recruiter</option></select></>}
        <label>Email</label><input type="email" value={f.email} onChange={set('email')} placeholder="you@email.com" />
        <label>Password</label><input type="password" value={f.password} onChange={set('password')} placeholder="••••••••" onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <button className="btn" style={{ width: '100%', padding: 13 }} onClick={submit}>{reg ? 'Create account' : 'Login'}</button>
        <p className="sw">{reg ? 'Already registered?' : 'New here?'} <a onClick={() => setView(reg ? 'login' : 'register')}>{reg ? 'Login' : 'Sign up'}</a></p>
        {!reg && <p className="hint">Demo → student@demo.com / student123<br />hr@acme.com / hr12345 · admin@hiretrack.com / admin123</p>}
      </div>
    </>
  );
}

function JobCard({ j, i, user, onApply, onDel }) {
  const stu = user.role === 'student';
  return (
    <div className="card glass" style={{ animationDelay: i * 60 + 'ms' }}>
      <div className="row">
        <div className="row" style={{ justifyContent: 'flex-start' }}><Logo name={j.company} /><div><b style={{ fontSize: '1.05rem' }}>{j.title}</b><div className="sub" style={{ margin: '2px 0 0' }}>{j.company} · {j.location} · {j.type}</div></div></div>
        {stu && <div className="ring" style={{ '--p': j.match }}><span>{j.match}%</span></div>}
      </div>
      <p style={{ marginTop: 10, color: 'var(--mut)', fontSize: '.9rem' }}>{j.description}</p>
      <div>{j.skills.map((s) => <span key={s} className={'tag ' + (stu && user.skills.includes(s) ? 'have' : '')}>{s}</span>)}</div>
      <div className="row" style={{ marginTop: 16 }}>
        {stu ? <button className="btn sm" disabled={j.applied} onClick={() => onApply(j._id)}>{j.applied ? '✓ Applied' : 'Apply now'}</button>
          : <><span className="sub" style={{ margin: 0 }}>{j.applicants} applicant(s)</span>{onDel && <button className="btn ghost sm" onClick={() => onDel(j._id)}>Delete</button>}</>}
      </div>
    </div>
  );
}

function Home({ user, toast, setPage }) {
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [followers, setFollowers] = useState(0);
  const stu = user.role === 'student';
  const load = () => Promise.all([api('/jobs'), api('/applications')]).then(([j, a]) => { setJobs(j); setApps(a); }).catch((e) => toast(e.message));
  useEffect(() => { load(); if (user.role === 'recruiter') api('/me').then((m) => setFollowers(m.followers || 0)); }, []);
  const apply = async (id) => { try { const r = await api(`/jobs/${id}/apply`, 'POST'); toast(`Applied ✅ Resume match: ${r.score}%`); load(); } catch (e) { toast(e.message); } };
  const cnt = (s) => apps.filter((a) => a.status === s).length;
  const pct = [user.name, user.education, user.bio, user.skills.length >= 3, user.hasResume].filter(Boolean).length * 20;
  const stats = stu ? [['📨', 'Applied', apps.length], ['⭐', 'Shortlisted', cnt('Shortlisted')], ['🎤', 'Interviews', cnt('Interview')], ['🏆', 'Selected', cnt('Selected')]]
    : [['💼', 'Active jobs', jobs.length], ['❤️', 'Followers', followers], ['👥', 'Applicants', apps.length], ['⭐', 'Shortlisted', cnt('Shortlisted')], ['🏆', 'Selected', cnt('Selected')]];
  const top = jobs.filter((j) => !j.applied).slice(0, 3);
  return (
    <>
      <div className="banner glass">
        <h1>Hey {user.name.split(' ')[0]} 👋</h1>
        {stu ? <><p className="sub" style={{ margin: 0 }}>Your profile is {pct}% complete{pct < 100 ? ' — finish it to get better matches.' : ' — you are all set! 🎉'}</p>
          <div className="bar"><i style={{ width: pct + '%' }} /></div>{pct < 100 && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setPage('profile')}>Complete profile</button>}</>
          : <><p className="sub" style={{ margin: '0 0 10px' }}>Here is how your hiring is going.</p><button className="btn sm" onClick={() => setPage('post')}>+ Post a job</button></>}
      </div>
      <div className="stats">{stats.map(([e, k, v], i) => <div key={k} className="card glass stat" style={{ animationDelay: i * 80 + 'ms' }}><span className="e">{e}</span><b>{v}</b><span className="sub">{k}</span></div>)}</div>
      {stu && <><h2 className="h2">🎯 Top matches for you</h2>
        {top.length ? <div className="grid">{top.map((j, i) => <JobCard key={j._id} j={j} i={i} user={user} onApply={apply} />)}</div> : <Empty e="🎉" t="You have applied to everything — nice!" />}</>}
      <h2 className="h2">{stu ? '🕑 Recent applications' : '🕑 Recent applicants'}</h2>
      <div className="list">
        {apps.slice(0, 5).map((a, i) => (
          <div key={a._id} className="item glass" style={{ animationDelay: i * 60 + 'ms' }}>
            <Logo name={stu ? a.job?.company : a.student?.name} />
            <div className="grow"><b>{a.job?.title}</b><div className="sub" style={{ margin: 0 }}>{stu ? a.job?.company : a.student?.name}</div></div>
            <span className="sub" style={{ margin: 0 }}>{a.score}% match</span><span className={'st ' + a.status}>{a.status}</span>
          </div>))}
        {!apps.length && <Empty t={stu ? 'No applications yet — apply to a job to get started.' : 'No applicants yet.'} />}
      </div>
    </>
  );
}

function Jobs({ user, toast }) {
  const [jobs, setJobs] = useState([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const load = (s = q) => api('/jobs?q=' + encodeURIComponent(s)).then(setJobs).catch((e) => toast(e.message));
  useEffect(() => { load(''); }, []);
  const apply = async (id) => { try { const r = await api(`/jobs/${id}/apply`, 'POST'); toast(`Applied ✅ Resume match: ${r.score}%`); load(); } catch (e) { toast(e.message); } };
  const del = async (id) => { if (confirm('Delete this job?')) { await api('/jobs/' + id, 'DELETE'); load(); } };
  const shown = jobs.filter((j) => type === 'All' || (type === 'Following' ? (user.following || []).includes(String(j.recruiter)) : j.type === type));
  return (
    <>
      <h1>{user.role === 'student' ? 'Find your next opportunity' : 'Jobs'}</h1>
      <p className="sub">{user.role === 'student' ? `${jobs.length} openings · sorted by how well your skills match 🎯` : 'Manage openings'}</p>
      <input placeholder="🔍 Search title, company, skill... (Enter)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load(q)} />
      <div className="chips">{(user.role === 'student' ? ['All', 'Following', 'Internship', 'Full-time'] : ['All', 'Internship', 'Full-time']).map((t) => <button key={t} className={'chip ' + (type === t ? 'on' : '')} onClick={() => setType(t)}>{t}</button>)}</div>
      <div className="grid">{shown.map((j, i) => <JobCard key={j._id} j={j} i={i} user={user} onApply={apply} onDel={del} />)}</div>
      {!shown.length && <Empty e="🔍" t="No jobs found." />}
    </>
  );
}

function Apps({ user, toast, openChat }) {
  const [list, setList] = useState([]);
  useEffect(() => { api('/applications').then(setList).catch((e) => toast(e.message)); }, []);
  const rec = user.role !== 'student';
  const setStatus = async (id, status) => { await api('/applications/' + id, 'PATCH', { status }); toast('Status → ' + status); setList(list.map((a) => (a._id === id ? { ...a, status } : a))); };
  return (
    <>
      <h1>{rec ? 'Applicants' : 'My Applications'}</h1>
      <p className="sub">{rec ? 'Ranked by ML resume-match score' : 'Track every application in real time'}</p>
      <div className="grid">
        {[...list].sort((a, b) => (rec ? b.score - a.score : 0)).map((a, i) => (
          <div key={a._id} className="card glass" style={{ animationDelay: i * 60 + 'ms' }}>
            <div className="row"><div className="row"><Logo name={rec ? a.student?.name : a.job?.company} /><b>{a.job?.title}</b></div><span className={'st ' + a.status}>{a.status}</span></div>
            <div className="sub" style={{ margin: '8px 0 4px' }}>{rec ? `${a.student?.name} · ${a.student?.email}` : a.job?.company}</div>
            <p className="sub" style={{ margin: 0 }}>Resume match: <b style={{ color: 'var(--pri2)' }}>{a.score}%</b>{rec && a.student?.education ? ' · ' + a.student.education : ''}</p>
            <div className="bar"><i style={{ width: a.score + '%' }} /></div>
            {a.missing?.length > 0 && <p className="miss">Missing skills: {a.missing.join(', ')}</p>}
            {rec && <select value={a.status} onChange={(e) => setStatus(a._id, e.target.value)} style={{ marginTop: 12 }}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>}
            <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => openChat(rec ? a.student?._id : a.job?.recruiter)}>💬 Message {rec ? 'candidate' : 'HR'}</button>
          </div>
        ))}
      </div>
      {!list.length && <Empty t="Nothing here yet." />}
    </>
  );
}

function Post({ toast }) {
  const [f, setF] = useState({ title: '', company: '', location: '', type: 'Full-time', skills: '', description: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => { try { await api('/jobs', 'POST', f); toast('Job published 🚀'); setF({ ...f, title: '', skills: '', description: '' }); } catch (e) { toast(e.message); } };
  return (
    <>
      <h1>Post a new job</h1><p className="sub">Reach students instantly</p>
      <div className="glass card" style={{ maxWidth: 600 }}>
        <label>Title</label><input value={f.title} onChange={set('title')} />
        <label>Company</label><input value={f.company} onChange={set('company')} />
        <label>Location</label><input value={f.location} onChange={set('location')} placeholder="Remote" />
        <label>Type</label><select value={f.type} onChange={set('type')}><option>Full-time</option><option>Internship</option></select>
        <label>Skills (comma separated)</label><input value={f.skills} onChange={set('skills')} placeholder="react, node, css" />
        <label>Description</label><textarea rows="3" value={f.description} onChange={set('description')} />
        <button className="btn" onClick={submit}>Publish job</button>
      </div>
    </>
  );
}

function Stats({ toast }) {
  const [s, setS] = useState({});
  const ico = { students: '🎓', recruiters: '🧑‍💼', jobs: '💼', applications: '📨', selected: '🏆' };
  useEffect(() => { api('/stats').then(setS).catch((e) => toast(e.message)); }, []);
  const rate = s.applications ? Math.round((100 * s.selected) / s.applications) : 0;
  return (
    <>
      <h1>Placement Dashboard</h1><p className="sub">Live overview for TPO</p>
      <div className="stats">{Object.entries(s).map(([k, v], i) => <div key={k} className="card glass stat" style={{ animationDelay: i * 80 + 'ms' }}><span className="e">{ico[k]}</span><b>{v}</b><span className="sub">{k}</span></div>)}</div>
      <div className="card glass"><b>Placement rate</b><div className="bar"><i style={{ width: rate + '%' }} /></div><span className="sub">{rate}% of applications ended in a selection</span></div>
    </>
  );
}

function Profile({ user, setUser, toast }) {
  const [f, setF] = useState({ name: user.name, education: user.education, skills: user.skills.join(', '), bio: user.bio });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => { try { const u = await api('/me', 'PUT', f); setUser(u); toast('Profile saved ✨'); } catch (e) { toast(e.message); } };
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append('resume', file);
    try { const r = await api('/me/resume', 'POST', fd); setUser(r.user); setF({ ...f, skills: r.user.skills.join(', ') }); toast(`Resume analysed 🧠 ${r.detected.length} skills detected`); } catch (er) { toast(er.message); }
  };
  return (
    <>
      <h1>My Profile</h1><p className="sub">Keep skills updated for better job matches</p>
      <div className="profile">
        <div className="card glass" style={{ textAlign: 'center' }}>
          <div className="avatar" style={{ margin: '0 auto 12px' }}>{user.name[0].toUpperCase()}</div>
          <b style={{ fontSize: '1.2rem' }}>{user.name}</b><div className="sub" style={{ margin: '4px 0' }}>{user.email}</div>
          <span className="st Applied">{user.role}</span>
          <div style={{ marginTop: 12 }}>{user.skills.map((s) => <span key={s} className="tag have">{s}</span>)}</div>
        </div>
        <div className="card glass">
          <label>Full name</label><input value={f.name} onChange={set('name')} />
          <label>Education</label><input value={f.education} onChange={set('education')} placeholder="B.Tech CSE, 2026" />
          <label>Skills (comma separated)</label><input value={f.skills} onChange={set('skills')} placeholder="react, django, node" />
          <label>About me</label><textarea rows="3" value={f.bio} onChange={set('bio')} />
          {user.role === 'student' && <><label>Resume (PDF) {user.hasResume && '✅ uploaded – skills auto-detected'}</label><input className="file" type="file" accept="application/pdf" onChange={upload} /></>}
          <button className="btn" onClick={save}>Save changes</button>
        </div>
      </div>
    </>
  );
}

const ago = (d) => { const m = Math.floor((Date.now() - new Date(d)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ago' : Math.floor(m / 1440) + 'd ago'; };
const NICON = { job: '💼', status: '🎯', applicant: '👤', follow: '❤️', message: '💬' };

function Bell({ setPage, toast }) {
  const [d, setD] = useState({ list: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const prev = useRef(-1);
  const load = () => api('/notifications').then((r) => {
    if (prev.current >= 0 && r.unread > prev.current && r.list[0]) toast('🔔 ' + r.list[0].title);
    prev.current = r.unread; setD(r);
  }).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);
  const click = async (n) => { if (!n.read) await api('/notifications/' + n._id + '/read', 'PATCH'); setOpen(false); setPage(n.page); load(); };
  const readAll = async () => { await api('/notifications/read-all', 'PATCH'); load(); };
  return (
    <>
      <button className="bellbtn" onClick={() => { setOpen(!open); load(); }} title="Notifications">🔔{d.unread > 0 && <span className="cnt">{d.unread > 9 ? '9+' : d.unread}</span>}</button>
      {open && <>
        <div className="shade" onClick={() => setOpen(false)} />
        <div className="panel glass">
          <div className="row" style={{ padding: '10px 12px' }}><b>Notifications</b>{d.unread > 0 && <button className="btn ghost sm" onClick={readAll}>Mark all read</button>}</div>
          {d.list.map((n) => (
            <div key={n._id} className={'nitem ' + (n.read ? '' : 'unread')} onClick={() => click(n)}>
              <span className="nico">{NICON[n.type] || '🔔'}</span>
              <div className="grow"><b>{n.title}</b><div className="sub" style={{ margin: '2px 0 0', fontSize: '.82rem' }}>{n.message}</div><small className="sub">{ago(n.createdAt)}</small></div>
              {!n.read && <i className="dot" />}
            </div>))}
          {!d.list.length && <div className="empty"><span>🔕</span>No notifications yet</div>}
        </div></>}
    </>
  );
}

function Companies({ user, setUser, toast, openChat }) {
  const [list, setList] = useState([]);
  const [tab, setTab] = useState('All');
  useEffect(() => { api('/recruiters').then(setList).catch((e) => toast(e.message)); }, []);
  const toggle = async (r) => {
    try {
      await api(`/recruiters/${r._id}/follow`, r.following ? 'DELETE' : 'POST');
      setList(list.map((x) => (x._id === r._id ? { ...x, following: !x.following, followers: x.followers + (x.following ? -1 : 1) } : x)));
      const cur = user.following || [];
      setUser({ ...user, following: r.following ? cur.filter((id) => id !== r._id) : [...cur, r._id] });
      toast(r.following ? 'Unfollowed ' + r.company : '🔔 Following ' + r.company + ' — you will get alerts for new jobs');
    } catch (e) { toast(e.message); }
  };
  const shown = list.filter((r) => tab === 'All' || r.following);
  return (
    <>
      <h1>Companies & Recruiters</h1><p className="sub">Follow a company to get notified the moment it posts a new job</p>
      <div className="chips">{['All', 'Following'].map((t) => <button key={t} className={'chip ' + (tab === t ? 'on' : '')} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="grid">
        {shown.map((r, i) => (
          <div key={r._id} className="card glass" style={{ animationDelay: i * 60 + 'ms' }}>
            <div className="row" style={{ justifyContent: 'flex-start' }}><Logo name={r.company} /><div><b style={{ fontSize: '1.05rem' }}>{r.company}</b><div className="sub" style={{ margin: 0 }}>{r.name}</div></div></div>
            <p style={{ margin: '10px 0', color: 'var(--mut)', fontSize: '.9rem' }}>{r.bio || 'Hiring on HireTrack.'}</p>
            <div className="row"><span className="sub" style={{ margin: 0 }}>💼 {r.jobs} jobs · 👥 {r.followers} followers</span>
              <div style={{ display: 'flex', gap: 6 }}><button className="btn ghost sm" onClick={() => openChat(r._id)}>💬 Message</button><button className={'btn sm ' + (r.following ? 'ghost' : '')} onClick={() => toggle(r)}>{r.following ? '✓ Following' : '+ Follow'}</button></div></div>
          </div>))}
      </div>
      {!shown.length && <Empty e="🏢" t={tab === 'Following' ? 'You are not following any company yet.' : 'No companies yet.'} />}
    </>
  );
}

function MsgBtn({ label, active, onClick }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const f = () => api('/messages/unread').then((r) => setN(r.unread)).catch(() => {});
    f(); const t = setInterval(f, 8000); return () => clearInterval(t);
  }, [active]);
  return <button className={active ? 'on' : ''} onClick={onClick}>💬 {label}{n > 0 && <span className="cnt inl">{n}</span>}</button>;
}

function Chat({ user, toast, chatTo }) {
  const [convs, setConvs] = useState([]);
  const [sel, setSel] = useState(chatTo);
  const [th, setTh] = useState(null);
  const [text, setText] = useState('');
  const end = useRef(null);
  const loadConvs = () => api('/messages/conversations').then(setConvs).catch(() => {});
  const loadThread = (id = sel) => id && api('/messages/' + id).then(setTh).catch((e) => toast(e.message));
  useEffect(() => { loadConvs(); const t = setInterval(loadConvs, 8000); return () => clearInterval(t); }, []);
  useEffect(() => { setTh(null); if (!sel) return; loadThread(sel).then(loadConvs); const t = setInterval(() => loadThread(sel), 4000); return () => clearInterval(t); }, [sel]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [th?.messages?.length]);
  const send = async () => {
    const t = text.trim(); if (!t) return; setText('');
    try { await api('/messages/' + sel, 'POST', { text: t }); loadThread(); loadConvs(); } catch (e) { toast(e.message); setText(t); }
  };
  const list = sel && th && !convs.some((c) => c.user._id === sel) ? [{ user: th.user, unread: 0, last: null }, ...convs] : convs;
  const stu = user.role === 'student';
  return (
    <>
      <h1>Messages</h1><p className="sub">{stu ? 'Chat directly with recruiters and hiring teams' : 'Talk to candidates who applied to your jobs'}</p>
      <div className={'chat ' + (sel ? 'sel' : '')}>
        <div className="side glass">
          {list.map((c) => (
            <div key={c.user._id} className={'conv ' + (sel === c.user._id ? 'on' : '')} onClick={() => setSel(c.user._id)}>
              <Logo name={c.user.company || c.user.name} />
              <div className="grow"><b>{c.user.company || c.user.name}</b><div className="sub" style={{ margin: 0, fontSize: '.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last ? (c.last.mine ? 'You: ' : '') + c.last.text : 'Say hello 👋'}</div></div>
              {c.unread > 0 && <span className="cnt inl">{c.unread}</span>}
            </div>))}
          {!list.length && <div className="empty"><span>💬</span>{stu ? 'No chats yet. Open Companies and press “Message”.' : 'No chats yet. Open Applicants and press “Message candidate”.'}</div>}
        </div>
        <div className="main glass">
          {!sel ? <div className="empty"><span>👈</span>Select a conversation</div> : (
            <>
              <div className="chead"><button className="btn ghost sm back" onClick={() => setSel(null)}>←</button>
                {th && <><Logo name={th.user.company || th.user.name} /><div><b>{th.user.company || th.user.name}</b><div className="sub" style={{ margin: 0, fontSize: '.8rem' }}>{th.user.role === 'recruiter' ? 'Recruiter · ' + th.user.name : 'Student'}</div></div></>}</div>
              <div className="msgs">
                {th?.messages.map((m) => <div key={m._id} className={'bub ' + (m.mine ? 'me' : 'them')}>{m.text}<small>{ago(m.at)}</small></div>)}
                {th && !th.messages.length && <div className="empty"><span>👋</span>Start the conversation</div>}
                <div ref={end} />
              </div>
              <div className="cbar"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" maxLength={1000} onKeyDown={(e) => e.key === 'Enter' && send()} /><button className="btn" onClick={send}>Send ➤</button></div>
            </>)}
        </div>
      </div>
    </>
  );
}
