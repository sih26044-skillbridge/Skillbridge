/**
 * Auth Controller — register, login, logout, current user (Mongoose version)
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, StudentProfile, RecruiterProfile, StudentSkill, Resume, Job } = require('../models');
const { notifyAdmins } = require('./notificationController');
const { getPlatformSettings } = require('../utils/adminHelpers');

/** Generate JWT access + refresh tokens */
function generateTokens(userId) {
  const access = jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '7d',
  });
  const refresh = jwt.sign({ userId: userId.toString(), type: 'refresh' }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d',
  });
  return { access, refresh };
}

/** Format user object for API responses */
async function formatUser(user) {
  let studentProfileData = null;
  let recruiterProfileData = null;

  if (user.role === 'student') {
    const profile = await StudentProfile.findOne({ user: user._id });
    if (profile) {
      const skills = await StudentSkill.find({ studentProfile: profile._id }).populate('skill');
      const resumesCount = await Resume.countDocuments({ studentProfile: profile._id });
      studentProfileData = formatStudentProfile(profile, skills, resumesCount, user);
    }
  } else if (user.role === 'recruiter') {
    const profile = await RecruiterProfile.findOne({ user: user._id });
    if (profile) {
      const activeJobsCount = await Job.countDocuments({ recruiter: profile._id, isActive: true });
      recruiterProfileData = formatRecruiterProfile(profile, activeJobsCount, user);
    }
  }

  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    is_staff: user.isStaff,
    student_profile: studentProfileData,
    recruiter_profile: recruiterProfileData,
  };
}

function formatStudentProfile(p, skills = [], resumesCount = 0, user = null) {
  if (!p) return null;
  return {
    id: p._id.toString(),
    username: user?.username || p.user?.username,
    email: user?.email || p.user?.email,
    full_name: p.fullName,
    college: p.college,
    degree: p.degree,
    graduation_year: p.graduationYear,
    location: p.location,
    preferred_role: p.preferredRole,
    bio: p.bio,
    profile_picture_url: p.profilePicture
      ? `/media/profile-pictures/${encodeURIComponent(p.profilePicture)}`
      : null,
    soft_skills: p.softSkills || [],
    skills: skills.map((ss) => ({
      id: ss._id.toString(),
      skill_id: ss.skill?._id?.toString(),
      name: ss.skill?.name,
      category: ss.skill?.category,
      is_manually_added: ss.isManuallyAdded,
      created_at: ss.createdAt,
    })),
    resumes_count: resumesCount,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function formatRecruiterProfile(p, activeJobsCount = 0, user = null) {
  if (!p) return null;
  return {
    id: p._id.toString(),
    username: user?.username || p.user?.username,
    email: user?.email || p.user?.email,
    company_name: p.companyName,
    company_logo_url: p.companyLogo
      ? `/media/company-logos/${encodeURIComponent(p.companyLogo)}`
      : null,
    company_website: p.companyWebsite,
    company_description: p.companyDescription,
    location: p.location,
    contact_email: p.contactEmail,
    contact_phone: p.contactPhone,
    verification_status: p.verificationStatus || 'pending',
    verification_note: p.verificationNote || '',
    verified_at: p.verifiedAt || null,
    active_jobs_count: activeJobsCount,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { username, email, password, role, full_name, company_name, college, location } = req.body;

    if (!username || !email || !password || !role) {
      return res.status(400).json({ detail: 'username, email, password, and role are required.' });
    }
    if (!['student', 'recruiter'].includes(role)) {
      return res.status(400).json({ detail: 'Role must be "student" or "recruiter".' });
    }

    const platformSettings = await getPlatformSettings();
    if (role === 'student' && !platformSettings.allowStudentRegistration) {
      return res.status(403).json({ detail: 'Student registration is currently paused by the administrator.' });
    }
    if (role === 'recruiter' && !platformSettings.allowRecruiterRegistration) {
      return res.status(403).json({ detail: 'Recruiter registration is currently paused by the administrator.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ detail: 'Password must be at least 6 characters.' });
    }

    // Check uniqueness
    const existing = await User.findOne({
      $or: [{ username: username.trim() }, { email: email.trim().toLowerCase() }],
    });
    if (existing) {
      const field = existing.username === username.trim() ? 'username' : 'email';
      return res.status(400).json({ detail: `A user with this ${field} already exists.` });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
    });

    if (role === 'student') {
      await StudentProfile.create({
        user: user._id,
        fullName: full_name || username.trim(),
        college: college || '',
        location: location || '',
      });
    } else if (role === 'recruiter') {
      await RecruiterProfile.create({
        user: user._id,
        companyName: company_name || `${username.trim()} Inc`,
        location: location || '',
        contactEmail: email.trim().toLowerCase(),
      });
    }

    notifyAdmins({
      type: role === 'student' ? 'admin_student_registered' : 'admin_recruiter_registered',
      title: role === 'student' ? 'New Student Registration' : 'New Recruiter Registration',
      message:
        role === 'student'
          ? 'A new student account has registered.'
          : 'A new recruiter/company account has registered.',
      icon: role === 'student' ? 'send' : 'briefcase',
      linkUrl: '/admin/users',
      eventKey: `registration:${user._id.toString()}`,
    });

    const { access, refresh } = generateTokens(user._id);
    const userData = await formatUser(user);

    return res.status(201).json({
      message: 'Registration successful.',
      tokens: { refresh, access },
      user: userData,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ detail: 'Please provide both username and password.' });
    }

    // Support login by username or email
    const trimmedInput = username.trim();
    const user = await User.findOne({
      $or: [{ username: trimmedInput }, { email: trimmedInput.toLowerCase() }],
    });

    if (!user) {
      return res.status(401).json({ detail: 'Invalid credentials. Please verify your username/email and password.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return res.status(401).json({ detail: 'Invalid credentials. Please verify your username/email and password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ detail: 'This account has been disabled.' });
    }

    const { access, refresh } = generateTokens(user._id);
    const userData = await formatUser(user);

    return res.status(200).json({
      message: 'Login successful.',
      tokens: { refresh, access },
      user: userData,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  return res.status(200).json({ message: 'Logged out successfully.' });
};

// GET /api/auth/me
const me = async (req, res, next) => {
  try {
    const userData = await formatUser(req.user);
    return res.status(200).json(userData);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password) {
      return res.status(400).json({ detail: 'Current password and new password are required.' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ detail: 'New password must be at least 6 characters.' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ detail: 'User not found.' });
    }
    const match = await bcrypt.compare(String(current_password), user.passwordHash);
    if (!match) {
      return res.status(400).json({ detail: 'Current password is incorrect.' });
    }
    user.passwordHash = await bcrypt.hash(String(new_password), 12);
    await user.save();
    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/platform-config
const getPublicPlatformConfig = async (req, res, next) => {
  try {
    const settings = await getPlatformSettings();
    return res.status(200).json({
      allow_student_registration: settings.allowStudentRegistration,
      allow_recruiter_registration: settings.allowRecruiterRegistration,
      require_recruiter_approval: settings.requireRecruiterApproval,
      maintenance_banner: settings.maintenanceBanner,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
  changePassword,
  getPublicPlatformConfig,
  formatStudentProfile,
  formatRecruiterProfile,
};
