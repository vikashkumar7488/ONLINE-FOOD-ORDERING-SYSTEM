module.exports = (db) => {
    const router = require('express').Router();
    
    // Get all food items with categories
    router.get('/', async (req, res) => {
        try {
            const [items] = await db.promise().query(`
                SELECT f.*, c.name as category_name 
                FROM food_items f
                LEFT JOIN categories c ON f.category_id = c.id
                WHERE f.is_available = true
                ORDER BY c.name, f.name
            `);
            
            const [categories] = await db.promise().query('SELECT * FROM categories ORDER BY name');
            
            // Group items by category
            const menuByCategory = categories.map(category => ({
                id: category.id,
                name: category.name,
                description: category.description,
                items: items.filter(item => item.category_id === category.id)
            }));
            
            res.json(menuByCategory);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get single food item
    router.get('/item/:id', async (req, res) => {
        try {
            const [items] = await db.promise().query(`
                SELECT f.*, c.name as category_name 
                FROM food_items f
                LEFT JOIN categories c ON f.category_id = c.id
                WHERE f.id = ?
            `, [req.params.id]);
            
            if (items.length === 0) {
                return res.status(404).json({ error: 'Item not found' });
            }
            res.json(items[0]);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });
    
    // Get all categories
    router.get('/categories', async (req, res) => {
        try {
            const [categories] = await db.promise().query('SELECT * FROM categories ORDER BY name');
            res.json(categories);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });
    
    return router;
};