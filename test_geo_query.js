const mongoose = require('mongoose');

const test = async () => {
  await mongoose.connect('mongodb://localhost:27017/civicseva_auth');
  console.log('Connected to DB');

  // Let's try querying using the native driver or Mongoose Model
  const Issue = require('./backend/models/Issue');

  console.log('--- Testing Query on location ---');
  try {
    const issues = await Issue.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [77.2090, 28.6139],
          },
          $maxDistance: 5000,
        },
      },
    });
    console.log('Query on location success, count:', issues.length);
  } catch (err) {
    console.error('Query on location failed:', err.message);
  }

  console.log('--- Testing Query on location.coordinates ---');
  try {
    const issues = await Issue.find({
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [77.2090, 28.6139],
          },
          $maxDistance: 5000,
        },
      },
    });
    console.log('Query on location.coordinates success, count:', issues.length);
  } catch (err) {
    console.error('Query on location.coordinates failed:', err.message);
  }

  process.exit(0);
};

test();
