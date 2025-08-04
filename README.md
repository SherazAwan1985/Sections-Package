# SectionPack - Shopify App

A full-stack Shopify app that allows merchants to create reusable section packages and install them into themes.

## Features

- 📦 **Section Package Creation**: Create reusable theme sections with custom settings
- 🎨 **Theme Editor Integration**: Seamlessly integrate with Shopify's theme editor
- 🚀 **Merchant Installation Flow**: Easy installation process for merchants
- 📊 **Dashboard**: Comprehensive dashboard for managing section packages
- 🔄 **Package Sharing**: Share section packages across different stores

## Tech Stack

### Backend
- Node.js + Express
- MongoDB for data storage
- Shopify GraphQL & REST APIs
- JWT Authentication

### Frontend
- React + TypeScript
- Shopify Polaris UI components
- App Bridge for Shopify integration
- Styled Components

### Development Tools
- Shopify CLI
- NGROK for local testing
- Windsurf IDE
- ESLint + Prettier

## Project Structure

```
sectionpack-shopify-app/
├── server/                 # Backend API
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
│   │   ├── hooks/         # Custom hooks
│   │   ├── utils/         # Utility functions
│   │   └── App.tsx        # Main App component
│   └── public/            # Static assets
└── package.json           # Root package.json
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB
- Shopify Partner Account
- Shopify CLI

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install-all
   ```

3. Set up environment variables:
   ```bash
   # Copy example env files
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Shopify App Setup

1. Create a new app in your Shopify Partner Dashboard
2. Configure the app URL and redirect URLs
3. Set up webhooks and API permissions
4. Update environment variables with your app credentials

## Development

- `npm run dev` - Start both server and client in development mode
- `npm run server` - Start only the backend server
- `npm run client` - Start only the frontend client
- `npm run build` - Build the client for production

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details
