require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const {
  DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME, SECRET_KEY, PORT
} = process.env;

if(!DB_HOST || !DB_USER || !DB_NAME) {
  console.warn('Please set DB_HOST, DB_USER, DB_NAME in .env');
}

const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT ? parseInt(DB_PORT) : 3306,
  user: DB_USER,
  password: DB_PASS,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

function auth(req, res, next){
  const token = req.headers.authorization;
  if(!token) return res.json({ success:false, message:'No token' });
  try{
    const decoded = jwt.verify(token, SECRET_KEY);
    req.userId = decoded.id;
    next();
  } catch(err){
    return res.json({ success:false, message:'Invalid token' });
  }
}

app.post('/register', async (req,res) => {
  try{
    const { email, password } = req.body;
    if(!email || !password) return res.json({ success:false, message:'Missing fields' });

    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if(rows.length) return res.json({ success:false, message:'User already exists' });

    const hash = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (email, password, cart) VALUES (?, ?, ?)', [email, hash, JSON_ARRAY()]);
    return res.json({ success:true });
  } catch(err){
    console.error('register error', err);
    return res.json({ success:false, message:'Server error' });
  }
});

app.post('/login', async (req,res) => {
  try{
    const { email, password } = req.body;
    if(!email || !password) return res.json({ success:false, message:'Missing fields' });

    const [rows] = await pool.query('SELECT id, password FROM users WHERE email = ?', [email]);
    if(!rows.length) return res.json({ success:false, message:'User not found' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if(!match) return res.json({ success:false, message:'Incorrect password' });

    const token = jwt.sign({ id: user.id }, SECRET_KEY || 'please-change-secret', { expiresIn:'7d' });
    return res.json({ success:true, token });
  } catch(err){
    console.error('login error', err);
    return res.json({ success:false, message:'Server error' });
  }
});

app.get('/me', auth, async (req,res) => {
  try{
    const [rows] = await pool.query('SELECT id, email FROM users WHERE id = ?', [req.userId]);
    if(!rows.length) return res.json({ success:false });
    return res.json({ success:true, email: rows[0].email });
  } catch(err){
    console.error('me error', err);
    return res.json({ success:false });
  }
});

app.post('/save-cart', auth, async (req,res) => {
  try{
    const cart = req.body.cart || [];
    const cartStr = JSON.stringify(cart);
    await pool.query('UPDATE users SET cart = ? WHERE id = ?', [cartStr, req.userId]);
    return res.json({ success:true });
  } catch(err){
    console.error('save-cart error', err);
    return res.json({ success:false });
  }
});

app.get('/get-cart', auth, async (req,res) => {
  try{
    const [rows] = await pool.query('SELECT cart FROM users WHERE id = ?', [req.userId]);
    if(!rows.length) return res.json({ success:true, cart: [] });
    let cart = [];
    try { cart = JSON.parse(rows[0].cart || '[]'); } catch(e) { cart = []; }
    return res.json({ success:true, cart });
  } catch(err){
    console.error('get-cart error', err);
    return res.json({ success:false });
  }
});

const listenPort = PORT || 3000;
app.listen(listenPort, () => console.log('Server listening on', listenPort));
