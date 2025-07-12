const mongoose = require('mongoose');
const PremiumPackage = require('./src/models/PremiumPackage');

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/hacker0x1', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const initialPackages = [
  {
    id: 'starter',
    name: 'Starter Pack',
    cubes: 50,
    price: 99,
    popular: false,
    description: 'Perfect for trying out a few labs or games.',
    isActive: true,
    sortOrder: 1
  },
  {
    id: 'hacker',
    name: 'Hacker Pack',
    price: 199,
    cubes: 120,
    originalPrice: 238,
    popular: true,
    description: 'Best value for unlocking multiple courses and labs.',
    isActive: true,
    sortOrder: 2
  },
  {
    id: 'elite',
    name: 'Elite Pack',
    price: 499,
    cubes: 300,
    originalPrice: 594,
    popular: false,
    description: 'For the dedicated learner aiming to master multiple domains.',
    isActive: true,
    sortOrder: 3
  }
];

async function seedPremiumPackages() {
  try {
    console.log('Starting to seed premium packages...');
    
    // Clear existing packages
    await PremiumPackage.deleteMany({});
    console.log('Cleared existing premium packages');
    
    // Insert new packages
    const createdPackages = await PremiumPackage.insertMany(initialPackages);
    console.log(`Successfully created ${createdPackages.length} premium packages:`);
    
    createdPackages.forEach(pkg => {
      console.log(`- ${pkg.name}: ${pkg.cubes} cubes for ₹${pkg.price}`);
    });
    
    console.log('Premium packages seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding premium packages:', error);
  } finally {
    mongoose.connection.close();
  }
}

seedPremiumPackages(); 