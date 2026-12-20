"""HireTrack ML service: skill extraction + resume<->job matching (TF-IDF + cosine similarity)."""
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = Flask(__name__)
CORS(app)

SKILLS = ['python', 'java', 'javascript', 'typescript', 'react', 'redux', 'next.js', 'node', 'express',
          'mongodb', 'sql', 'mysql', 'postgresql', 'django', 'flask', 'fastapi', 'html', 'css', 'tailwind',
          'git', 'docker', 'aws', 'c++', 'machine learning', 'nlp', 'rest api', 'pandas', 'numpy', 'tensorflow']


def extract(text: str):
    text = text.lower()
    return [s for s in SKILLS if re.search(r'(?<![a-z0-9+#.])' + re.escape(s) + r'(?![a-z0-9+#])', text)]


@app.get('/')
def health():
    return jsonify(service='HireTrack ML', ok=True)


@app.post('/skills')
def skills():
    return jsonify(skills=extract((request.json or {}).get('text', '')))


@app.post('/analyze')
def analyze():
    d = request.json or {}
    resume, job = d.get('resume_text', ''), d.get('job_text', '')
    job_skills = [s.lower() for s in d.get('job_skills', [])]
    have = extract(resume)
    missing = [s for s in job_skills if s not in have]
    skill_score = 100 * (len(job_skills) - len(missing)) / len(job_skills) if job_skills else 0
    try:  # semantic closeness of whole resume vs job text
        vec = TfidfVectorizer(stop_words='english').fit_transform([resume, job + ' ' + ' '.join(job_skills)])
        sim = float(cosine_similarity(vec[0], vec[1])[0][0]) * 100
    except ValueError:
        sim = 0.0
    score = round(0.7 * skill_score + 0.3 * sim)  # weighted final score
    return jsonify(score=min(score, 100), missing=missing, skills=have, similarity=round(sim), engine='tfidf-cosine')


if __name__ == '__main__':
    app.run(port=8000)
