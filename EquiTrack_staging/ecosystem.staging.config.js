const fs = require('fs');
const path = require('path');

function loadEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}

const env = loadEnv(path.join(__dirname, '.env.staging'));

module.exports = {
  apps: [
    {
      name: 'equitrack-api',
      cwd: '/var/www/html/EquiTrack/backend',
      script: 'src/server.js',
      env: {
        NODE_ENV: 'staging',
        HOST: '127.0.0.1',
        PORT: 7550,
        ...env,
      },
      max_memory_restart: '300M',
      restart_delay: 3000,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
    {
      name: 'equitrack-web',
      cwd: '/var/www/html/EquiTrack/frontend',
      script: 'npm',
      args: 'run preview -- --host 0.0.0.0 --port 5227',
      env: { NODE_ENV: 'staging' },
    },
  ],
};