require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Category = require('../models/Category');
const Activity = require('../models/Activity');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB for seeding...');
};

const seedCategories = [
  { name: 'Adventure', slug: 'adventure', icon: 'mountain', description: 'Thrilling outdoor adventures' },
  { name: 'Cultural', slug: 'cultural', icon: 'museum', description: 'Immersive cultural experiences' },
  { name: 'Culinary', slug: 'culinary', icon: 'utensils', description: 'Food and cooking experiences' },
  { name: 'Nature', slug: 'nature', icon: 'leaf', description: 'Explore Sri Lanka\'s natural beauty' },
  { name: 'Community', slug: 'community', icon: 'people', description: 'Authentic community experiences' },
  { name: 'Wellness', slug: 'wellness', icon: 'spa', description: 'Wellness and relaxation' },
  { name: 'Educational', slug: 'educational', icon: 'book', description: 'Learn something new' },
  { name: 'Entertainment', slug: 'entertainment', icon: 'star', description: 'Fun entertainment activities' },
];

const seed = async () => {
  try {
    await connectDB();

    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Category.deleteMany({});
    await Activity.deleteMany({});

    // ─── Seed Admin User ──────────────────────────────────────────────────────
    console.log('👤 Creating admin user...');
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'GoCeylon',
      email: 'admin@goceylon.com',
      password: 'Admin@1234',
      role: 'admin',
      isEmailVerified: true,
    });

    // ─── Seed Provider User ───────────────────────────────────────────────────
    console.log('👤 Creating provider user...');
    const provider = await User.create({
      firstName: 'Saman',
      lastName: 'Perera',
      email: 'provider@goceylon.com',
      password: 'Provider@1234',
      role: 'provider',
      isEmailVerified: true,
    });

    // ─── Seed Tourist User ────────────────────────────────────────────────────
    console.log('👤 Creating tourist user...');
    await User.create({
      firstName: 'John',
      lastName: 'Tourist',
      email: 'tourist@goceylon.com',
      password: 'Tourist@1234',
      role: 'tourist',
      isEmailVerified: true,
    });

    // ─── Seed Categories ──────────────────────────────────────────────────────
    console.log('📁 Seeding categories...');
    const categories = await Category.insertMany(seedCategories);

    // ─── Seed Sample Activities ───────────────────────────────────────────────
    console.log('🏄 Seeding activities...');
    await Activity.create({
      provider: provider._id,
      title: 'Surfing Lessons at Arugam Bay',
      description: 'Learn to surf with experienced instructors at one of Asia\'s top surf spots. Suitable for beginners and intermediates.',
      shortDescription: 'World-class surfing lessons at Arugam Bay',
      category: categories[0]._id, // Adventure
      activityType: 'adventure',
      tags: ['surfing', 'beach', 'water sports'],
      location: {
        type: 'Point',
        coordinates: [81.8340, 6.8420], // [lng, lat] Arugam Bay
        address: 'Arugam Bay Beach',
        city: 'Arugam Bay',
        district: 'Ampara',
        province: 'Eastern',
      },
      pricing: { basePrice: 5000, currency: 'LKR' },
      duration: { value: 2, unit: 'hours' },
      maxParticipants: 8,
      availableDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      status: 'active',
      isVerified: true,
      difficultyLevel: 'moderate',
      whatIncludes: ['Equipment', 'Instructor', 'Safety briefing'],
      cancellationPolicy: 'flexible',
    });

    await Activity.create({
      provider: provider._id,
      title: 'Sigiriya Rock Fortress Guided Tour',
      description: 'Explore the ancient Sigiriya rock fortress with an expert guide. Learn about the fascinating history and enjoy breathtaking views.',
      shortDescription: 'Expert guided tour of UNESCO World Heritage Sigiriya',
      category: categories[1]._id, // Cultural
      activityType: 'cultural',
      tags: ['history', 'ancient', 'UNESCO', 'hiking'],
      location: {
        type: 'Point',
        coordinates: [80.7601, 7.9570], // [lng, lat] Sigiriya
        address: 'Sigiriya Rock Fortress',
        city: 'Sigiriya',
        district: 'Matale',
        province: 'Central',
      },
      pricing: { basePrice: 3500, currency: 'LKR' },
      duration: { value: 4, unit: 'hours' },
      maxParticipants: 15,
      availableDays: ['monday', 'wednesday', 'friday', 'saturday', 'sunday'],
      status: 'active',
      isVerified: true,
      difficultyLevel: 'moderate',
    });

    console.log('\n✅ Database seeded successfully!');
    console.log('═══════════════════════════════════════');
    console.log('Test Accounts:');
    console.log('  Admin   : admin@goceylon.com    / Admin@1234');
    console.log('  Provider: provider@goceylon.com / Provider@1234');
    console.log('  Tourist : tourist@goceylon.com  / Tourist@1234');
    console.log('═══════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
};

seed();
