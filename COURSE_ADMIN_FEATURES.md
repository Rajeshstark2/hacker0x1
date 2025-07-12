# Course Admin Features Documentation

## Overview
This document describes the enhanced course management features implemented in the hacker0x1 Academy admin panel.

## New Features

### 1. Enhanced Course Creation Form
The admin panel now includes a comprehensive course creation form with the following fields:

#### Basic Information
- **Course Title** (required) - The name of the course
- **Instructor** (required) - The course instructor's name
- **Description** (required) - Detailed course description (textarea)
- **Duration** (required) - Course duration (e.g., "4 hours")
- **XP Points** (required) - Experience points awarded for completion
- **Course Type** (required) - Dropdown with options:
  - Beginner
  - Intermediate
  - Advanced
  - Mission-based
- **Level** (required) - Course difficulty level
- **Price** (required) - Free or Premium
- **Tags** (optional) - Comma-separated tags for categorization

#### Media
- **Thumbnail URL** (optional) - Course thumbnail image
- **Cover Image URL** (optional) - Course cover image

#### Certificate Settings
- **Enable Certificate** (checkbox) - Whether to offer a certificate
- **Minimum Score to Pass** (required if certificate enabled) - Percentage required to pass (0-100)

#### Course Flags
- **Mark as New Course** (checkbox) - Display "New" badge
- **Mark as Trending** (checkbox) - Display "Trending" badge

### 2. Backend API Endpoints

#### Admin Routes (`/api/admin/`)
- `POST /create-course` - Create a new course with validation
- `PUT /update-course/:id` - Update an existing course
- `DELETE /delete-course/:id` - Delete a course
- `GET /courses` - Get all courses for admin view
- `GET /course-stats` - Get course statistics for dashboard

#### Validation Features
- Required field validation
- XP must be positive
- Price must be "Free" or "Premium"
- Course type validation
- Certificate score validation (0-100%)
- Duplicate course title prevention

### 3. Enhanced Course Display

#### Admin Panel Table
- Shows certificate status with minimum score
- Displays course type and level
- Enhanced filtering and sorting

#### Frontend Course Cards
- Certificate badge for eligible courses
- Course type indicators
- Enhanced search (includes instructor names)
- Better error handling and loading states

### 4. Database Schema Updates

The Course model has been enhanced with:
```javascript
{
  title: String,
  instructor: String,
  description: String,
  duration: String,
  xp: Number,
  price: String, // "Free" or "Premium"
  level: String,
  type: String, // "beginner", "intermediate", "advanced", "mission-based"
  tags: [String],
  thumbnail: String,
  imageUrl: String,
  isNew: Boolean,
  isTrending: Boolean,
  certificate: {
    enabled: Boolean,
    minScore: Number
  },
  createdAt: Date
}
```

## Usage Instructions

### Creating a New Course
1. Navigate to Admin Panel > Courses
2. Click "Add New Course"
3. Fill in all required fields (marked with *)
4. Configure certificate settings if needed
5. Set course flags (New/Trending)
6. Click "Create Course"

### Editing a Course
1. Click "Edit" on any course in the admin table
2. Modify the desired fields
3. Click "Update Course"

### Certificate Configuration
- Check "Enable Certificate" to offer certificates
- Set minimum score (0-100%) when certificate is enabled
- Certificate info will be displayed on course cards

## API Integration

The frontend now fetches course data from the backend API instead of using hardcoded data:
- `GET /api/courses` - Public course listing
- `GET /api/admin/courses` - Admin course management
- All CRUD operations go through admin endpoints

## Sample Data

The system includes sample courses with the new fields:
- SQL Injection Mastery (Mission-based, Certificate enabled)
- Web Application Security (Advanced, Certificate enabled)
- Network Security Fundamentals (Beginner, No certificate)
- Advanced XSS Exploitation (Advanced, Certificate enabled)
- Phishing Attack Simulation (Beginner, No certificate)

## Future Enhancements

- File upload for course images
- Rich text editor for descriptions
- Bulk course operations
- Course templates
- Advanced analytics and reporting 