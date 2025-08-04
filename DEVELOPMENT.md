# SectionPack Development Guide

This guide will help you set up and run the SectionPack Shopify app locally for development.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **MongoDB** (local installation or MongoDB Atlas)
- **Shopify CLI** (`npm install -g @shopify/cli @shopify/theme`)
- **NGROK** (for local tunneling)
- **Git** (for version control)

## Initial Setup

### 1. Install Dependencies

```bash
# Install all dependencies (root, server, and client)
npm run install-all

# Or install individually
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Set Up Environment Variables

#### Server Environment (.env)
Copy `server/.env.example` to `server/.env` and fill in the values:

```bash
# Server Configuration
PORT=3001
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/sectionpack

# Shopify App Configuration
SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_SCOPES=read_themes,write_themes,read_products,write_products
SHOPIFY_APP_URL=https://your-ngrok-url.ngrok.io
SHOPIFY_WEBHOOK_SECRET=your_webhook_secret_here

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Session Storage
SESSION_SECRET=your_session_secret_here

# App Bridge
HOST=your-ngrok-url.ngrok.io
```

#### Client Environment (.env)
Copy `client/.env.example` to `client/.env`:

```bash
REACT_APP_SHOPIFY_API_KEY=your_shopify_api_key_here
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_HOST=your-ngrok-url.ngrok.io
```

### 3. Set Up Shopify Partner Account

1. Go to [Shopify Partners](https://partners.shopify.com/)
2. Create a new app
3. Set the app type to "Custom app"
4. Configure the following URLs:
   - **App URL**: `https://your-ngrok-url.ngrok.io`
   - **Allowed redirection URL(s)**: `https://your-ngrok-url.ngrok.io/auth/callback`

### 4. Configure Webhooks

In your Shopify Partner Dashboard, set up the following webhooks:

- **App uninstalled**: `https://your-ngrok-url.ngrok.io/api/webhooks/app/uninstalled`
- **Shop update**: `https://your-ngrok-url.ngrok.io/api/webhooks/shop/update`
- **Customer data request**: `https://your-ngrok-url.ngrok.io/api/webhooks/customers/data_request`
- **Customer redact**: `https://your-ngrok-url.ngrok.io/api/webhooks/customers/redact`
- **Shop redact**: `https://your-ngrok-url.ngrok.io/api/webhooks/shop/redact`

## Development Workflow

### 1. Start MongoDB

Make sure MongoDB is running locally:

```bash
# If using local MongoDB
mongod

# If using MongoDB Atlas, ensure your connection string is correct in .env
```

### 2. Start NGROK

In a separate terminal, start NGROK to tunnel your local server:

```bash
ngrok http 3001
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`) and update your environment variables.

### 3. Start the Development Server

```bash
# Start both server and client concurrently
npm run dev

# Or start individually
npm run server  # Starts backend on port 3001
npm run client  # Starts frontend on port 3000
```

### 4. Install the App

1. Go to your development store admin
2. Navigate to Apps
3. Click "Develop apps for your store"
4. Install your SectionPack app

## Project Structure

```
sectionpack-shopify-app/
├── server/                 # Backend API (Node.js + Express)
│   ├── controllers/        # Route controllers
│   ├── models/            # MongoDB models
│   ├── middleware/        # Custom middleware
│   ├── routes/            # API routes
│   ├── utils/             # Utility functions
│   └── index.js           # Server entry point
├── client/                # Frontend React app
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   ├── utils/         # Utility functions
│   │   └── App.tsx        # Main App component
│   └── public/            # Static assets
├── shopify.app.toml       # Shopify CLI configuration
└── package.json           # Root package.json
```

## Available Scripts

### Root Level
- `npm run dev` - Start both server and client
- `npm run install-all` - Install all dependencies
- `npm run build` - Build client for production

### Server
- `npm run start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests

### Client
- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run tests

## API Endpoints

### Authentication
- `GET /api/auth/me` - Get current user
- `GET /api/auth/callback` - OAuth callback
- `PUT /api/auth/settings` - Update user settings

### Sections
- `GET /api/sections` - List sections
- `POST /api/sections` - Create section
- `GET /api/sections/:id` - Get section
- `PUT /api/sections/:id` - Update section
- `DELETE /api/sections/:id` - Delete section
- `POST /api/sections/:id/download` - Download section

### Packages
- `GET /api/packages` - List packages
- `POST /api/packages` - Create package
- `GET /api/packages/:id` - Get package
- `PUT /api/packages/:id` - Update package
- `DELETE /api/packages/:id` - Delete package
- `POST /api/packages/:id/install` - Install package

### Themes
- `GET /api/themes` - List store themes
- `GET /api/themes/:id/assets` - Get theme assets
- `POST /api/themes/:id/install-section` - Install section to theme

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/activity` - Get activity feed
- `GET /api/dashboard/insights` - Get marketplace insights

## Debugging

### Server Logs
The server logs will show in your terminal when running `npm run server`. Look for:
- Database connection status
- API requests and responses
- Error messages

### Client Debugging
- Use React Developer Tools browser extension
- Check browser console for errors
- Use Network tab to inspect API calls

### Common Issues

1. **CORS Errors**: Make sure your NGROK URL is correctly set in environment variables
2. **Database Connection**: Ensure MongoDB is running and connection string is correct
3. **Shopify Authentication**: Verify API keys and webhook URLs are correctly configured
4. **App Bridge Issues**: Check that the host parameter is being passed correctly

## Testing

### Running Tests
```bash
# Server tests
cd server && npm test

# Client tests
cd client && npm test
```

### Manual Testing Checklist
- [ ] App installation flow
- [ ] Section creation and editing
- [ ] Package creation with multiple sections
- [ ] Theme integration and section installation
- [ ] Dashboard statistics and activity feed
- [ ] Settings management

## Deployment

For production deployment, see the main README.md file for deployment instructions.

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## Support

If you encounter issues:
1. Check this development guide
2. Review the main README.md
3. Check the GitHub issues
4. Contact the development team
