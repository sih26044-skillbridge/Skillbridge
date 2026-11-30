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
