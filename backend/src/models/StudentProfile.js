const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true },
    college: { type: String, default: '' },
    degree: { type: String, default: '' },
    graduationYear: { type: Number, default: null },
    location: { type: String, default: '' },
    preferredRole: { type: String, default: '' },
    bio: { type: String, default: '' },
    profilePicture: { type: String, default: '' },
    softSkills: { type: [String], default: [] },
    projects: {
      type: [{
        title: { type: String, required: true },
        description: { type: String, required: true },
      }],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);

