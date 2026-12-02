/**
 * Student Controller — profile, resume upload, skills management (Mongoose version)
 */

const fs = require('fs');
const path = require('path');
const { StudentProfile, StudentSkill, Skill, Resume } = require('../models');
const {
  extractTextFromPdf,
  extractSkills,
  extractSoftSkills,
  extractProjects,
} = require('../services/resumeParser');
const { computeAndSaveRecommendations } = require('../services/matcher');

/** Format a StudentProfile for API response */
function formatProfile(profile, skills = [], resumesCount = 0) {
  return {
    id: profile._id.toString(),
    username: profile.user?.username,
    email: profile.user?.email,
    full_name: profile.fullName,
    college: profile.college,
    degree: profile.degree,
    graduation_year: profile.graduationYear,
    location: profile.location,
    preferred_role: profile.preferredRole,
    bio: profile.bio,
    profile_picture_url: profile.profilePicture
      ? `/media/profile-pictures/${encodeURIComponent(profile.profilePicture)}`
      : null,
    soft_skills: profile.softSkills || [],
    projects: profile.projects || [],
    skills: skills.map((ss) => ({
      id: ss._id.toString(),
      skill_id: ss.skill?._id?.toString(),
      name: ss.skill?.name,
      category: ss.skill?.category,
      is_manually_added: ss.isManuallyAdded,
      created_at: ss.createdAt,
    })),
    resumes_count: resumesCount,
    created_at: profile.createdAt,
    updated_at: profile.updatedAt,
  };
}

/** Ensure student profile exists */
async function getOrCreateProfile(user) {
  let profile = await StudentProfile.findOne({ user: user._id }).populate('user');
  if (!profile) {
    profile = await StudentProfile.create({
      user: user._id,
      fullName: user.username,
    });
    profile = await profile.populate('user');
  }
  return profile;
}

// POST /api/students/profile-picture
const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: 'Select a profile picture to upload.' });
    }

    const imageBuffer = await fs.promises.readFile(req.file.path);
    const isValidImage =
      (req.file.mimetype === 'image/jpeg' &&
        imageBuffer[0] === 0xff &&
        imageBuffer[1] === 0xd8 &&
        imageBuffer[2] === 0xff) ||
      (req.file.mimetype === 'image/png' &&
        imageBuffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
      (req.file.mimetype === 'image/webp' &&
        imageBuffer.toString('ascii', 0, 4) === 'RIFF' &&
        imageBuffer.toString('ascii', 8, 12) === 'WEBP');

    if (!isValidImage) {
      await fs.promises.unlink(req.file.path);
      return res.status(400).json({ detail: 'The selected file is not a valid JPEG, PNG, or WebP image.' });
    }

    const profile = await getOrCreateProfile(req.user);
    const previousPicture = profile.profilePicture;
    profile.profilePicture = req.file.filename;
    await profile.save();

    if (previousPicture) {
      const previousPath = path.join(__dirname, '../../uploads/profile-pictures', path.basename(previousPicture));
      try {
        await fs.promises.unlink(previousPath);
      } catch (err) {
        if (err.code !== 'ENOENT') {
          console.error('Failed to remove replaced profile picture:', err);
        }
      }
    }

    return res.status(200).json({
      profile_picture_url: `/media/profile-pictures/${encodeURIComponent(profile.profilePicture)}`,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/students/profile
const getProfile = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user);
    const skills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
    skills.sort((a, b) => (a.skill?.name || '').localeCompare(b.skill?.name || ''));
    const resumesCount = await Resume.countDocuments({ studentProfile: profile._id });

    return res.status(200).json(formatProfile(profile, skills, resumesCount));
  } catch (err) {
    next(err);
  }
};

// PUT /api/students/profile
const updateProfile = async (req, res, next) => {
  try {
    let profile = await getOrCreateProfile(req.user);

    const { full_name, college, degree, graduation_year, location, preferred_role, bio } = req.body;

    if (full_name !== undefined) profile.fullName = full_name;
    if (college !== undefined) profile.college = college;
    if (degree !== undefined) profile.degree = degree;
    if (graduation_year !== undefined) {
      profile.graduationYear = graduation_year ? parseInt(graduation_year, 10) : null;
    }
    if (location !== undefined) profile.location = location;
    if (preferred_role !== undefined) profile.preferredRole = preferred_role;
    if (bio !== undefined) profile.bio = bio;

    await profile.save();

    const skills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
    skills.sort((a, b) => (a.skill?.name || '').localeCompare(b.skill?.name || ''));
    const resumesCount = await Resume.countDocuments({ studentProfile: profile._id });

    return res.status(200).json(formatProfile(profile, skills, resumesCount));
  } catch (err) {
    next(err);
  }
};

