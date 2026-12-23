
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

import User from './models/User.js';
import Item from './models/Item.js';
import CV from './models/CV.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

app.use(cors({ origin: true }));
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✓ MongoDB connected'))
  .catch(err => console.error('MongoDB connection failed:', err.message));

// Authentication
const auth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'Please sign in first.' });
  }

  try {
    req.userId = jwt.verify(token, JWT_SECRET).id;
    next();
  } catch {
    return res.status(401).json({
      message: 'Session expired. Please sign in again.'
    });
  }
};

// Image upload settings
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed.'));
    }
  }
});

// Allowed item fields
const allowedFields = [
  'type',
  'title',
  'description',
  'extra',
  'image',
  'technologies',
  'liveUrl',
  'githubUrl',
  'category',
  'percentage',
  'level',
  'company',
  'employmentType',
  'startDate',
  'endDate',
  'currentlyWorking',
  'institution',
  'degree',
  'grade',
  'startYear',
  'graduationYear'
];

const getItemData = (body) => {
  const data = {};

  allowedFields.forEach(field => {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  });

  if (typeof data.technologies === 'string') {
    data.technologies = data.technologies
      .split(',')
      .map(value => value.trim())
      .filter(Boolean);
  }

  if (data.percentage !== undefined) {
    data.percentage = Number(data.percentage);
  }

  return data;
};

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1
      ? 'connected'
      : 'disconnected'
  });
});

// Signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email and password are required.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters.'
      });
    }

    const exists = await User.findOne({
      email: email.toLowerCase()
    });

    if (exists) {
      return res.status(409).json({
        message: 'An account with this email already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash
    });

    const token = jwt.sign(
      { id: user._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (e) {
    res.status(500).json({
      message: 'Could not create account.',
      error: e.message
    });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const user = await User.findOne({
      email: (req.body.email || '').toLowerCase()
    });

    if (
      !user ||
      !(await bcrypt.compare(
        req.body.password || '',
        user.passwordHash
      ))
    ) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      { id: user._id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (e) {
    res.status(500).json({
      message: 'Login failed.',
      error: e.message
    });
  }
});

// Get current user
app.get('/api/auth/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    res.json({ user });
  } catch (e) {
    res.status(500).json({
      message: 'Could not get user.'
    });
  }
});

// Update current user
app.put('/api/auth/me', auth, async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      name,
      email,
      phone,
      bio,
      socialLinks
    } = req.body;

    const updatedName =
      firstName !== undefined || lastName !== undefined
        ? `${firstName || ''} ${lastName || ''}`.trim()
        : String(name || '').trim();

    const updatedEmail = String(email || '')
      .trim()
      .toLowerCase();

    if (!updatedName || !updatedEmail) {
      return res.status(400).json({
        message: 'Name and email are required.'
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(updatedEmail)) {
      return res.status(400).json({
        message: 'Invalid email address.'
      });
    }

    const existingUser = await User.findOne({
      email: updatedEmail,
      _id: { $ne: req.userId }
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email already exists.'
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    user.name = updatedName;
    user.email = updatedEmail;

    if (firstName !== undefined) {
      user.firstName = String(firstName).trim();
    }

    if (lastName !== undefined) {
      user.lastName = String(lastName).trim();
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    if (bio !== undefined) {
      user.bio = String(bio).trim();
    }

    if (socialLinks && typeof socialLinks === 'object') {
      user.socialLinks = {
        facebook: String(socialLinks.facebook || ''),
        x: String(socialLinks.x || ''),
        linkedin: String(socialLinks.linkedin || ''),
        instagram: String(socialLinks.instagram || '')
      };
    }

    await user.save();

    const safeUser = user.toObject();
    delete safeUser.passwordHash;

    res.json({
      message: 'Profile updated successfully.',
      user: safeUser
    });

  } catch (error) {
    console.error('Profile update error:', error);

    res.status(500).json({
      message: 'Profile update failed.'
    });
  }
});

/* Change Account Password */
app.put('/api/auth/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Both passwords are required.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'New password must be at least 6 characters.'
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(400).json({
        message: 'Current password is incorrect.'
      });
    }

    const samePassword = await bcrypt.compare(
      newPassword,
      user.passwordHash
    );

    if (samePassword) {
      return res.status(400).json({
        message: 'Choose a different new password.'
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.json({
      message: 'Password changed successfully.'
    });

  } catch (error) {
    console.error('Password change error:', error);

    res.status(500).json({
      message: 'Could not change password.'
    });
  }
});


// Upload project image
app.post('/api/upload', auth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        message: err.message || 'Image upload failed.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: 'Please select an image.'
      });
    }

    const imageUrl =
      `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

    res.status(201).json({
      message: 'Image uploaded successfully.',
      imageUrl
    });
  });
});
/* Upload profile picture */
app.post('/api/profile/avatar', auth, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    try {
      if (err) {
        return res.status(400).json({
          message: err.message || 'Image upload failed.'
        });
      }

      if (!req.file) {
        return res.status(400).json({
          message: 'Please select a profile picture.'
        });
      }

      const allowedTypes = ['image/jpeg', 'image/png'];

      if (!allowedTypes.includes(req.file.mimetype)) {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
          message: 'Only JPG and PNG images are allowed.'
        });
      }

      const user = await User.findById(req.userId);

      if (!user) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          message: 'User not found.'
        });
      }

      const imageUrl =
        `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

      user.profileImage = imageUrl;

      await user.save();

      const safeUser = user.toObject();
      delete safeUser.passwordHash;

      res.status(200).json({
        message: 'Profile picture updated successfully.',
        imageUrl,
        user: safeUser
      });

    } catch (error) {
      console.error('Profile image upload error:', error);

      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        message: 'Profile picture upload failed.'
      });
    }
  });
});
/* Get items */
app.get('/api/items', auth, async (req, res) => {
  try {
    const items = await Item.find({
      user: req.userId
    }).sort({ createdAt: -1 });

    res.json(items);

  } catch (e) {
    res.status(500).json({
      message: 'Unable to load items.'
    });
  }
});
/* Create item */
app.post('/api/items', auth, async (req, res) => {
  try {
    const data = getItemData(req.body);

    if (!data.type || !data.title) {
      return res.status(400).json({
        message: 'Type and title are required.'
      });
    }

    const item = await Item.create({
      ...data,
      user: req.userId
    });

    res.status(201).json(item);

  } catch (e) {
    res.status(500).json({
      message: 'Could not create item.',
      error: e.message
    });
  }
});


