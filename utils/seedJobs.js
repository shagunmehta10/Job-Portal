
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../db');
const Job = require('../models/job');
const User = require('../models/User');

const sampleJobs = [
  {
    title: '[DEMO] Full Stack Developer',
    companyName: 'WorkBoard Demo Technologies',
    location: 'Bengaluru, India (Hybrid)',
    jobType: 'Full-time',
    salary: { min: 800000, max: 1400000, currency: 'INR' },
    skillsRequired: ['React', 'Node.js', 'JavaScript', 'MongoDB', 'REST APIs'],
    description: 'DEMO LISTING â€” This is a fictional vacancy created only for testing WorkBoard. It is not a real job opening. Demonstration role for full-stack development using React, Node.js and MongoDB.',
  },
  {
    title: '[DEMO] Frontend React Developer',
    companyName: 'PixelCraft Demo Studio',
    location: 'Remote',
    jobType: 'Remote',
    salary: { min: 600000, max: 1000000, currency: 'INR' },
    skillsRequired: ['React', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS'],
    description: 'DEMO LISTING â€” Fictional role for testing the WorkBoard job portal. Not a real vacancy. Demonstration work involving responsive React applications and reusable UI components.',
  },
  {
    title: '[DEMO] Backend Node.js Developer',
    companyName: 'CloudBridge Demo Systems',
    location: 'Hyderabad, India',
    jobType: 'Full-time',
    salary: { min: 700000, max: 1200000, currency: 'INR' },
    skillsRequired: ['Node.js', 'Express.js', 'MongoDB', 'SQL', 'JWT'],
    description: 'DEMO LISTING â€” Fictional vacancy for testing purposes only. Not a real job opening. Demonstration role involving backend APIs, authentication and database development.',
  },
  {
    title: '[DEMO] DevOps Engineering Intern',
    companyName: 'NextStep Demo Labs',
    location: 'Pune, India',
    jobType: 'Internship',
    salary: { min: 150000, max: 300000, currency: 'INR' },
    skillsRequired: ['Linux', 'Docker', 'Git', 'AWS', 'CI/CD'],
    description: 'DEMO LISTING â€” Fictional internship created for testing WorkBoard. Not a real vacancy. Demonstration tasks involving deployment pipelines and cloud infrastructure.',
  },
  {
    title: '[DEMO] AI and Machine Learning Engineer',
    companyName: 'NeuralPath Demo Innovations',
    location: 'Remote',
    jobType: 'Remote',
    salary: { min: 900000, max: 1600000, currency: 'INR' },
    skillsRequired: ['Python', 'Machine Learning', 'NLP', 'LLMs', 'TensorFlow'],
    description: 'DEMO LISTING â€” Fictional position for testing only. Not a real job opening. Demonstration role involving machine learning, NLP and AI-powered applications.',
  },
];

async function seedJobs() {
  try {
    await connectDB();

    const employer = await User.findOne({ role: 'employer' });

    if (!employer) {
      throw new Error('No employer account found. Register an employer before seeding demo jobs.');
    }

    let created = 0;
    let skipped = 0;

    for (const job of sampleJobs) {
      const exists = await Job.findOne({
        title: job.title,
        companyName: job.companyName,
      });

      if (exists) {
        console.log('Already exists, skipped:', job.title);
        skipped++;
        continue;
      }

      await Job.create({
        ...job,
        postedBy: employer._id,
        isActive: true,
      });

      console.log('Created demo job:', job.title);
      created++;
    }

    console.log('\nDemo job seeding completed.');
    console.log('Created:', created);
    console.log('Skipped:', skipped);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedJobs();
