
import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  type: {
    type: String,
    enum: ['project', 'skill', 'experience', 'education', 'message'],
    required: true
  },

  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  extra: { type: String, default: '' },

  // Project fields
  image: { type: String, default: '' },
  technologies: { type: [String], default: [] },
  liveUrl: { type: String, default: '' },
  githubUrl: { type: String, default: '' },

  // Skill fields
  category: { type: String, default: '' },
  percentage: { type: Number, min: 0, max: 100, default: 0 },
  level: { type: String, default: '' },

  // Experience fields
  company: { type: String, default: '' },
  employmentType: { type: String, default: '' },
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  currentlyWorking: { type: Boolean, default: false },

  // Education fields
  institution: { type: String, default: '' },
  degree: { type: String, default: '' },
  grade: { type: String, default: '' },
  startYear: { type: String, default: '' },
  graduationYear: { type: String, default: '' }

}, { timestamps: true });

export default mongoose.model('Item', itemSchema);
