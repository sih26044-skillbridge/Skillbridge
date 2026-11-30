/**
 * SkillBridge Seed Data Script (Mongoose version)
 * Creates: canonical skills, demo users, demo jobs
 * Run: node src/services/seedData.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { SKILL_CATALOG } = require('./resumeParser');
const { User, StudentProfile, RecruiterProfile, Skill, StudentSkill, Job } = require('../models');

const DEMO_USERS = [
  {
    username: 'arjun_student',
    email: 'arjun@demo.skillbridge.com',
    password: 'student123',
    role: 'student',
    fullName: 'Arjun Sharma',
    college: 'IIT Delhi',
    degree: 'B.Tech Computer Science',
    graduationYear: 2025,
    location: 'Delhi',
    preferredRole: 'Data Scientist',
    bio: 'Passionate about data science and machine learning.',
    skills: ['Python', 'SQL', 'Pandas', 'NumPy', 'Git'],
  },
  {
    username: 'priya_student',
    email: 'priya@demo.skillbridge.com',
    password: 'student123',
    role: 'student',
    fullName: 'Priya Patel',
    college: 'BITS Pilani',
    degree: 'B.Tech Information Technology',
    graduationYear: 2025,
    location: 'Goa',
    preferredRole: 'Full Stack Developer',
    bio: 'Full stack enthusiast who loves building beautiful UIs.',
    skills: ['React', 'JavaScript', 'HTML', 'CSS', 'Django'],
  },
  {
    username: 'techcorp_recruiter',
    email: 'techcorp@demo.skillbridge.com',
    password: 'recruiter123',
    role: 'recruiter',
    companyName: 'TechCorp Solutions',
    companyWebsite: 'https://techcorp.example.com',
    companyDescription: 'Enterprise software solutions provider.',
    location: 'Bangalore',
    contactEmail: 'hr@techcorp.example.com',
  },
  {
    username: 'aidynamics_recruiter',
    email: 'aidynamics@demo.skillbridge.com',
    password: 'recruiter123',
    role: 'recruiter',
    companyName: 'AI Dynamics Labs',
    companyWebsite: 'https://aidynamics.example.com',
    companyDescription: 'Cutting-edge AI research and product company.',
    location: 'Hyderabad',
    contactEmail: 'hr@aidynamics.example.com',
  },
  {
    username: 'admin',
    email: 'admin@skillbridge.com',
    password: 'admin123',
    role: 'admin',
    isStaff: true,
  },
];

const DEMO_JOBS = [
  {
    recruiterUsername: 'techcorp_recruiter',
    title: 'Full Stack Developer Intern',
    companyName: 'TechCorp Solutions',
    description: 'Join our engineering team to build scalable web apps using React and Node.js. You will work on real production features.',
    location: 'Bangalore (Remote-friendly)',
    jobType: 'Internship',
    experienceLevel: 'Intern',
    salaryRange: '₹20,000/month',
    skills: ['React', 'Node.js', 'JavaScript', 'HTML', 'CSS', 'Git'],
  },
  {
    recruiterUsername: 'techcorp_recruiter',
    title: 'DevOps Engineer',
    companyName: 'TechCorp Solutions',
    description: 'Manage cloud infrastructure, CI/CD pipelines, and container orchestration for our SaaS platform.',
    location: 'Bangalore',
    jobType: 'Full-time',
    experienceLevel: 'Entry-level',
    salaryRange: '₹8-12 LPA',
    skills: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'Git'],
  },
  {
    recruiterUsername: 'aidynamics_recruiter',
    title: 'Machine Learning Intern',
    companyName: 'AI Dynamics Labs',
    description: 'Work on cutting-edge NLP and computer vision projects. Build and deploy ML models using TensorFlow and PyTorch.',
    location: 'Hyderabad',
    jobType: 'Internship',
    experienceLevel: 'Intern',
    salaryRange: '₹25,000/month',
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'Pandas', 'NumPy'],
  },
  {
    recruiterUsername: 'aidynamics_recruiter',
    title: 'Data Analyst',
    companyName: 'AI Dynamics Labs',
    description: 'Analyze large datasets to generate business insights. Create dashboards using Power BI and Tableau.',
    location: 'Remote',
    jobType: 'Full-time',
    experienceLevel: 'Entry-level',
    salaryRange: '₹6-9 LPA',
    skills: ['Python', 'SQL', 'Data Analysis', 'Power BI', 'Excel'],
  },
  {
    recruiterUsername: 'techcorp_recruiter',
    title: 'Backend Developer',
    companyName: 'TechCorp Solutions',
    description: 'Build robust REST APIs and microservices. Work with MongoDB and Node.js in a high-traffic environment.',
    location: 'Bangalore',
    jobType: 'Full-time',
    experienceLevel: 'Entry-level',
    salaryRange: '₹7-11 LPA',
    skills: ['Node.js', 'Express.js', 'MongoDB', 'Git', 'Docker'],
  },
];

async function main() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/skillbridge';
  console.log(`🌱 Connecting to MongoDB at ${uri}...\n`);
  await mongoose.connect(uri);

  // ─── 1. Seed Canonical Skills ────────────────────────────────────────────
  console.log('📚 Seeding skill catalog...');
  let skillCount = 0;
  for (const item of SKILL_CATALOG) {
    await Skill.findOneAndUpdate(
      { name: item.name },
      { $set: { category: item.category } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    skillCount++;
  }
  console.log(`   ✅ ${skillCount} skills seeded.\n`);

  // ─── 2. Seed Demo Users ──────────────────────────────────────────────────
  console.log('👥 Seeding demo users...');
  const createdUsers = {};

  for (const userData of DEMO_USERS) {
    let user = await User.findOne({ username: userData.username });
    if (user) {
      console.log(`   ⚠️  User '${userData.username}' already exists, skipping.`);
      createdUsers[userData.username] = user;
    } else {
      const passwordHash = await bcrypt.hash(userData.password, 12);
      user = await User.create({
        username: userData.username,
        email: userData.email,
        passwordHash,
        role: userData.role,
        isStaff: userData.isStaff || false,
      });

      if (userData.role === 'student') {
        await StudentProfile.create({
          user: user._id,
          fullName: userData.fullName,
          college: userData.college || '',
          degree: userData.degree || '',
          graduationYear: userData.graduationYear || null,
          location: userData.location || '',
          preferredRole: userData.preferredRole || '',
          bio: userData.bio || '',
        });
      } else if (userData.role === 'recruiter') {
        await RecruiterProfile.create({
          user: user._id,
          companyName: userData.companyName,
          companyWebsite: userData.companyWebsite || '',
          companyDescription: userData.companyDescription || '',
          location: userData.location || '',
          contactEmail: userData.contactEmail || userData.email,
        });
      }

      createdUsers[userData.username] = user;
      console.log(`   ✅ Created ${userData.role}: ${userData.username}`);
    }

    // Add demo skills for students
    if (userData.role === 'student' && userData.skills) {
      const profile = await StudentProfile.findOne({ user: user._id });
      if (profile) {
        for (const skillName of userData.skills) {
          const skill = await Skill.findOne({ name: skillName });
          if (skill) {
            await StudentSkill.findOneAndUpdate(
              { studentProfile: profile._id, skill: skill._id },
              { $setOnInsert: { isManuallyAdded: true } },
              { upsert: true, new: true, setDefaultsOnInsert: true }
            );
          }
        }
        console.log(`      → Added skills: ${userData.skills.join(', ')}`);
      }
    }
  }

  // ─── 3. Seed Demo Jobs ───────────────────────────────────────────────────
  console.log('\n💼 Seeding demo jobs...');
  for (const jobData of DEMO_JOBS) {
    const recruiterUser = createdUsers[jobData.recruiterUsername]
      || await User.findOne({ username: jobData.recruiterUsername });

    if (!recruiterUser) {
      console.log(`   ⚠️  Recruiter '${jobData.recruiterUsername}' not found, skipping job '${jobData.title}'.`);
      continue;
    }

    const recruiterProfile = await RecruiterProfile.findOne({ user: recruiterUser._id });
    if (!recruiterProfile) {
      console.log(`   ⚠️  Recruiter profile not found for '${jobData.recruiterUsername}', skipping.`);
      continue;
    }

    const existingJob = await Job.findOne({
      title: jobData.title,
      recruiter: recruiterProfile._id,
    });
    if (existingJob) {
      console.log(`   ⚠️  Job '${jobData.title}' already exists, skipping.`);
      continue;
    }

    // Resolve skill IDs
    const skillIds = [];
    for (const skillName of (jobData.skills || [])) {
      const skill = await Skill.findOne({ name: skillName });
      if (skill) skillIds.push(skill._id);
    }

    await Job.create({
      recruiter: recruiterProfile._id,
      title: jobData.title,
      companyName: jobData.companyName,
      description: jobData.description,
      location: jobData.location,
      jobType: jobData.jobType.replace('_', '-'),
      experienceLevel: (jobData.experienceLevel || 'Entry-level').replace('_', '-'),
      salaryRange: jobData.salaryRange || '',
      isActive: true,
      requiredSkills: skillIds,
    });

    console.log(`   ✅ Created job: ${jobData.title} (${jobData.companyName})`);
  }

  console.log('\n🎉 Seed complete! Demo accounts:');
  console.log('   Student (Data/ML) : arjun_student / student123');
  console.log('   Student (Full Stack): priya_student / student123');
  console.log('   Recruiter (TechCorp): techcorp_recruiter / recruiter123');
  console.log('   Recruiter (AI Labs): aidynamics_recruiter / recruiter123');
  console.log('   Admin              : admin / admin123\n');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
