const mongoose = require('mongoose');

module.exports = async function connectMongo() {
  const url = process.env.MONGO_URL;
  if (!url) throw new Error('MONGO_URL не задан');
  mongoose.set('strictQuery', true);
  await mongoose.connect(url, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB подключена');
};