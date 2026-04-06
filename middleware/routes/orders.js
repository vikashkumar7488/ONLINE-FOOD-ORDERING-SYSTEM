const { verifyToken } = require('../middleware/auth');

module.exports = (db) => {
    const router = require('express').Router();
    
    // Place order
    router.post('/place', verifyToken, async (req, res) => {
        const connection = await db.promise().getConnection();
        
        try {
            await connection.beginTransaction();
            
            // Get cart items
            const [cartItems] = await connection.query(`
                SELECT c.*, f.price, f.name 
                FROM cart c
                JOIN food_items f ON c.food_item_id = f.id
                WHERE c.user_id = ?
            `, [req.user.id]);
            
            if (cartItems.length === 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Cart is empty' });
            }
            
            // Calculate total
            const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const tax = subtotal * 0.1;
            const total = subtotal + tax;
            
            // Get user address
            const [users] = await connection.query('SELECT address, phone, name FROM users WHERE id = ?', [req.user.id]);
            const deliveryAddress = req.body.delivery_address || users[0].address;
            const paymentMethod = req.body.payment_method || 'cod';
            
            if (!deliveryAddress) {
                await connection.rollback();
                return res.status(400).json({ error: 'Delivery address is required' });
            }
            
            // Create order
            const [orderResult] = await connection.query(
                'INSERT INTO orders (user_id, total_amount, delivery_address, payment_method, status) VALUES (?, ?, ?, ?, ?)',
                [req.user.id, total, deliveryAddress, paymentMethod, 'pending']
            );
            
            const orderId = orderResult.insertId;
            
            // Add order items
            for (const item of cartItems) {
                await connection.query(
                    'INSERT INTO order_items (order_id, food_item_id, quantity, price) VALUES (?, ?, ?, ?)',
                    [orderId, item.food_item_id, item.quantity, item.price]
                );
            }
            
            // Clear cart
            await connection.query('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
            
            await connection.commit();
            
            res.json({ 
                success: true,
                message: 'Order placed successfully',
                order_id: orderId,
                total: total,
                order_date: new Date()
            });
            
        } catch (error) {
            await connection.rollback();
            console.error(error);
            res.status(500).json({ error: error.message });
        } finally {
            connection.release();
        }
    });
    
    // Get user orders
    router.get('/my-orders', verifyToken, async (req, res) => {
        try {
            const [orders] = await db.promise().query(`
                SELECT o.*, 
                       COUNT(oi.id) as item_count,
                       SUM(oi.quantity) as total_items
                FROM orders o
                LEFT JOIN order_items oi ON o.id = oi.order_id
                WHERE o.user_id = ?
                GROUP BY o.id
                ORDER BY o.order_date DESC
            `, [req.user.id]);
            
            // Get items for each order
            for (let order of orders) {
                const [items] = await db.promise().query(`
                    SELECT oi.*, f.name, f.image_url, f.description
                    FROM order_items oi
                    JOIN food_items f ON oi.food_item_id = f.id
                    WHERE oi.order_id = ?
                `, [order.id]);
                order.items = items;
            }
            
            res.json(orders);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get order details
    router.get('/:order_id', verifyToken, async (req, res) => {
        try {
            const [orders] = await db.promise().query(
                'SELECT * FROM orders WHERE id = ? AND user_id = ?',
                [req.params.order_id, req.user.id]
            );
            
            if (orders.length === 0) {
                return res.status(404).json({ error: 'Order not found' });
            }
            
            const [items] = await db.promise().query(`
                SELECT oi.*, f.name, f.image_url, f.description
                FROM order_items oi
                JOIN food_items f ON oi.food_item_id = f.id
                WHERE oi.order_id = ?
            `, [req.params.order_id]);
            
            orders[0].items = items;
            res.json(orders[0]);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Cancel order (only if pending)
    router.put('/cancel/:order_id', verifyToken, async (req, res) => {
        try {
            const [order] = await db.promise().query(
                'SELECT status FROM orders WHERE id = ? AND user_id = ?',
                [req.params.order_id, req.user.id]
            );
            
            if (order.length === 0) {
                return res.status(404).json({ error: 'Order not found' });
            }
            
            if (order[0].status !== 'pending') {
                return res.status(400).json({ error: 'Only pending orders can be cancelled' });
            }
            
            await db.promise().query(
                'UPDATE orders SET status = ? WHERE id = ?',
                ['cancelled', req.params.order_id]
            );
            
            res.json({ success: true, message: 'Order cancelled successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    return router;
};