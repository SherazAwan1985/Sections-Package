const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema({
  shopDomain: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  accessToken: {
    type: String,
    required: true
  },
  shopName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  plan: {
    type: String,
    default: 'basic'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  installedAt: {
    type: Date,
    default: Date.now
  },
  lastActiveAt: {
    type: Date,
    default: Date.now
  },
  settings: {
    autoUpdate: {
      type: Boolean,
      default: true
    },
    notifications: {
      type: Boolean,
      default: true
    },
    theme: {
      type: String,
      default: 'light'
    }
  },
  subscription: {
    status: {
      type: String,
      enum: ['active', 'inactive', 'trial', 'cancelled'],
      default: 'trial'
    },
    trialEndsAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days trial
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'monthly'
    }
  }
}, {
  timestamps: true
});

// Index for faster queries
shopSchema.index({ shopDomain: 1 });
shopSchema.index({ isActive: 1 });

// Update lastActiveAt on save
shopSchema.pre('save', function(next) {
  this.lastActiveAt = new Date();
  next();
});

module.exports = mongoose.model('Shop', shopSchema);
