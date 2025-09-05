import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { db, initDb } from './db.js';
import authRoutes from './routes/authRoutes.js';
import damagedReportsRoutes from './routes/damagedReports.js';
import remakeRequestsRoutes from './routes/remakeRequests.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const JWT_COOKIE_NAME = process.env.JWT_COOKIE_NAME || 'token';

app.use(cors({
  origin: CLIENT_ORIGIN,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

initDb(); // ensure tables

app.use('/api/auth', authRoutes);
app.use('/api/damaged-reports', damagedReportsRoutes);
app.use('/api/remake-requests', remakeRequestsRoutes);

app.get('/', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
