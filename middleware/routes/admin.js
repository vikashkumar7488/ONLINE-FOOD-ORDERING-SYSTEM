const { verifyToken, isAdmin } = require('../auth');

module.exports = (db) => {
    const router = require('express').Router();
    
    // All admin routes require authentication and admin role
    router.use(verifyToken);
    router.use(isAdmin);
    
    // Get dashboard statistics
    router.get('/stats', async (req, res) => {
        try {
            const [totalOrders] = await db.promise().query('SELECT COUNT(*) as count FROM orders');
            const [totalUsers] = await db.promise().query('SELECT COUNT(*) as count FROM users WHERE role = "user"');
            const [totalItems] = await db.promise().query('SELECT COUNT(*) as count FROM food_items');
            const [totalRevenue] = await db.promise().query('SELECT SUM(total_amount) as total FROM orders WHERE status != "cancelled"');
            const [pendingOrders] = await db.promise().query('SELECT COUNT(*) as count FROM orders WHERE status = "pending"');
            
            res.json({
                totalOrders: totalOrders[0].count,
                totalUsers: totalUsers[0].count,
                totalItems: totalItems[0].count,
                totalRevenue: totalRevenue[0].total || 0,
                pendingOrders: pendingOrders[0].count
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get all food items
    router.get('/food-items', async (req, res) => {
        try {
            const [items] = await db.promise().query(`
                SELECT f.*, c.name as category_name 
                FROM food_items f
                LEFT JOIN categories c ON f.category_id = c.id
                ORDER BY f.created_at DESC
            `);
            res.json(items);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Add food item
    router.post('/food-items', async (req, res) => {
        try {
            const { name, description, price, category_id, image_url, is_available } = req.body;
            
            if (!name || !price) {
                return res.status(400).json({ error: 'Name and price are required' });
            }
            
            const [result] = await db.promise().query(
                'INSERT INTO food_items (name, description, price, category_id, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?)',
                [name, description, price, category_id, image_url || '', is_available !== undefined ? is_available : true]
            );
            
            res.status(201).json({ 
                success: true,
                message: 'Food item added successfully',
                id: result.insertId
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Update food item
    router.put('/food-items/:id', async (req, res) => {
        try {
            const { name, description, price, category_id, image_url, is_available } = req.body;
            
            await db.promise().query(
                'UPDATE food_items SET name = ?, description = ?, price = ?, category_id = ?, image_url = ?, is_available = ? WHERE id = ?',
                [name, description, price, category_id, image_url, is_available, req.params.id]
            );
            
            res.json({ success: true, message: 'Food item updated successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Delete food item
    router.delete('/food-items/:id', async (req, res) => {
        try {
            await db.promise().query('DELETE FROM food_items WHERE id = ?', [req.params.id]);
            res.json({ success: true, message: 'Food item deleted successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get all orders
    router.get('/orders', async (req, res) => {
        try {
            const [orders] = await db.promise().query(`
                SELECT o.*, u.name as user_name, u.email as user_email, u.phone as user_phone,
                       COUNT(oi.id) as item_count,
                       SUM(oi.quantity) as total_items
                FROM orders o
                JOIN users u ON o.user_id = u.id
                LEFT JOIN order_items oi ON o.id = oi.order_id
                GROUP BY o.id
                ORDER BY o.order_date DESC
            `);
            res.json(orders);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get single order details
    router.get('/orders/:order_id', async (req, res) => {
        try {
            const [orders] = await db.promise().query(`
                SELECT o.*, u.name as user_name, u.email as user_email, u.phone as user_phone, u.address as user_address
                FROM orders o
                JOIN users u ON o.user_id = u.id
                WHERE o.id = ?
            `, [req.params.order_id]);
            
            if (orders.length === 0) {
                return res.status(404).json({ error: 'Order not found' });
            }
            
            const [items] = await db.promise().query(`
                SELECT oi.*, f.name, f.image_url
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
    
    // Update order status
    router.put('/orders/:order_id/status', async (req, res) => {
        try {
            const { status } = req.body;
            const validStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
            
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ error: 'Invalid status' });
            }
            
            await db.promise().query(
                'UPDATE orders SET status = ? WHERE id = ?',
                [status, req.params.order_id]
            );
            
            res.json({ success: true, message: 'Order status updated successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get all categories
    router.get('/categories', async (req, res) => {
        try {
            const [categories] = await db.promise().query('SELECT * FROM categories ORDER BY name');
            res.json(categories);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Add category
    router.post('/categories', async (req, res) => {
        try {
            const { name, description } = req.body;
            
            if (!name) {
                return res.status(400).json({ error: 'Category name is required' });
            }
            
            const [result] = await db.promise().query(
                'INSERT INTO categories (name, description) VALUES (?, ?)',
                [name, description || '']
            );
            
            res.status(201).json({ 
                success: true,
                message: 'Category added successfully',
                id: result.insertId
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Delete category
    router.delete('/categories/:id', async (req, res) => {
        try {
            await db.promise().query('DELETE FROM categories WHERE id = ?', [req.params.id]);
            res.json({ success: true, message: 'Category deleted successfully' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get all users
    router.get('/users', async (req, res) => {
        try {
            const [users] = await db.promise().query('SELECT id, name, email, phone, address, role, created_at FROM users ORDER BY created_at DESC');
            res.json(users);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    return router;
};