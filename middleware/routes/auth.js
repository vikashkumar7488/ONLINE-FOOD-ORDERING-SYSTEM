const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key_here';

module.exports = (db) => {
    const router = require('express').Router();
    
    // User Registration
    router.post('/register', async (req, res) => {
        try {
            const { name, email, password, phone, address } = req.body;
            
            // Validation
            if (!name || !email || !password) {
                return res.status(400).json({ error: 'Name, email and password are required' });
            }
            
            // Check if user exists
            const [existing] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
            if (existing.length > 0) {
                return res.status(400).json({ error: 'User already exists with this email' });
            }
            
            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);
            
            // Insert user
            await db.promise().query(
                'INSERT INTO users (name, email, password, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
                [name, email, hashedPassword, phone || '', address || '', 'user']
            );
            
            res.status(201).json({ message: 'Registration successful! Please login.' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Registration failed: ' + error.message });
        }
    });
    
    // User Login
    router.post('/login', async (req, res) => {
        try {
            const { email, password } = req.body;
            
            if (!email || !password) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            
            // Get user
            const [users] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
            if (users.length === 0) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
            
            const user = users[0];
            
            // Verify password
            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }
            
            // Generate token
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role, name: user.name },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            
            res.json({
                success: true,
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    phone: user.phone,
                    address: user.address
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Login failed: ' + error.message });
        }
    });
    
    // Get user profile
    router.get('/profile', async (req, res) => {
        try {
            const token = req.headers['authorization']?.split(' ')[1];
            if (!token) {
                return res.status(401).json({ error: 'No token provided' });
            }
            
            const decoded = jwt.verify(token, JWT_SECRET);
            const [users] = await db.promise().query('SELECT id, name, email, phone, address, role FROM users WHERE id = ?', [decoded.id]);
            
            if (users.length === 0) {
                return res.status(404).json({ error: 'User not found' });
            }
            
            res.json(users[0]);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });
    
    return router;
};