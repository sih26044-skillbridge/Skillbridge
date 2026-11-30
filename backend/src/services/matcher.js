/**
 * Recommendation and Skill Matching Engine for SkillBridge (Mongoose version).
 * Formula: Match Score = (Matched Skills / Total Required Skills) * 100
 */

const { StudentSkill, Job, MatchResult } = require('../models');

/**
 * Computes deterministic match metrics between a student's skills and a job's requirements.
 */
function calculateMatch(studentSkillNames, jobRequiredSkillNames) {
  const studentLookup = {};
  for (const name of studentSkillNames) {
    studentLookup[name.toLowerCase()] = name;
  }

  const jobLookup = {};
  for (const name of jobRequiredSkillNames) {
    jobLookup[name.toLowerCase()] = name;
  }

  if (Object.keys(jobLookup).length === 0) {
    return {
      match_score: 0.0,
      matched_skills: [],
      missing_skills: [],
      total_required: 0,
    };
  }

  const matched = [];
  const missing = [];

  for (const [lowerReq, originalReq] of Object.entries(jobLookup)) {
    if (lowerReq in studentLookup) {
      matched.push(originalReq);
    } else {
      missing.push(originalReq);
    }
  }

  const totalRequired = Object.keys(jobLookup).length;
  const score = (matched.length / totalRequired) * 100.0;

  return {
    match_score: Math.round(score * 10) / 10,
    matched_skills: matched.sort(),
    missing_skills: missing.sort(),
    total_required: totalRequired,
  };
}

/**
 * Evaluates all active jobs against a student's skills,
 * updates or creates MatchResult records, and returns ranked recommendations.
 *
 * @param {string|mongoose.Types.ObjectId} studentProfileId
 * @returns {Promise<Array>} ranked recommendation objects
 */
async function computeAndSaveRecommendations(studentProfileId) {
  // 1. Fetch student's skill names
  const studentSkillRows = await StudentSkill.find({ studentProfile: studentProfileId }).populate('skill');
  const studentSkillNames = studentSkillRows
    .map((ss) => ss.skill?.name)
    .filter(Boolean);

  // 2. Fetch active jobs with required skills
  const activeJobs = await Job.find({ isActive: true })
    .populate('requiredSkills')
    .populate('recruiter');

  const recommendations = [];

  for (const job of activeJobs) {
    const jobSkillNames = (job.requiredSkills || []).map((s) => s.name).filter(Boolean);
    const matchData = calculateMatch(studentSkillNames, jobSkillNames);

    // 3. Upsert MatchResult cache
    await MatchResult.findOneAndUpdate(
      { studentProfile: studentProfileId, job: job._id },
      {
        matchScore: matchData.match_score,
        matchedSkills: matchData.matched_skills,
        missingSkills: matchData.missing_skills,
        calculatedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    recommendations.push({
      job,
      match_score: matchData.match_score,
      matched_skills: matchData.matched_skills,
      missing_skills: matchData.missing_skills,
      total_required: matchData.total_required,
    });
  }

  // 4. Rank descending by match score, then by createdAt desc
  recommendations.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    return new Date(b.job.createdAt) - new Date(a.job.createdAt);
  });

  return recommendations;
}

module.exports = { calculateMatch, computeAndSaveRecommendations };
