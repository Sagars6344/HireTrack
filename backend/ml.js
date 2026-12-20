// Talks to the Python ML service; falls back to a simple keyword engine if it is down.
const SKILLS = ['python','java','javascript','typescript','react','redux','next.js','node','express','mongodb','sql','mysql','postgresql','django','flask','fastapi','html','css','tailwind','git','docker','aws','c++','machine learning','nlp','rest api','pandas','numpy','tensorflow'];

const esc = (s) => s.replace(/[.+*?^${}()|[\]\\]/g, '\\$&');
const extract = (text = '') => SKILLS.filter((s) => new RegExp('(?<![a-z0-9+#.])' + esc(s) + '(?![a-z0-9+#])', 'i').test(text));

async function analyze({ resumeText, jobText, jobSkills }) {
  try {
    if (!process.env.ML_URL) throw new Error('no ML');
    const r = await fetch(process.env.ML_URL + '/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume_text: resumeText, job_text: jobText, job_skills: jobSkills }),
      signal: AbortSignal.timeout(60000), // Render free tier cold start
    });
    if (!r.ok) throw new Error('ML error');
    return await r.json();
  } catch {
    const have = extract(resumeText);
    const missing = jobSkills.filter((s) => !have.includes(s));
    const score = jobSkills.length ? Math.round((100 * (jobSkills.length - missing.length)) / jobSkills.length) : 0;
    return { score, missing, skills: have, engine: 'fallback' };
  }
}
module.exports = { analyze, extract };
