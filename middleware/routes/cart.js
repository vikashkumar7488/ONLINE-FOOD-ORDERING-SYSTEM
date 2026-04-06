const { verifyToken } = require('../middleware/auth');

module.exports = (db) => {
    const router = require('express').Router();
    
    // Get user's cart
    router.get('/', verifyToken, async (req, res) => {
        try {
            const [items] = await db.promise().query(`
                SELECT c.id as cart_id, c.quantity, 
                       f.id as food_id, f.name, f.price, f.image_url, f.description
                FROM cart c
                JOIN food_items f ON c.food_item_id = f.id
                WHERE c.user_id = ?
            `, [req.user.id]);
            
            const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const tax = subtotal * 0.1; // 10% tax
            const total = subtotal + tax;
            
            res.json({ 
                success: true,
                items, 
                subtotal,
                tax,
                total
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Add to cart
    router.post('/add', verifyToken, async (req, res) => {
        try {
            const { food_item_id, quantity = 1 } = req.body;
            
            if (!food_item_id) {
                return res.status(400).json({ error: 'Food item ID is required' });
            }
            
            // Check if item exists
            const [foodItem] = await db.promise().query('SELECT * FROM food_items WHERE id = ? AND is_available = true', [food_item_id]);
            if (foodItem.length === 0) {
                return res.status(404).json({ error: 'Food item not available' });
            }
            
            // Check if item already in cart
            const [existing] = await db.promise().query(
                'SELECT * FROM cart WHERE user_id = ? AND food_item_id = ?',
                [req.user.id, food_item_id]
            );
            
            if (existing.length > 0) {
                // Update quantity
                await db.promise().query(
                    'UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND food_item_id = ?',
                    [quantity, req.user.id, food_item_id]
                );
            } else {
                // Add new item
                await db.promise().query(
                    'INSERT INTO cart (user_id, food_item_id, quantity) VALUES (?, ?, ?)',
                    [req.user.id, food_item_id, quantity]
                );
            }
            
            res.json({ success: true, message: 'Item added to cart' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Update cart item quantity
    router.put('/update/:cart_id', verifyToken, async (req, res) => {
        try {
            const { quantity } = req.body;
            
            if (!quantity || quantity < 0) {
                return res.status(400).json({ error: 'Invalid quantity' });
            }
            
            if (quantity === 0) {
                // Remove item if quantity is 0
                await db.promise().query('DELETE FROM cart WHERE id = ? AND user_id = ?', [req.params.cart_id, req.user.id]);
            } else {
                // Update quantity
                await db.promise().query(
                    'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
                    [quantity, req.params.cart_id, req.user.id]
                );
            }
            
            res.json({ success: true, message: 'Cart updated' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Remove item from cart
    router.delete('/remove/:cart_id', verifyToken, async (req, res) => {
        try {
            await db.promise().query('DELETE FROM cart WHERE id = ? AND user_id = ?', [req.params.cart_id, req.user.id]);
            res.json({ success: true, message: 'Item removed from cart' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Clear entire cart
    router.delete('/clear', verifyToken, async (req, res) => {
        try {
            await db.promise().query('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
            res.json({ success: true, message: 'Cart cleared' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get cart count
    router.get('/count', verifyToken, async (req, res) => {
        try {
            const [result] = await db.promise().query(
                'SELECT SUM(quantity) as count FROM cart WHERE user_id = ?',
                [req.user.id]
            );
            res.json({ count: result[0].count || 0 });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });
    
    return router;
};