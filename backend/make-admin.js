const mongoose = require('mongoose');
const User = require('./src/models/User');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zero-trace-academy', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

async function makeAdmin() {
    try {
        // Get the user ID from command line arguments
        const userId = process.argv[2];
        
        if (!userId) {
            console.error('Please provide a user ID as an argument');
            console.log('Usage: node make-admin.js <user_id>');
            process.exit(1);
        }

        // Update the user to admin role
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { role: 'admin' },
            { new: true }
        );

        if (!updatedUser) {
            console.error('User not found with ID:', userId);
            process.exit(1);
        }

        console.log('User updated successfully!');
        console.log('User:', updatedUser.username);
        console.log('Email:', updatedUser.email);
        console.log('Role:', updatedUser.role);

        process.exit(0);
    } catch (error) {
        console.error('Error updating user:', error);
        process.exit(1);
    }
}

makeAdmin(); 