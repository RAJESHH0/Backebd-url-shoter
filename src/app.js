const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const linkRoutes = require('./routes/linkRoutes');
const redirectRoutes = require('./routes/redirectRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Trust proxy so req.ip reflects the real client IP behind load balancers
app.set('trust proxy', true);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/links', linkRoutes);

// Short-code redirects live at the root, e.g. GET /aZ9kLm2
app.use('/', redirectRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

module.exports = app;
