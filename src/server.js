const app = require('./app');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Homeland Jobs API running on port ${PORT}`);
});
