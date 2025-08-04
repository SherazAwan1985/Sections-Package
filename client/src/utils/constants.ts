// Section categories
export const SECTION_CATEGORIES = [
  { label: 'Hero', value: 'hero' },
  { label: 'Product', value: 'product' },
  { label: 'Collection', value: 'collection' },
  { label: 'Testimonial', value: 'testimonial' },
  { label: 'Feature', value: 'feature' },
  { label: 'Footer', value: 'footer' },
  { label: 'Header', value: 'header' },
  { label: 'Custom', value: 'custom' },
] as const;

// Package categories
export const PACKAGE_CATEGORIES = [
  { label: 'Complete Theme', value: 'complete-theme' },
  { label: 'Landing Page', value: 'landing-page' },
  { label: 'Product Showcase', value: 'product-showcase' },
  { label: 'Blog Template', value: 'blog-template' },
  { label: 'Custom', value: 'custom' },
] as const;

// Sort options
export const SORT_OPTIONS = [
  { label: 'Most Recent', value: 'recent' },
  { label: 'Most Popular', value: 'popular' },
  { label: 'Highest Rated', value: 'rating' },
] as const;

// Theme options
export const THEME_OPTIONS = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'Auto', value: 'auto' },
] as const;

// Subscription statuses
export const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  TRIAL: 'trial',
  INACTIVE: 'inactive',
  CANCELLED: 'cancelled',
} as const;

// Pricing types
export const PRICING_TYPES = [
  { label: 'Free', value: 'free' },
  { label: 'Paid', value: 'paid' },
] as const;

// Default Liquid template for new sections
export const DEFAULT_LIQUID_TEMPLATE = `{% comment %}
  Section: {{ section.settings.title }}
  Description: Add your section description here
{% endcomment %}

<div class="section-wrapper">
  {% if section.settings.title != blank %}
    <h2 class="section-title">{{ section.settings.title }}</h2>
  {% endif %}
  
  {% if section.settings.content != blank %}
    <div class="section-content">
      {{ section.settings.content }}
    </div>
  {% endif %}
</div>

{% schema %}
{
  "name": "Custom Section",
  "settings": [
    {
      "type": "text",
      "id": "title",
      "label": "Section Title",
      "default": "Custom Section"
    },
    {
      "type": "richtext",
      "id": "content",
      "label": "Content",
      "default": "<p>Add your content here</p>"
    }
  ],
  "presets": [
    {
      "name": "Custom Section"
    }
  ]
}
{% endschema %}`;

// Default CSS for new sections
export const DEFAULT_CSS_TEMPLATE = `.section-wrapper {
  padding: 40px 0;
}

.section-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 1rem;
  text-align: center;
}

.section-content {
  max-width: 800px;
  margin: 0 auto;
  text-align: center;
}`;

// Validation rules
export const VALIDATION_RULES = {
  SECTION_NAME: {
    required: 'Section name is required',
    minLength: { value: 1, message: 'Name must be at least 1 character' },
    maxLength: { value: 100, message: 'Name must be less than 100 characters' },
  },
  SECTION_DESCRIPTION: {
    required: 'Description is required',
    minLength: { value: 10, message: 'Description must be at least 10 characters' },
    maxLength: { value: 500, message: 'Description must be less than 500 characters' },
  },
  PACKAGE_NAME: {
    required: 'Package name is required',
    minLength: { value: 1, message: 'Name must be at least 1 character' },
    maxLength: { value: 100, message: 'Name must be less than 100 characters' },
  },
  PACKAGE_DESCRIPTION: {
    required: 'Description is required',
    minLength: { value: 10, message: 'Description must be at least 10 characters' },
    maxLength: { value: 500, message: 'Description must be less than 500 characters' },
  },
  LIQUID_CODE: {
    required: 'Liquid template is required',
  },
} as const;

// File size limits
export const FILE_SIZE_LIMITS = {
  LIQUID: 50000, // 50KB
  CSS: 25000, // 25KB
  JAVASCRIPT: 25000, // 25KB
} as const;

// API endpoints
export const API_ENDPOINTS = {
  AUTH: '/auth',
  SECTIONS: '/sections',
  PACKAGES: '/packages',
  THEMES: '/themes',
  DASHBOARD: '/dashboard',
  WEBHOOKS: '/webhooks',
} as const;
