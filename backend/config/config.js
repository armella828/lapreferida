// Configuración de sequelize-cli para migraciones.
// Lee las mismas variables de entorno que la aplicación.
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';
const sslEnabled = process.env.PGSSL ? process.env.PGSSL === 'true' : isProduction;

const dialectOptions = sslEnabled
  ? { ssl: { require: true, rejectUnauthorized: false } }
  : {};

function buildConfig() {
  if (process.env.DATABASE_URL) {
    return {
      url: process.env.DATABASE_URL,
      dialect: 'postgres',
      dialectOptions,
      logging: false
    };
  }

  return {
    username: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || '',
    database: process.env.POSTGRES_DB || 'la_preferida',
    host: process.env.POSTGRES_HOST || 'localhost',
    port: Number(process.env.POSTGRES_PORT || 5432),
    dialect: 'postgres',
    dialectOptions,
    logging: false
  };
}

module.exports = {
  development: buildConfig(),
  production: buildConfig()
};
