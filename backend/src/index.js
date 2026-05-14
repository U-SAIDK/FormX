const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const examRoutes = require('./routes/exams');
const questionBankRoutes = require('./routes/questionBank');
const publicRoutes = require('./routes/public');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/question-bank', questionBankRoutes);
app.use('/api/public', publicRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '2.0' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`ExamForge server running on port ${PORT}`);
});
