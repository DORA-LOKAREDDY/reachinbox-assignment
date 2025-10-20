const { app, startAllServices } = require('./server');
const dotenv = require('dotenv');
dotenv.config();

const PORT = process.env.PORT || 3000;

startAllServices().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Startup error', err);
});
