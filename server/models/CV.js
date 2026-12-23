
import mongoose from 'mongoose';

const cvSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  title: { type: String, required: true, trim: true },
  fullName: { type: String, default: '' },
  jobTitle: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  summary: { type: String, default: '' },
  education: { type: String, default: '' },
  experience: { type: String, default: '' },
  skills: { type: String, default: '' },
  projects: { type: String, default: '' },
  certifications: { type: String, default: '' },
  languages: { type: String, default: '' },
  photo: { type: String, default: '' },

  template: {
    type: String,
    enum: ['minimal', 'modern', 'aurora'],
    default: 'aurora'
  },

  sectionsOrder: {
    type: [String],
    default: [
      'summary',
      'experience',
      'education',
      'projects',
      'skills',
      'certifications',
      'languages'
    ]
  }

}, { timestamps: true });

export default mongoose.model('CV', cvSchema);
