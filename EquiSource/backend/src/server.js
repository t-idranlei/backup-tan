require('dotenv').config();

const app = require('./app');
const { sequelize } = require('./models');

const PORT = Number(process.env.PORT) || 7100;
const HOST = '0.0.0.0';

async function start() {
  try {
    await sequelize.authenticate();
    console.log('✅ DB connected');
  } catch (err) {
    console.error('❌ DB connection failed:', {
      code: err.code,
      errno: err.errno,
      message: err.message,
      address: err.address,
      port: err.port,
      syscall: err.syscall,
      parentCode: err.parent?.code,
    });
    process.exit(1);
  }

  app.listen(PORT, HOST, () => {
    console.log(`🚀 EquiSource API running on http://${HOST}:${PORT}`);
  });
}

start();