/* Update item */
app.put('/api/items/:id', auth, async (req, res) => {
  try {
    const data = getItemData(req.body);

    const item = await Item.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId
      },
      data,
      {
        new: true,
        runValidators: true
      }
    );

    if (!item) {
      return res.status(404).json({
        message: 'Item not found.'
      });
    }

    res.json(item);

  } catch (e) {
    res.status(500).json({
      message: 'Could not update item.'
    });
  }
});


/* Delete item */
app.delete('/api/items/:id', auth, async (req, res) => {
  try {
    const item = await Item.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!item) {
      return res.status(404).json({
        message: 'Item not found.'
      });
    }

    res.json({
      message: 'Deleted successfully.'
    });

  } catch (e) {
    res.status(500).json({
      message: 'Could not delete item.'
    });
  }
});
/* CV APIs */

const allowedCVFields = [
  'title',
  'fullName',
  'jobTitle',
  'email',
  'phone',
  'address',
  'summary',
  'education',
  'experience',
  'skills',
  'projects',
  'certifications',
  'languages',
  'photo',
  'template',
  'sectionsOrder'
];

const defaultSectionsOrder = [
  'summary',
  'experience',
  'education',
  'projects',
  'skills',
  'certifications',
  'languages'
];

const getCVData = (body = {}) => {
  const data = {};

  allowedCVFields.forEach(field => {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  });

  if (
    data.template !== undefined &&
    !['minimal', 'modern', 'aurora'].includes(data.template)
  ) {
    throw new Error('Invalid CV template.');
  }

  if (data.sectionsOrder !== undefined) {
    if (!Array.isArray(data.sectionsOrder)) {
      throw new Error('Sections order must be an array.');
    }

    const filteredOrder = data.sectionsOrder.filter(
      section => defaultSectionsOrder.includes(section)
    );

    data.sectionsOrder = [
      ...new Set(filteredOrder),
      ...defaultSectionsOrder.filter(
        section => !filteredOrder.includes(section)
      )
    ];
  }

  return data;
};


// CREATE CV
app.post('/api/cvs', auth, async (req, res) => {
  try {
    const data = getCVData(req.body);

    if (!data.fullName || !String(data.fullName).trim()) {
      return res.status(400).json({
        message: 'Full name is required.'
      });
    }

    data.title = String(
      data.title || data.jobTitle || 'My Professional CV'
    ).trim();

    if (!data.template) {
      data.template = 'aurora';
    }

    const cv = await CV.create({
      ...data,
      user: req.userId
    });

    res.status(201).json({
      message: 'CV saved successfully.',
      cv
    });

  } catch (error) {
    console.error('Save CV Error:', error);
    res.status(400).json({
      message: error.message || 'Could not save CV.'
    });
  }
});


// GET ALL CVs
app.get('/api/cvs', auth, async (req, res) => {
  try {
    const cvs = await CV.find({
      user: req.userId
    }).sort({ updatedAt: -1 });

    res.json({ cvs });

  } catch (error) {
    console.error('Fetch CVs Error:', error);
    res.status(500).json({
      message: 'Could not fetch CVs.'
    });
  }
});


// UPDATE CV
app.put('/api/cvs/:id', auth, async (req, res) => {
  try {
    const data = getCVData(req.body);

    const cv = await CV.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId
      },
      {
        $set: data
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!cv) {
      return res.status(404).json({
        message: 'CV not found.'
      });
    }

    res.json({
      message: 'CV updated successfully.',
      cv
    });

  } catch (error) {
    console.error('Update CV Error:', error);
    res.status(400).json({
      message: error.message || 'Could not update CV.'
    });
  }
});


// DELETE CV
app.delete('/api/cvs/:id', auth, async (req, res) => {
  try {
    const cv = await CV.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!cv) {
      return res.status(404).json({
        message: 'CV not found.'
      });
    }

    res.json({
      message: 'CV deleted successfully.'
    });

  } catch (error) {
    console.error('Delete CV Error:', error);
    res.status(500).json({
      message: 'Could not delete CV.'
    });
  }
});


/* Start server */
app.listen(PORT, () => {
  console.log(`✓ API server running at http://localhost:${PORT}`);
});
