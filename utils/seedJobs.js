require('dotenv').config();
const connectDB = require('../db');
const Job = require('../models/job');
const User = require('../models/User');

async function seedJobs() {
  await connectDB();

  let admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    admin = await User.findOne();
  }
  if (!admin) {
    console.error('No user found to assign as postedBy');
    process.exit(1);
  }

  const sampleJobs = [
    {
      title: 'Senior Full Stack AI Engineer',
      companyName: 'Anthropic Labs India',
      location: 'Bengaluru, KA (Hybrid)',
      jobType: 'Full-time',
      salary: { min: 2400000, max: 4000000, currency: 'INR' },
      skillsRequired: ['React', 'TypeScript', 'Node.js', 'Python', 'LLMs', 'Vector DBs'],
      description: 'Join our team to build state-of-the-art AI-powered career tools and interactive web applications.',
      postedBy: admin._id,
      isActive: true,
    },
    {
      title: 'Lead UI/UX Product Designer',
      companyName: 'DesignCraft Studios',
      location: 'Remote',
      jobType: 'Remote',
      salary: { min: 1800000, max: 3200000, currency: 'INR' },
      skillsRequired: ['Figma', 'UI Architecture', 'Framer Motion', 'Design Systems', '3D WebGL'],
      description: 'Architect world-class user interfaces with glassmorphism, micro-animations, and 3D web graphics.',
      postedBy: admin._id,
      isActive: true,
    },
    {
      title: 'DevOps & Cloud Infrastructure Specialist',
      companyName: 'ScaleStack Cloud Services',
      location: 'Hyderabad, TS',
      jobType: 'Full-time',
      salary: { min: 2000000, max: 3500000, currency: 'INR' },
      skillsRequired: ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD Pipelines'],
      description: 'Manage zero-downtime multi-region cloud deployments, auto-scaling clusters, and automated monitoring.',
      postedBy: admin._id,
      isActive: true,
    },
    {
      title: 'Frontend React Architect',
      companyName: 'NextWave Digital',
      location: 'Mumbai, MH',
      jobType: 'Contract',
      salary: { min: 1500000, max: 2800000, currency: 'INR' },
      skillsRequired: ['React 19', 'Next.js', 'Tailwind CSS', 'TypeScript', 'Redux Toolkit'],
      description: 'Build responsive, high-performance web applications with modern component libraries and real-time state.',
      postedBy: admin._id,
      isActive: true,
    },
    {
      title: 'Machine Learning Research Intern',
      companyName: 'DeepMind Research Lab',
      location: 'Bengaluru, KA',
      jobType: 'Internship',
      salary: { min: 600000, max: 1200000, currency: 'INR' },
      skillsRequired: ['PyTorch', 'Transformers', 'Python', 'NLP', 'Computer Vision'],
      description: 'Work alongside leading AI researchers on cutting-edge generative models and multimodal architectures.',
      postedBy: admin._id,
      isActive: true,
    }
  ];

  for (const job of sampleJobs) {
    const exists = await Job.findOne({ title: job.title });
    if (!exists) {
      await Job.create(job);
      console.log('Created sample job:', job.title);
    }
  }

  console.log('Finished seeding jobs');
  process.exit(0);
}

seedJobs().catch((err) => {
  console.error(err);
  process.exit(1);
});
