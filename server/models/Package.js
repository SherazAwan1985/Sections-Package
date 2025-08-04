const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  version: {
    type: String,
    default: '1.0.0'
  },
  author: {
    shopDomain: {
      type: String,
      required: true
    },
    shopName: {
      type: String,
      required: true
    }
  },
  sections: [{
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true
    },
    order: {
      type: Number,
      default: 0
    }
  }],
  category: {
    type: String,
    required: true,
    enum: ['complete-theme', 'landing-page', 'product-showcase', 'blog-template', 'custom']
  },
  tags: [{
    type: String,
    trim: true
  }],
  preview: {
    image: {
      type: String,
      default: ''
    },
    demoUrl: {
      type: String,
      default: ''
    },
    screenshots: [{
      type: String
    }]
  },
  pricing: {
    type: {
      type: String,
      enum: ['free', 'paid'],
      default: 'free'
    },
    amount: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  requirements: {
    shopifyPlan: {
      type: String,
      enum: ['basic', 'shopify', 'advanced', 'plus'],
      default: 'basic'
    },
    themes: [{
      type: String
    }],
    apps: [{
      name: String,
      required: Boolean
    }]
  },
  installation: {
    instructions: {
      type: String,
      default: ''
    },
    autoInstall: {
      type: Boolean,
      default: true
    },
    backupRequired: {
      type: Boolean,
      default: true
    }
  },
  stats: {
    downloads: {
      type: Number,
      default: 0
    },
    installs: {
      type: Number,
      default: 0
    },
    rating: {
      average: {
        type: Number,
        default: 0
      },
      count: {
        type: Number,
        default: 0
      }
    },
    views: {
      type: Number,
      default: 0
    }
  },
  reviews: [{
    shopDomain: String,
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
packageSchema.index({ category: 1 });
packageSchema.index({ 'author.shopDomain': 1 });
packageSchema.index({ isPublic: 1, isActive: 1 });
packageSchema.index({ tags: 1 });
packageSchema.index({ 'stats.rating.average': -1 });
packageSchema.index({ 'stats.downloads': -1 });
packageSchema.index({ isFeatured: 1 });

// Virtual for populated sections
packageSchema.virtual('populatedSections', {
  ref: 'Section',
  localField: 'sections.sectionId',
  foreignField: '_id'
});

// Method to add review
packageSchema.methods.addReview = function(shopDomain, rating, comment) {
  this.reviews.push({ shopDomain, rating, comment });
  
  // Recalculate average rating
  const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
  this.stats.rating.average = totalRating / this.reviews.length;
  this.stats.rating.count = this.reviews.length;
  
  return this.save();
};

// Method to increment downloads
packageSchema.methods.incrementDownloads = function() {
  this.stats.downloads += 1;
  return this.save();
};

// Method to increment installs
packageSchema.methods.incrementInstalls = function() {
  this.stats.installs += 1;
  return this.save();
};

// Static method to find featured packages
packageSchema.statics.findFeatured = function(limit = 6) {
  return this.find({ isFeatured: true, isPublic: true, isActive: true })
    .populate('sections.sectionId')
    .sort({ 'stats.rating.average': -1 })
    .limit(limit);
};

module.exports = mongoose.model('Package', packageSchema);
