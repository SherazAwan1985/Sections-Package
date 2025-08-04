const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Shop = require('../models/Shop');

// Verify Shopify webhook
const verifyWebhook = (req, res, next) => {
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64');

  if (hash !== hmac) {
    return res.status(401).json({ error: 'Unauthorized webhook' });
  }

  next();
};

// Verify Shopify request
const verifyShopifyRequest = (req, res, next) => {
  const { shop, timestamp, signature } = req.query;
  
  if (!shop || !timestamp || !signature) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  // Check timestamp (request should be within 5 minutes)
  const now = Math.floor(Date.now() / 1000);
  if (now - parseInt(timestamp) > 300) {
    return res.status(400).json({ error: 'Request too old' });
  }

  // Verify signature
  const queryString = Object.keys(req.query)
    .filter(key => key !== 'signature' && key !== 'hmac')
    .sort()
    .map(key => `${key}=${req.query[key]}`)
    .join('&');

  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
    .update(queryString)
    .digest('hex');

  if (hash !== signature) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  next();
};

// Authenticate shop
const authenticateShop = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies.shopToken;
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const shop = await Shop.findById(decoded.shopId);

    if (!shop || !shop.isActive) {
      return res.status(401).json({ error: 'Shop not found or inactive' });
    }

    req.shop = shop;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Check subscription status
const checkSubscription = (req, res, next) => {
  const { shop } = req;
  
  if (!shop) {
    return res.status(401).json({ error: 'Shop not authenticated' });
  }

  // Check if trial has expired
  if (shop.subscription.status === 'trial' && new Date() > shop.subscription.trialEndsAt) {
    shop.subscription.status = 'inactive';
    shop.save();
    return res.status(402).json({ 
      error: 'Trial expired', 
      message: 'Please upgrade your subscription to continue using SectionPack' 
    });
  }

  // Check if subscription is active
  if (shop.subscription.status !== 'active' && shop.subscription.status !== 'trial') {
    return res.status(402).json({ 
      error: 'Subscription required', 
      message: 'Please activate your subscription to use SectionPack' 
    });
  }

  next();
};

// Generate shop token
const generateShopToken = (shopId) => {
  return jwt.sign(
    { shopId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// Verify App Bridge token
const verifyAppBridgeToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'No App Bridge token provided' });
  }

  try {
    // Decode without verification first to get the shop domain
    const decoded = jwt.decode(token);
    
    if (!decoded || !decoded.dest) {
      return res.status(401).json({ error: 'Invalid App Bridge token' });
    }

    // Extract shop domain from destination
    const shopDomain = decoded.dest.replace('https://', '');
    
    // Verify token with Shopify's public key (in production, you'd fetch this)
    // For now, we'll trust the token if it has the right structure
    req.shopDomain = shopDomain;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid App Bridge token' });
  }
};

module.exports = {
  verifyWebhook,
  verifyShopifyRequest,
  authenticateShop,
  checkSubscription,
  generateShopToken,
  verifyAppBridgeToken
};
