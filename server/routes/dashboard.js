const express = require('express');
const Section = require('../models/Section');
const Package = require('../models/Package');
const { authenticateShop } = require('../middleware/shopifyAuth');

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticateShop, async (req, res) => {
  try {
    const shopDomain = req.shop.shopDomain;

    // Get user's sections and packages
    const [sections, packages] = await Promise.all([
      Section.find({ 'author.shopDomain': shopDomain }),
      Package.find({ 'author.shopDomain': shopDomain })
    ]);

    // Calculate totals
    const totalSections = sections.length;
    const totalPackages = packages.length;
    
    const totalDownloads = sections.reduce((sum, section) => sum + section.stats.downloads, 0) +
                          packages.reduce((sum, pkg) => sum + pkg.stats.downloads, 0);
    
    const totalViews = sections.reduce((sum, section) => sum + section.stats.views, 0) +
                      packages.reduce((sum, pkg) => sum + pkg.stats.views, 0);

    // Get recent activity
    const recentSections = sections
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const recentPackages = packages
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    res.json({
      success: true,
      stats: {
        totalSections,
        totalPackages,
        totalDownloads,
        totalViews,
        publicSections: sections.filter(s => s.isPublic).length,
        publicPackages: packages.filter(p => p.isPublic).length,
      },
      recent: {
        sections: recentSections,
        packages: recentPackages,
      }
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// Get activity feed
router.get('/activity', authenticateShop, async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    // This would typically come from an activity log table
    // For now, we'll return recent sections and packages
    const [sections, packages] = await Promise.all([
      Section.find({ 'author.shopDomain': req.shop.shopDomain })
        .sort({ createdAt: -1 })
        .limit(parseInt(limit) / 2)
        .skip(skip),
      Package.find({ 'author.shopDomain': req.shop.shopDomain })
        .sort({ createdAt: -1 })
        .limit(parseInt(limit) / 2)
        .skip(skip)
    ]);

    // Combine and sort by date
    const activities = [
      ...sections.map(section => ({
        id: section._id,
        type: 'section',
        action: 'created',
        title: section.name,
        description: `Created section "${section.name}"`,
        createdAt: section.createdAt,
        data: {
          category: section.category,
          isPublic: section.isPublic,
          downloads: section.stats.downloads,
        }
      })),
      ...packages.map(pkg => ({
        id: pkg._id,
        type: 'package',
        action: 'created',
        title: pkg.name,
        description: `Created package "${pkg.name}"`,
        createdAt: pkg.createdAt,
        data: {
          category: pkg.category,
          isPublic: pkg.isPublic,
          sections: pkg.sections.length,
        }
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      activities: activities.slice(0, parseInt(limit))
    });

  } catch (error) {
    console.error('Activity feed error:', error);
    res.status(500).json({ error: 'Failed to fetch activity feed' });
  }
});

// Get marketplace insights
router.get('/insights', authenticateShop, async (req, res) => {
  try {
    // Get trending sections and packages
    const [trendingSections, trendingPackages, topCategories] = await Promise.all([
      Section.find({ isPublic: true, isActive: true })
        .sort({ 'stats.downloads': -1, 'stats.views': -1 })
        .limit(5)
        .select('name category stats author'),
      
      Package.find({ isPublic: true, isActive: true })
        .sort({ 'stats.installs': -1, 'stats.downloads': -1 })
        .limit(5)
        .select('name category stats author'),

      Section.aggregate([
        { $match: { isPublic: true, isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 }, downloads: { $sum: '$stats.downloads' } } },
        { $sort: { downloads: -1 } },
        { $limit: 5 }
      ])
    ]);

    res.json({
      success: true,
      insights: {
        trending: {
          sections: trendingSections,
          packages: trendingPackages,
        },
        categories: topCategories,
        marketplaceStats: {
          totalPublicSections: await Section.countDocuments({ isPublic: true, isActive: true }),
          totalPublicPackages: await Package.countDocuments({ isPublic: true, isActive: true }),
        }
      }
    });

  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

module.exports = router;
