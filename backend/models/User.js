const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Please add a username'],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [5, 'Password must be at least 5 characters long'],
      select: false, // Prevents password from being returned in queries by default
    },
    role: {
      type: String,
      enum: ['CITIZEN', 'DEPT_OFFICER', 'ADMIN'],
      default: 'CITIZEN',
    },
    department: {
      type: String,
      enum: ['HYGIENE', 'ROADS', 'ELECTRICITY', 'WATER', 'SAFETY', 'INFRA', 'OTHER', 'NONE'],
      default: 'NONE',
    },
    phoneNumber: {
      type: String,
      default: '',
    },
    points: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Auto-creates createdAt and updatedAt fields
  }
);

// Mongoose Pre-Save Middleware (runs automatically before saving a user doc)
userSchema.pre('save', async function (next) {
  // Only hash password if it has been modified or is new
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Custom Schema Method: compare input password with hashed database password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
