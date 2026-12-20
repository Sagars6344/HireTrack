const { Schema, model, Types } = require('mongoose');

const User = model('User', new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true },
  password: String,
  role: { type: String, enum: ['student', 'recruiter', 'admin'], default: 'student' },
  skills: { type: [String], default: [] },
  bio: { type: String, default: '' },
  education: { type: String, default: '' },
  resumeText: String,
  resumeName: String,
  following: { type: [{ type: Types.ObjectId, ref: 'User' }], default: [] }, // recruiters a student follows
}, { timestamps: true }));

const Job = model('Job', new Schema({
  recruiter: { type: Types.ObjectId, ref: 'User' },
  title: String, company: String, location: String, type: String,
  skills: { type: [String], default: [] },
  description: { type: String, default: '' },
}, { timestamps: true }));

const Application = model('Application', new Schema({
  job: { type: Types.ObjectId, ref: 'Job' },
  student: { type: Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'], default: 'Applied' },
  score: Number,
  missing: [String],
}, { timestamps: true }));

const Notification = model('Notification', new Schema({
  user: { type: Types.ObjectId, ref: 'User', index: true },
  type: String, // job | status | applicant | follow
  title: String,
  message: String,
  page: { type: String, default: 'home' }, // where the bell click should take the user
  read: { type: Boolean, default: false },
}, { timestamps: true }));

const Message = model('Message', new Schema({
  from: { type: Types.ObjectId, ref: 'User', index: true },
  to: { type: Types.ObjectId, ref: 'User', index: true },
  text: String,
  read: { type: Boolean, default: false },
}, { timestamps: true }));

module.exports = { User, Job, Application, Notification, Message };
