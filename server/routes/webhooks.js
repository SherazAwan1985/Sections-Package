const express = require('express');
const Shop = require('../models/Shop');
const { verifyWebhook } = require('../middleware/shopifyAuth');

const router = express.Router();

// App uninstalled webhook
router.post('/app/uninstalled', verifyWebhook, async (req, res) => {
  try {
    const { domain } = req.body;
    
    // Mark shop as inactive
    await Shop.findOneAndUpdate(
      { shopDomain: domain },
      { 
        isActive: false,
        'subscription.status': 'cancelled'
      }
    );

    console.log(`App uninstalled for shop: ${domain}`);
    res.status(200).send('OK');

  } catch (error) {
    console.error('App uninstall webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Shop update webhook
router.post('/shop/update', verifyWebhook, async (req, res) => {
  try {
    const shopData = req.body;
    
    await Shop.findOneAndUpdate(
      { shopDomain: shopData.domain },
      {
        shopName: shopData.name,
        email: shopData.email,
        lastActiveAt: new Date()
      }
    );

    res.status(200).send('OK');

  } catch (error) {
    console.error('Shop update webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// GDPR webhooks
router.post('/customers/data_request', verifyWebhook, async (req, res) => {
  try {
    const { shop_domain, customer } = req.body;
    
    // Log the data request for compliance
    console.log(`GDPR data request for customer ${customer.id} from shop ${shop_domain}`);
    
    // In a real app, you would:
    // 1. Collect all customer data from your database
    // 2. Send it to the customer or Shopify
    // 3. Log the request for audit purposes
    
    res.status(200).send('OK');

  } catch (error) {
    console.error('GDPR data request webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

router.post('/customers/redact', verifyWebhook, async (req, res) => {
  try {
    const { shop_domain, customer } = req.body;
    
    // Log the redaction request
    console.log(`GDPR redaction request for customer ${customer.id} from shop ${shop_domain}`);
    
    // In a real app, you would:
    // 1. Remove or anonymize all customer data
    // 2. Update related records
    // 3. Log the redaction for audit purposes
    
    res.status(200).send('OK');

  } catch (error) {
    console.error('GDPR redaction webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

router.post('/shop/redact', verifyWebhook, async (req, res) => {
  try {
    const { shop_domain } = req.body;
    
    // Remove shop data after 48 hours (as per Shopify requirements)
    setTimeout(async () => {
      try {
        await Shop.findOneAndDelete({ shopDomain: shop_domain });
        console.log(`Shop data redacted for: ${shop_domain}`);
      } catch (error) {
        console.error(`Failed to redact shop data for ${shop_domain}:`, error);
      }
    }, 48 * 60 * 60 * 1000); // 48 hours

    console.log(`GDPR shop redaction scheduled for: ${shop_domain}`);
    res.status(200).send('OK');

  } catch (error) {
    console.error('GDPR shop redaction webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Subscription webhooks (for future billing integration)
router.post('/app_subscriptions/update', verifyWebhook, async (req, res) => {
  try {
    const subscription = req.body.app_subscription;
    
    await Shop.findOneAndUpdate(
      { shopDomain: subscription.shop_domain },
      {
        'subscription.status': subscription.status,
        'subscription.billingCycle': subscription.billing_cycle
      }
    );

    console.log(`Subscription updated for shop: ${subscription.shop_domain}`);
    res.status(200).send('OK');

  } catch (error) {
    console.error('Subscription update webhook error:', error);
    res.status(500).send('Error processing webhook');
  }
});

module.exports = router;
