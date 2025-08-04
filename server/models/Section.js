const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['hero', 'product', 'collection', 'testimonial', 'feature', 'footer', 'header', 'custom']
  },
  tags: [{
    type: String,
    trim: true
  }],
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
  liquid: {
    type: String,
    required: true
  },
  schema: {
    type: Object,
    required: true
  },
  css: {
    type: String,
    default: ''
  },
  javascript: {
    type: String,
    default: ''
  },
  preview: {
    image: {
      type: String,
      default: ''
    },
    demoUrl: {
      type: String,
      default: ''
    }
  },
  settings: {
    responsive: {
      type: Boolean,
      default: true
    },
    accessibility: {
      type: Boolean,
      default: true
    },
    seoOptimized: {
      type: Boolean,
      default: true
    }
  },
  compatibility: {
    themes: [{
      type: String
    }],
    shopifyVersion: {
      type: String,
      default: '2.0'
    }
  },
  stats: {
    downloads: {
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
  isPublic: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  version: {
    type: String,
    default: '1.0.0'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
sectionSchema.index({ category: 1 });
sectionSchema.index({ 'author.shopDomain': 1 });
sectionSchema.index({ isPublic: 1, isActive: 1 });
sectionSchema.index({ tags: 1 });
sectionSchema.index({ 'stats.rating.average': -1 });
sectionSchema.index({ 'stats.downloads': -1 });

// Virtual for full rating
sectionSchema.virtual('fullRating').get(function() {
  return {
    average: this.stats.rating.average,
    count: this.stats.rating.count,
    stars: Math.round(this.stats.rating.average)
  };
});

// Method to increment downloads
sectionSchema.methods.incrementDownloads = function() {
  this.stats.downloads += 1;
  return this.save();
};

// Method to increment views
sectionSchema.methods.incrementViews = function() {
  this.stats.views += 1;
  return this.save();
};

// Static method to find popular sections
sectionSchema.statics.findPopular = function(limit = 10) {
  return this.find({ isPublic: true, isActive: true })
    .sort({ 'stats.downloads': -1, 'stats.rating.average': -1 })
    .limit(limit);
};

module.exports = mongoose.model('Section', sectionSchema);
