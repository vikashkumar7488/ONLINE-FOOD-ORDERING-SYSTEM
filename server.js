const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ FIX: सही static path
app.use(express.static(path.join(__dirname, 'public')));

// ❌ DB हटाया गया (temporary)


app.post('/api/auth/register', (req, res) => {
    console.log("Data received:", req.body);

    res.json({
        success: true,
        message: "User registered successfully (dummy)"
    });
});


app.post('/api/auth/login', (req, res) => {
    res.json({
        success: true,
        message: "Login successful (dummy)"
    });
});

// ❌ Routes हटाए गए (temporary)

// ✅ केवल एक root route रखो
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// बाकी pages
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/menu', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'menu.html'));
});

app.get('/cart', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'cart.html'));
});

app.get('/orders', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'orders.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Server start
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});