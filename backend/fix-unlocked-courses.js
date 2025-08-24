const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');
const UserProgress = require('./src/models/UserProgress');

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/test')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Find user with completed courses but missing unlocked courses
    const usersWithProgress = await UserProgress.aggregate([
      { $group: { _id: '$userId', courses: { $addToSet: '$courseId' } } }
    ]);
    
    console.log(`Found ${usersWithProgress.length} users with progress`);
    
    for (let userProgress of usersWithProgress) {
      const user = await User.findById(userProgress._id);
      if (user) {
        const currentUnlocked = user.unlockedCourses || [];
        const missingCourses = userProgress.courses.filter(courseId => 
          !currentUnlocked.map(c => c.toString()).includes(courseId.toString())
        );
        
        if (missingCourses.length > 0) {
          console.log(`User: ${user.name} - Missing courses in unlocked: ${missingCourses.length}`);
          
          // Fix the missing courses
          await User.findByIdAndUpdate(user._id, {
            $addToSet: { unlockedCourses: { $each: missingCourses } }
          });
          console.log(`Fixed unlocked courses for: ${user.name}`);
        } else {
          console.log(`User: ${user.name} - All courses already unlocked`);
        }
      }
    }
    
    console.log('Migration complete');
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err);
    mongoose.disconnect();
  });
