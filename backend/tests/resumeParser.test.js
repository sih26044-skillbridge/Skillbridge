const test = require('node:test');
const assert = require('node:assert/strict');
const { extractProjects } = require('../src/services/resumeParser');

test('extracts project descriptions from the Projects section only', () => {
  const resume = `
SKILLS
React, Python, SQL

PROJECTS
Campus Connect | React and Node.js
Built a student community platform that lets users share events and collaborate on campus.
- Added authentication and searchable event listings.

Weather Dashboard
Created a responsive dashboard that displays forecasts from a public weather API.

EXPERIENCE
Developed internal tools for the engineering team.
`;

  assert.deepEqual(extractProjects(resume), [
    {
      title: 'Campus Connect',
      description: 'Technologies: React and Node.js Built a student community platform that lets users share events and collaborate on campus. Added authentication and searchable event listings.',
    },
    {
      title: 'Weather Dashboard',
      description: 'Created a responsive dashboard that displays forecasts from a public weather API.',
    },
  ]);
});

test('does not extract isolated project-like words outside a Projects section', () => {
  assert.deepEqual(extractProjects('Skills\nProject management\nExperience\nBuilt a project tracker.'), []);
});

test('ignores project headings that have no descriptive content', () => {
  assert.deepEqual(extractProjects('PROJECTS\nProject Management\nSKILLS\nPython, SQL'), []);
});

test('stops extracting when the CV moves from Projects to Certifications', () => {
  const resume = `
PROJECTS
Budget Planner
Developed a budgeting app that tracks monthly expenses and visualizes spending patterns.

CERTIFICATIONS
AWS Certified Developer
Completed cloud architecture and deployment training.
`;

  assert.deepEqual(extractProjects(resume), [
    {
      title: 'Budget Planner',
      description: 'Developed a budgeting app that tracks monthly expenses and visualizes spending patterns.',
    },
  ]);
});

test('completely excludes courses and training sections', () => {
  const resume = `
PROJECTS
Sales Analytics
Built an analytics dashboard that visualizes sales performance and monthly forecasts.

COURSES & TRAINING
Advanced Web Development
Completed React and Node.js coursework with a final deployment exercise.

CERTIFICATE
Frontend Developer Certificate
Issued after completing the course.
`;

  assert.deepEqual(extractProjects(resume), [
    {
      title: 'Sales Analytics',
      description: 'Built an analytics dashboard that visualizes sales performance and monthly forecasts.',
    },
  ]);
});

test('merges all ObesiTrack details into one project', () => {
  const resume = `
PROJECTS
ObesiTrack
- Developed an obesity risk prediction platform using machine learning.
- Used Logistic Regression, Random Forest, and XGBoost algorithms.
- Achieved 94 percent prediction accuracy.
Technologies: Python, Flask, React, TensorFlow

Crop Recommendation System
- Built a system that recommends crops based on soil nutrients.
- Used Random Forest and achieved 92 percent accuracy.

Portfolio Website
- Created a responsive personal portfolio using HTML, CSS, and JavaScript.
`;

  const projects = extractProjects(resume);
  assert.equal(projects.length, 3);
  assert.equal(projects[0].title, 'ObesiTrack');
  assert.match(projects[0].description, /obesity risk prediction/i);
  assert.match(projects[0].description, /Random Forest/);
  assert.match(projects[0].description, /94 percent/);
  assert.match(projects[0].description, /TensorFlow/);
});

test('merges duplicate project headings and contextually similar variants', () => {
  const resume = `
PROJECTS
ObesiTrack - Obesity Risk Monitoring
Built an obesity risk monitoring platform.

OBESITRACK
- Added a dashboard for tracking BMI and lifestyle patterns.
- Improved recommendations using Random Forest.

Smart Attendance
Used face recognition to mark student attendance.
`;

  const projects = extractProjects(resume);
  assert.equal(projects.length, 2);
  assert.match(projects[0].title.toLowerCase(), /obesitrack/);
  assert.match(projects[0].description, /BMI/i);
  assert.match(projects[0].description, /Random Forest/i);
});

test('does not create entries for technologies or achievement bullets', () => {
  const resume = `
PROJECTS
Student Result Portal
- Developed a portal for publishing and analyzing student results.
- Technologies Used: React, Node.js, MongoDB
- Results: Improved report generation time by 60 percent.
`;

  const projects = extractProjects(resume);
  assert.equal(projects.length, 1);
  assert.equal(projects[0].title, 'Student Result Portal');
  assert.match(projects[0].description, /publishing and analyzing/i);
  assert.match(projects[0].description, /React/);
  assert.match(projects[0].description, /60 percent/i);
});

test('keeps title-like project names separate and merges all following details', () => {
  const resume = `
PROJECTS
ObesiTrack
An AI-based obesity risk monitoring platform.
Algorithms Used: Logistic Regression, Random Forest
- Added BMI prediction and personalized recommendations.
- Achieved 94 percent accuracy.

Smart Attendance
A face-recognition attendance system.
Technologies: OpenCV, Python
- Reduced manual attendance time.
`;

  const projects = extractProjects(resume);
  assert.equal(projects.length, 2);
  assert.equal(projects[0].title, 'ObesiTrack');
  assert.match(projects[0].description, /obesity risk monitoring/i);
  assert.match(projects[0].description, /Random Forest/i);
  assert.match(projects[0].description, /94 percent accuracy/i);
  assert.equal(projects[1].title, 'Smart Attendance');
  assert.match(projects[1].description, /OpenCV/);
});
