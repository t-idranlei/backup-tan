require('dotenv').config();
const app = require('./app');

const PORT = 7550;

app.listen(PORT, () => {
  console.log(`EquiTrack backend listening on http://localhost:${PORT}`);
});