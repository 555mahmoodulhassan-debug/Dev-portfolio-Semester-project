
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  firstName: {
    type: String,
    trim: true,
    default: ''
  },

  lastName: {
    type: String,
    trim: true,
    default: ''
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  passwordHash: {
    type: String,
    required: true
  },

  profileImage: {
    type: String,
    default: ''
  },

  phone: {
    type: String,
    default: '',
    trim: true
  },

  bio: {
    type: String,
    default: '',
    trim: true
  },

  socialLinks: {
    facebook: { type: String, default: '' },
    x: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    instagram: { type: String, default: '' }
  }

}, { timestamps: true });

export default mongoose.model('User', userSchema);
