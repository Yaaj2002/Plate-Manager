import { initDb, seedUsers } from './db.js';

initDb();
seedUsers();
console.log('Seed complete.');