// POST /api/students/upload-resume
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: 'No resume file provided.' });
    }

    const profile = await getOrCreateProfile(req.user);

    // 1. Read uploaded file from disk and extract text
    const fileBuffer = fs.readFileSync(req.file.path);
    const extractedText = await extractTextFromPdf(fileBuffer);

    // 2. Save Resume record
    const resume = await Resume.create({
      studentProfile: profile._id,
      fileName: req.file.originalname,
      filePath: req.file.path,
      rawText: extractedText,
    });

    // 3. Extract and normalize skills
    const identifiedSkills = extractSkills(extractedText);
    const identifiedSoftSkills = extractSoftSkills(extractedText);
    profile.softSkills = [...new Set([...(profile.softSkills || []), ...identifiedSoftSkills])].sort();
    await profile.save();

    // 4. Save extracted skills (upsert to avoid duplicates)
    const newSkillsAdded = [];
    for (const skillName of identifiedSkills) {
      const skillObj = await Skill.findOneAndUpdate(
        { name: skillName },
        { $setOnInsert: { name: skillName, category: 'General' } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      const existing = await StudentSkill.findOne({
        studentProfile: profile._id,
        skill: skillObj._id,
      });

      if (!existing) {
        await StudentSkill.create({
          studentProfile: profile._id,
          skill: skillObj._id,
          resume: resume._id,
          isManuallyAdded: false,
        });
        newSkillsAdded.push(skillName);
      } else if (!existing.resume) {
        existing.resume = resume._id;
        await existing.save();
      }
    }

    // 5. Recompute recommendations
    await computeAndSaveRecommendations(profile._id);

    // 6. Retrieve all student skill names
    const allStudentSkills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
    const allSkillNames = allStudentSkills.map((ss) => ss.skill?.name).filter(Boolean);

    return res.status(201).json({
      message: `Resume parsed successfully. Extracted ${identifiedSkills.length} technical skills and ${identifiedSoftSkills.length} soft skills.`,
      resume_id: resume._id.toString(),
      file_name: resume.fileName,
      extracted_skills: identifiedSkills,
      extracted_soft_skills: identifiedSoftSkills,
      all_soft_skills: profile.softSkills,
      all_skills: allSkillNames,
      extracted_text_preview:
        extractedText.slice(0, 300) + (extractedText.length > 300 ? '...' : ''),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/students/extract-projects
const extractResumeProjects = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user);
    const latestResume = await Resume.findOne({ studentProfile: profile._id }).sort({ uploadedAt: -1 });

    if (!latestResume) {
      return res.status(404).json({ detail: 'Upload a resume before extracting projects.' });
    }
    if (!latestResume.rawText.trim()) {
      return res.status(422).json({ detail: 'No readable text was found in the latest resume.' });
    }

    profile.projects = extractProjects(latestResume.rawText);
    await profile.save();

    return res.status(200).json({
      message: profile.projects.length
        ? `Extracted ${profile.projects.length} project${profile.projects.length === 1 ? '' : 's'} from your resume.`
        : 'No project descriptions were found in a Projects section of your resume.',
      projects: profile.projects,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/students/skills
const getSkills = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user);

    const skills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
    skills.sort((a, b) => (a.skill?.name || '').localeCompare(b.skill?.name || ''));

    return res.status(200).json(
      skills.map((ss) => ({
        id: ss._id.toString(),
        skill_id: ss.skill?._id?.toString(),
        name: ss.skill?.name,
        category: ss.skill?.category,
        is_manually_added: ss.isManuallyAdded,
        created_at: ss.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/students/skills
const addSkill = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user);

    const skillName = (req.body.name || '').trim();
    if (!skillName) {
      return res.status(400).json({ detail: 'Skill name is required.' });
    }

    const skillObj = await Skill.findOneAndUpdate(
      { name: skillName },
      { $setOnInsert: { name: skillName, category: req.body.category || 'General' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    let studentSkill = await StudentSkill.findOne({
      studentProfile: profile._id,
      skill: skillObj._id,
    }).populate('skill');

    if (existingSkill(studentSkill)) {
      await computeAndSaveRecommendations(profile._id);
      return res.status(200).json({
        id: studentSkill._id.toString(),
        skill_id: studentSkill.skill?._id?.toString(),
        name: studentSkill.skill?.name,
        category: studentSkill.skill?.category,
        is_manually_added: studentSkill.isManuallyAdded,
        created_at: studentSkill.createdAt,
      });
    }

    studentSkill = await StudentSkill.create({
      studentProfile: profile._id,
      skill: skillObj._id,
      isManuallyAdded: true,
    });
    studentSkill = await studentSkill.populate('skill');

    await computeAndSaveRecommendations(profile._id);

    return res.status(201).json({
      id: studentSkill._id.toString(),
      skill_id: studentSkill.skill?._id?.toString(),
      name: studentSkill.skill?.name,
      category: studentSkill.skill?.category,
      is_manually_added: studentSkill.isManuallyAdded,
      created_at: studentSkill.createdAt,
    });
  } catch (err) {
    next(err);
  }
};

function existingSkill(s) {
  return !!s;
}

// DELETE /api/students/skills/:skillId
const deleteSkill = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ detail: 'Student profile not found.' });
    }

    const skillId = req.params.skillId;
    // skillId could be either StudentSkill._id or Skill._id
    const studentSkill = await StudentSkill.findOne({
      studentProfile: profile._id,
      $or: [{ _id: skillId }, { skill: skillId }],
    });

    if (!studentSkill) {
      return res.status(404).json({ detail: 'Skill not found in your profile.' });
    }

    await StudentSkill.findByIdAndDelete(studentSkill._id);
    await computeAndSaveRecommendations(profile._id);

    return res.status(200).json({ message: 'Skill removed successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  uploadResume,
  extractResumeProjects,
  getSkills,
  addSkill,
  deleteSkill,
};
