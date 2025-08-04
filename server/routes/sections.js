const express = require('express');
const { body, validationResult } = require('express-validator');
const Section = require('../models/Section');
const { authenticateShop, checkSubscription } = require('../middleware/shopifyAuth');

const router = express.Router();

// Get all sections (public + user's private)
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

    const sections = await Section.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-liquid -css -javascript'); // Exclude code for list view

    const total = await Section.countDocuments(query);

    res.json({
      success: true,
      sections,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch sections' });
  }
});

// Get single section with full details
router.get('/:id', authenticateShop, async (req, res) => {
  try {
    const section = await Section.findById(req.params.id);

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Check if user can access this section
    if (!section.isPublic && section.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Increment views if not the author
    if (section.author.shopDomain !== req.shop.shopDomain) {
      await section.incrementViews();
    }

    res.json({
      success: true,
      section
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch section' });
  }
});

// Create new section
router.post('/', 
  authenticateShop, 
  checkSubscription,
  [
    body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Name is required and must be less than 100 characters'),
    body('description').trim().isLength({ min: 10, max: 500 }).withMessage('Description must be between 10-500 characters'),
    body('category').isIn(['hero', 'product', 'collection', 'testimonial', 'feature', 'footer', 'header', 'custom']).withMessage('Invalid category'),
    body('liquid').trim().isLength({ min: 1 }).withMessage('Liquid code is required'),
    body('schema').isObject().withMessage('Schema must be a valid object')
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
        liquid,
        schema,
        css,
        javascript,
        preview,
        settings,
        compatibility,
        isPublic
      } = req.body;

      const section = new Section({
        name,
        description,
        category,
        tags: tags || [],
        author: {
          shopDomain: req.shop.shopDomain,
          shopName: req.shop.shopName
        },
        liquid,
        schema,
        css: css || '',
        javascript: javascript || '',
        preview: preview || {},
        settings: settings || {},
        compatibility: compatibility || {},
        isPublic: isPublic || false
      });

      await section.save();

      res.status(201).json({
        success: true,
        message: 'Section created successfully',
        section
      });

    } catch (error) {
      res.status(500).json({ error: 'Failed to create section' });
    }
  }
);

// Update section
router.put('/:id',
  authenticateShop,
  checkSubscription,
  async (req, res) => {
    try {
      const section = await Section.findById(req.params.id);

      if (!section) {
        return res.status(404).json({ error: 'Section not found' });
      }

      // Check if user owns this section
      if (section.author.shopDomain !== req.shop.shopDomain) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const updates = req.body;
      delete updates.author; // Prevent author modification
      delete updates.stats; // Prevent stats manipulation

      Object.assign(section, updates);
      await section.save();

      res.json({
        success: true,
        message: 'Section updated successfully',
        section
      });

    } catch (error) {
      res.status(500).json({ error: 'Failed to update section' });
    }
  }
);

// Delete section
router.delete('/:id', authenticateShop, async (req, res) => {
  try {
    const section = await Section.findById(req.params.id);

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    // Check if user owns this section
    if (section.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await Section.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Section deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to delete section' });
  }
});

// Download section
router.post('/:id/download', authenticateShop, checkSubscription, async (req, res) => {
  try {
    const section = await Section.findById(req.params.id);

    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (!section.isPublic && section.author.shopDomain !== req.shop.shopDomain) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Increment downloads if not the author
    if (section.author.shopDomain !== req.shop.shopDomain) {
      await section.incrementDownloads();
    }

    res.json({
      success: true,
      section: {
        name: section.name,
        liquid: section.liquid,
        schema: section.schema,
        css: section.css,
        javascript: section.javascript
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to download section' });
  }
});

// Get popular sections
router.get('/featured/popular', async (req, res) => {
  try {
    const { limit = 6 } = req.query;
    const sections = await Section.findPopular(parseInt(limit));

    res.json({
      success: true,
      sections
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch popular sections' });
  }
});

module.exports = router;
