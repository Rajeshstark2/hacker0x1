# Hacker0x1

A comprehensive cybersecurity and ethical hacking learning platform built with modern web technologies.

## Project Overview

Hacker0x1 is an educational platform designed to teach cybersecurity concepts, ethical hacking techniques, and digital forensics. The platform includes interactive courses, hands-on labs, progress tracking, and a gamified learning experience.

## Features

- **Interactive Learning**: Comprehensive courses with modules and lessons
- **Progress Tracking**: Monitor your learning journey with detailed analytics
- **Gamification**: Earn XP, cubes, and unlock achievements
- **Certificate System**: Get certified upon course completion
- **Admin Panel**: Complete management system for course creators
- **Real-time Features**: Live progress updates and notifications

## Technology Stack

This project is built with:

- **Frontend**: React 18, TypeScript, Vite
- **UI Components**: shadcn/ui, Radix UI, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Authentication**: JWT-based auth system
- **File Handling**: Multer for file uploads
- **Rich Text**: TipTap editor for content creation

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- MongoDB (for backend)

### Installation

1. **Clone the repository**
   ```sh
   git clone <repository-url>
   cd hacker0x1
   ```

2. **Install frontend dependencies**
   ```sh
   npm install
   ```

3. **Install backend dependencies**
   ```sh
   cd backend
   npm install
   ```

4. **Set up environment variables**
   Create `.env` files in both root and backend directories with necessary configuration.

5. **Start the development servers**
   ```sh
   # Start frontend (from root directory)
   npm run dev
   
   # Start backend (from backend directory)
   npm run dev
   ```

## Development

- **Frontend**: Runs on `http://localhost:8080`
- **Backend**: Runs on `http://localhost:5000`
- **API**: Available at `http://localhost:8080/api`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
├── src/                    # Frontend source code
│   ├── components/        # React components
│   ├── pages/            # Page components
│   ├── context/          # React context providers
│   ├── hooks/            # Custom React hooks
│   └── lib/              # Utility functions
├── backend/               # Backend source code
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── models/       # Database models
│   │   ├── middleware/   # Express middleware
│   │   └── utils/        # Backend utilities
│   └── package.json
└── public/               # Static assets
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is licensed under the MIT License.
