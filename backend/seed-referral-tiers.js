const mongoose = require('mongoose');
const ReferralTier = require('./src/models/ReferralTier');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/hacker0x1', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const referralTiers = [
  {
    name: 'Bronze',
    minReferrals: 0,
    maxReferrals: 4,
    reward: 50,
    description: 'Start your referral journey'
  },
  {
    name: 'Silver',
    minReferrals: 5,
    maxReferrals: 9,
    reward: 100,
    description: 'Growing your network'
  },
  {
    name: 'Gold',
    minReferrals: 10,
    maxReferrals: 19,
    reward: 200,
    description: 'Referral expert'
  },
  {
    name: 'Platinum',
    minReferrals: 20,
    maxReferrals: 49,
    reward: 500,
    description: 'Referral master'
  },
  {
    name: 'Diamond',
    minReferrals: 50,
    maxReferrals: 999,
    reward: 1000,
    description: 'Referral legend'
  }
];

async function seedReferralTiers() {
  try {
    // Clear existing tiers
    await ReferralTier.deleteMany({});
    
    // Insert new tiers
    await ReferralTier.insertMany(referralTiers);
    
    console.log('Referral tiers seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding referral tiers:', error);
    process.exit(1);
  }
}

seedReferralTiers(); 