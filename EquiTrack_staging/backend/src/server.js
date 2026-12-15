require('dotenv').config();
const app = require('./app');

// Apache is the only way in: the API listens on 127.0.0.1 unless HOST says otherwise.
const PORT = Number(process.env.PORT) || 7550;
const HOST = process.env.HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`EquiTrack backend listening on http://${HOST}:${PORT}`);
});