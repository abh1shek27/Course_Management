const mongoose = require('mongoose');
const Course = require('../models/Course');
const User = require('../models/User');
const Certificate = require('../models/Certificate');
require('dotenv').config();

const cleanupDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/course-certificate-system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Delete all data from collections
    const courseResult = await Course.deleteMany({});
    console.log(`Deleted ${courseResult.deletedCount} courses`);

    const userResult = await User.deleteMany({});
    console.log(`Deleted ${userResult.deletedCount} users`);

    const certificateResult = await Certificate.deleteMany({});
    console.log(`Deleted ${certificateResult.deletedCount} certificates`);

    console.log('\n✅ Database cleanup completed successfully!');
    console.log('All seeded data has been removed.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning up database:', error);
    process.exit(1);
  }
};

// Run the cleanup function
cleanupDatabase();
