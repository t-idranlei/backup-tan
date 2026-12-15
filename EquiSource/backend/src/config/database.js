require('dotenv').config();

// console.log('🔍 At database.js load time:', {
//   DB_HOST: process.env.DB_HOST,
//   DB_PORT: process.env.DB_PORT,
//   DB_NAME: process.env.DB_NAME,
//   DB_USER: process.env.DB_USER,
//   hasPassword: !!process.env.DB_PASSWORD,
//   NODE_ENV: process.env.NODE_ENV,
// });

const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || '127.0.0.1', // 👈 never fall back to 'localhost'
  port: Number(process.env.DB_PORT) || 3306,
  dialect: process.env.DB_DIALECT || 'mysql',
  logging: false,
  define: { underscored: true, timestamps: true },
  dialectOptions: {
    charset: 'utf8mb4',
    connectTimeout: 10000,
  },
  timezone: '+08:00',
};

module.exports = {
  development: { ...base },
  test: { ...base },
  production: { ...base },
};
