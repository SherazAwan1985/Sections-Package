const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const Shop = require('../models/Shop');
const { generateShopToken, verifyShopifyRequest } = require('../middleware/shopifyAuth');

const router = express.Router();

// OAuth callback route
router.get('/callback', async (req, res) => {
  try {
    const { code, shop, state } = req.query;

    if (!code || !shop) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    // Exchange code for access token
    const tokenResponse = await axios.post(`https://${shop}/admin/oauth/access_token`, {
      client_id: process.env.SHOPIFY_API_KEY,
      client_secret: process.env.SHOPIFY_API_SECRET,
      code
    });

    const { access_token } = tokenResponse.data;

    // Get shop information
    const shopResponse = await axios.get(`https://${shop}/admin/api/2023-10/shop.json`, {
      headers: {
        'X-Shopify-Access-Token': access_token
      }
    });

    const shopData = shopResponse.data.shop;

    // Save or update shop in database
    let shopRecord = await Shop.findOne({ shopDomain: shop });
    
    if (shopRecord) {
      shopRecord.accessToken = access_token;
      shopRecord.shopName = shopData.name;
      shopRecord.email = shopData.email;
      shopRecord.isActive = true;
      shopRecord.lastActiveAt = new Date();
    } else {
      shopRecord = new Shop({
        shopDomain: shop,
        accessToken: access_token,
        shopName: shopData.name,
        email: shopData.email,
        installedAt: new Date()
      });
    }

    await shopRecord.save();

    // Generate JWT token
    const token = generateShopToken(shopRecord._id);

    // Set cookie and redirect to app
    res.cookie('shopToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Redirect to app with embedded parameter
    const redirectUrl = `https://${shop}/admin/apps/${process.env.SHOPIFY_API_KEY}`;
    res.redirect(redirectUrl);

  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Get current shop info
router.get('/me', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies.shopToken;
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const shop = await Shop.findById(decoded.shopId).select('-accessToken');

    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    res.json({
      success: true,
      shop: {
        id: shop._id,
        shopDomain: shop.shopDomain,
        shopName: shop.shopName,
        email: shop.email,
        plan: shop.plan,
        subscription: shop.subscription,
        settings: shop.settings,
        installedAt: shop.installedAt,
        lastActiveAt: shop.lastActiveAt
      }
    });

  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Update shop settings
router.put('/settings', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies.shopToken;
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const shop = await Shop.findById(decoded.shopId);

    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const { autoUpdate, notifications, theme } = req.body;

    if (autoUpdate !== undefined) shop.settings.autoUpdate = autoUpdate;
    if (notifications !== undefined) shop.settings.notifications = notifications;
    if (theme !== undefined) shop.settings.theme = theme;

    await shop.save();

    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings: shop.settings
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  res.clearCookie('shopToken');
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

// Verify installation
router.get('/verify', verifyShopifyRequest, async (req, res) => {
  try {
    const { shop } = req.query;
    const shopRecord = await Shop.findOne({ shopDomain: shop });

    if (!shopRecord || !shopRecord.isActive) {
      return res.json({
        success: false,
        installed: false,
        message: 'App not installed'
      });
    }

    res.json({
      success: true,
      installed: true,
      shop: {
        shopDomain: shopRecord.shopDomain,
        shopName: shopRecord.shopName,
        installedAt: shopRecord.installedAt
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Verification failed' });
  }
});

module.exports = router;
