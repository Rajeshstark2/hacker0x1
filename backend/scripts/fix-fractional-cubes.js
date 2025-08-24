const mongoose = require('mongoose');
const User = require('../src/models/User');
require('dotenv').config();

async function fixFractionalCubes() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hacker0x1');
    console.log('Connected to MongoDB');

    // Find all users with fractional cubes
    const usersWithFractionalCubes = await User.find({
      cubes: { $not: { $type: "int" } }
    });

    console.log(`Found ${usersWithFractionalCubes.length} users with fractional cubes`);

    if (usersWithFractionalCubes.length === 0) {
      console.log('No users with fractional cubes found. All good!');
      process.exit(0);
    }

    // Display users with fractional cubes
    console.log('\nUsers with fractional cubes:');
    usersWithFractionalCubes.forEach(user => {
      console.log(`- ${user.username || user.email}: ${user.cubes} cubes`);
    });

    // Ask for confirmation
    console.log('\nThis will round all fractional cube balances to the nearest whole number.');
    console.log('Fractional amounts will be rounded UP to benefit users.');
    
    // For automation, we'll proceed directly. In production, you might want user confirmation.
    console.log('\nProceeding with cube balance fixes...\n');

    let fixedCount = 0;
    
    for (const user of usersWithFractionalCubes) {
      const originalCubes = user.cubes;
      const roundedCubes = Math.ceil(user.cubes); // Round UP to benefit users
      
      await User.findByIdAndUpdate(user._id, { cubes: roundedCubes });
      
      console.log(`Fixed ${user.username || user.email}: ${originalCubes} → ${roundedCubes} cubes`);
      fixedCount++;
    }

    console.log(`\n✅ Successfully fixed ${fixedCount} user accounts`);
    console.log('All cube balances are now whole numbers');

    // Verify the fix
    const remainingFractional = await User.find({
      cubes: { $not: { $type: "int" } }
    });

    if (remainingFractional.length === 0) {
      console.log('✅ Verification passed: No fractional cubes remaining');
    } else {
      console.log(`⚠️  Warning: ${remainingFractional.length} users still have fractional cubes`);
    }

  } catch (error) {
    console.error('Error fixing fractional cubes:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
}

// Alternative approach: Update all fractional cubes in one operation
async function fixFractionalCubesBulk() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hacker0x1');
    console.log('Connected to MongoDB');

    // Get all users with fractional cubes
    const users = await User.find({});
    
    let fixedCount = 0;
    const bulkOps = [];

    for (const user of users) {
      if (user.cubes % 1 !== 0) { // Has fractional part
        const roundedCubes = Math.ceil(user.cubes);
        bulkOps.push({
          updateOne: {
            filter: { _id: user._id },
            update: { cubes: roundedCubes }
          }
        });
        console.log(`Will fix ${user.username || user.email}: ${user.cubes} → ${roundedCubes} cubes`);
        fixedCount++;
      }
    }

    if (bulkOps.length > 0) {
      console.log(`\nExecuting bulk update for ${bulkOps.length} users...`);
      await User.bulkWrite(bulkOps);
      console.log(`✅ Successfully fixed ${fixedCount} user accounts`);
    } else {
      console.log('No users with fractional cubes found. All good!');
    }

  } catch (error) {
    console.error('Error in bulk fix:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the script
console.log('🔧 Fixing fractional cube balances...\n');

// Use the bulk method for better performance
fixFractionalCubesBulk();
