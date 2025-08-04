const express = require('express');
const { body, validationResult } = require('express-validator');
const Package = require('../models/Package');
const Section = require('../models/Section');
const { authenticateShop, checkSubscription } = require('../middleware/shopifyAuth');

const router = express.Router();

// Get all packages
router.get('/', authenticateShop, async (req, res) => {
  try {
    const { category, tags, search, page = 1, limit = 12, sort = 'recent' } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = {
      $or: [
        { isPublic: true, isActive: true },
        { 'author.shopDomain': req.shop.shopDomain }
      ]
    };

    if (category && category !== 'all') {
      query.category = category;
    }

    if (tags) {
      query.tags = { $in: tags.split(',') };
    }

    if (search) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { tags: { $regex: search, $options: 'i' } }
        ]
      });
    }

    // Sort options
    let sortOption = {};
    switch (sort) {
      case 'popular':
        sortOption = { 'stats.downloads': -1, 'stats.rating.average': -1 };
        break;
      case 'rating':
        sortOption = { 'stats.rating.average': -1, 'stats.rating.count': -1 };
        break;
      case 'recent':
      default:
        sortOption = { createdAt: -1 };
        break;
    }

    const packages = await Package.find(query)
      .populate('sections.sectionId', 'name category preview')
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Package.countDocuments(query);

    res.json({
      success: true,
      packages,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch packages' });
  }
});

// Get single package
router.get('/:id', authenticateShop, async (req, res) => {
  try {
    const package = await Package.findById(req.params.id)
      .populate('sections.sectionId');

    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }

    // Check if user can access this package
    if (!package.isPublic && package.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Increment views if not the author
    if (package.author.shopDomain !== req.shop.shopDomain) {
      package.stats.views += 1;
      await package.save();
    }

    res.json({
      success: true,
      package
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch package' });
  }
});

// Create new package
router.post('/',
  authenticateShop,
  checkSubscription,
  [
    body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Name is required and must be less than 100 characters'),
    body('description').trim().isLength({ min: 10, max: 500 }).withMessage('Description must be between 10-500 characters'),
    body('category').isIn(['complete-theme', 'landing-page', 'product-showcase', 'blog-template', 'custom']).withMessage('Invalid category'),
    body('sections').isArray({ min: 1 }).withMessage('At least one section is required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        name,
        description,
        category,
        tags,
        sections,
        preview,
        pricing,
        requirements,
        installation,
        isPublic
      } = req.body;

      // Verify all sections exist and user has access
      const sectionIds = sections.map(s => s.sectionId);
      const existingSections = await Section.find({
        _id: { $in: sectionIds },
        $or: [
          { isPublic: true },
          { 'author.shopDomain': req.shop.shopDomain }
        ]
      });

      if (existingSections.length !== sectionIds.length) {
        return res.status(400).json({ error: 'Some sections not found or access denied' });
      }

      const package = new Package({
        name,
        description,
        category,
        tags: tags || [],
        author: {
          shopDomain: req.shop.shopDomain,
          shopName: req.shop.shopName
        },
        sections: sections.map((s, index) => ({
          sectionId: s.sectionId,
          order: s.order || index
        })),
        preview: preview || {},
        pricing: pricing || { type: 'free', amount: 0 },
        requirements: requirements || {},
        installation: installation || {},
        isPublic: isPublic || false
      });

      await package.save();

      res.status(201).json({
        success: true,
        message: 'Package created successfully',
        package
      });

    } catch (error) {
      res.status(500).json({ error: 'Failed to create package' });
    }
  }
);

// Update package
router.put('/:id', authenticateShop, checkSubscription, async (req, res) => {
  try {
    const package = await Package.findById(req.params.id);

    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }

    // Check if user owns this package
    if (package.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updates = req.body;
    delete updates.author; // Prevent author modification
    delete updates.stats; // Prevent stats manipulation

    Object.assign(package, updates);
    await package.save();

    res.json({
      success: true,
      message: 'Package updated successfully',
      package
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to update package' });
  }
});

// Delete package
router.delete('/:id', authenticateShop, async (req, res) => {
  try {
    const package = await Package.findById(req.params.id);

    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }

    // Check if user owns this package
    if (package.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await Package.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Package deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to delete package' });
  }
});

// Install package
router.post('/:id/install', authenticateShop, checkSubscription, async (req, res) => {
  try {
    const package = await Package.findById(req.params.id)
      .populate('sections.sectionId');

    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }

    if (!package.isPublic && package.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Increment installs if not the author
    if (package.author.shopDomain !== req.shop.shopDomain) {
      await package.incrementInstalls();
    }

    // Return installation data
    const installationData = {
      package: {
        name: package.name,
        version: package.version,
        instructions: package.installation.instructions
      },
      sections: package.sections.map(s => ({
        name: s.sectionId.name,
        liquid: s.sectionId.liquid,
        schema: s.sectionId.schema,
        css: s.sectionId.css,
        javascript: s.sectionId.javascript,
        order: s.order
      }))
    };

    res.json({
      success: true,
      message: 'Package ready for installation',
      installation: installationData
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to prepare package installation' });
  }
});

// Add review to package
router.post('/:id/review', authenticateShop, checkSubscription, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const package = await Package.findById(req.params.id);

    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }

    // Check if user already reviewed this package
    const existingReview = package.reviews.find(r => r.shopDomain === req.shop.shopDomain);
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this package' });
    }

    await package.addReview(req.shop.shopDomain, rating, comment);

    res.json({
      success: true,
      message: 'Review added successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// Get featured packages
router.get('/featured/list', async (req, res) => {
  try {
    const { limit = 6 } = req.query;
    const packages = await Package.findFeatured(parseInt(limit));

    res.json({
      success: true,
      packages
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch featured packages' });
  }
});

module.exports = router;
