require('dotenv').config();

const dbUrl = process.env.DATABASE_URL || '';
const useSsl = dbUrl.includes('neon.tech') || process.env.DB_SSL === 'true';

const common = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
};

module.exports = { development: common, production: common };