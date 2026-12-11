const dotenv = require('dotenv');
const connectDB = require('./config/db');
const app = require('./app');

dotenv.config();

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB()
    .then(() => {
      const server = app.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      });

      process.on('unhandledRejection', (err) => {
        console.error(`Unhandled Rejection Error: ${err.message}`);
        server.close(() => process.exit(1));
      });
    })
    .catch((err) => {
      console.error(`MongoDB Connection Error: ${err.message}`);
      process.exit(1);
    });
}

module.exports = app;
