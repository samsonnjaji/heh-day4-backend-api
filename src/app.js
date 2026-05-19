require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth.routes');
const jobsRoutes = require('./routes/jobs.routes');
const contractsRoutes = require('./routes/contracts.routes');
const { fail } = require('./utils/responses');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Homeland Jobs API is running.' });
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/contracts', contractsRoutes);

app.use((req, res) => fail(res, 404, 'Route not found.'));

app.use((error, req, res, next) => {
  console.error(error);
  return fail(res, 500, 'Internal server error.');
});

module.exports = app;
