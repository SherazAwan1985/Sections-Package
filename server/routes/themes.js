const express = require('express');
const axios = require('axios');
const { authenticateShop, checkSubscription } = require('../middleware/shopifyAuth');

const router = express.Router();

// Get shop themes
router.get('/', authenticateShop, async (req, res) => {
  try {
    const response = await axios.get(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes.json`,
      {
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    const themes = response.data.themes.map(theme => ({
      id: theme.id,
      name: theme.name,
      role: theme.role,
      theme_store_id: theme.theme_store_id,
      previewable: theme.previewable,
      processing: theme.processing,
      created_at: theme.created_at,
      updated_at: theme.updated_at
    }));

    res.json({
      success: true,
      themes
    });

  } catch (error) {
    console.error('Theme fetch error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch themes' });
  }
});

// Get theme assets
router.get('/:themeId/assets', authenticateShop, async (req, res) => {
  try {
    const { themeId } = req.params;
    const response = await axios.get(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    // Filter for section files
    const sections = response.data.assets
      .filter(asset => asset.key.startsWith('sections/') && asset.key.endsWith('.liquid'))
      .map(asset => ({
        key: asset.key,
        size: asset.size,
        content_type: asset.content_type,
        created_at: asset.created_at,
        updated_at: asset.updated_at
      }));

    res.json({
      success: true,
      sections
    });

  } catch (error) {
    console.error('Theme assets fetch error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch theme assets' });
  }
});

// Get specific asset content
router.get('/:themeId/assets/:assetKey', authenticateShop, async (req, res) => {
  try {
    const { themeId, assetKey } = req.params;
    const response = await axios.get(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        params: { 'asset[key]': assetKey },
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    res.json({
      success: true,
      asset: response.data.asset
    });

  } catch (error) {
    console.error('Asset fetch error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch asset' });
  }
});

// Install section to theme
router.post('/:themeId/install-section', authenticateShop, checkSubscription, async (req, res) => {
  try {
    const { themeId } = req.params;
    const { sectionName, liquidCode, backup = true } = req.body;

    if (!sectionName || !liquidCode) {
      return res.status(400).json({ error: 'Section name and liquid code are required' });
    }

    const assetKey = `sections/${sectionName}.liquid`;

    // Check if section already exists
    try {
      await axios.get(
        `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
        {
          params: { 'asset[key]': assetKey },
          headers: {
            'X-Shopify-Access-Token': req.shop.accessToken
          }
        }
      );

      // Section exists, ask for confirmation to overwrite
      if (!req.body.overwrite) {
        return res.status(409).json({
          error: 'Section already exists',
          message: 'A section with this name already exists. Set overwrite=true to replace it.',
          existing: true
        });
      }
    } catch (error) {
      // Section doesn't exist, proceed with installation
    }

    // Create backup if requested
    if (backup) {
      try {
        const backupKey = `sections/${sectionName}_backup_${Date.now()}.liquid`;
        const existingAsset = await axios.get(
          `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
          {
            params: { 'asset[key]': assetKey },
            headers: {
              'X-Shopify-Access-Token': req.shop.accessToken
            }
          }
        );

        // Create backup
        await axios.put(
          `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
          {
            asset: {
              key: backupKey,
              value: existingAsset.data.asset.value
            }
          },
          {
            headers: {
              'X-Shopify-Access-Token': req.shop.accessToken,
              'Content-Type': 'application/json'
            }
          }
        );
      } catch (backupError) {
        // Backup failed, but continue with installation
        console.warn('Backup creation failed:', backupError.message);
      }
    }

    // Install the section
    const response = await axios.put(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        asset: {
          key: assetKey,
          value: liquidCode
        }
      },
      {
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    res.json({
      success: true,
      message: 'Section installed successfully',
      asset: response.data.asset
    });

  } catch (error) {
    console.error('Section installation error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to install section' });
  }
});

// Remove section from theme
router.delete('/:themeId/sections/:sectionName', authenticateShop, async (req, res) => {
  try {
    const { themeId, sectionName } = req.params;
    const assetKey = `sections/${sectionName}.liquid`;

    await axios.delete(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        params: { 'asset[key]': assetKey },
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    res.json({
      success: true,
      message: 'Section removed successfully'
    });

  } catch (error) {
    console.error('Section removal error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to remove section' });
  }
});

// Get theme settings
router.get('/:themeId/settings', authenticateShop, async (req, res) => {
  try {
    const { themeId } = req.params;
    
    // Get settings_schema.json
    const schemaResponse = await axios.get(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        params: { 'asset[key]': 'config/settings_schema.json' },
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    // Get settings_data.json
    const dataResponse = await axios.get(
      `https://${req.shop.shopDomain}/admin/api/2023-10/themes/${themeId}/assets.json`,
      {
        params: { 'asset[key]': 'config/settings_data.json' },
        headers: {
          'X-Shopify-Access-Token': req.shop.accessToken
        }
      }
    );

    res.json({
      success: true,
      schema: JSON.parse(schemaResponse.data.asset.value),
      data: JSON.parse(dataResponse.data.asset.value)
    });

  } catch (error) {
    console.error('Theme settings fetch error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch theme settings' });
  }
});

module.exports = router;
