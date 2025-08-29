import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mainRouter from './api/routes/index.js';
import { notFound } from './api/middleware/notFound.js';
import { errorHandler } from './api/middleware/errorHandler.js';
import db from './config/db.js'; // This import initializes the DB connection

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/v1', mainRouter);

// Health Check Route
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Ecommerce API is running.',
  });
});

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      return console.error(err.message);
    }
    console.log('Closed the database connection.');
    process.exit(0);
  });
});