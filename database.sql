-- Create Database
CREATE DATABASE IF NOT EXISTS food_ordering_system;
USE food_ordering_system;

-- Users Table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description TEXT
);

-- Food Items Table
CREATE TABLE food_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category_id INT,
    image_url VARCHAR(255),
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Cart Table
CREATE TABLE cart (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    food_item_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE CASCADE
);

-- Orders Table
CREATE TABLE orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_method ENUM('cod', 'card', 'online') DEFAULT 'cod',
    payment_status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    delivery_address TEXT,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Order Items Table
CREATE TABLE order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    food_item_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE CASCADE
);

-- Insert Sample Categories
INSERT INTO categories (name, description) VALUES
('Pizza', 'Delicious pizzas with various toppings'),
('Burgers', 'Juicy burgers with fresh ingredients'),
('Beverages', 'Refreshing drinks and beverages'),
('Desserts', 'Sweet treats to end your meal');

-- Insert Sample Food Items
INSERT INTO food_items (name, description, price, category_id, image_url) VALUES
('Margherita Pizza', 'Fresh mozzarella, tomato sauce, basil', 12.99, 1, 'https://via.placeholder.com/200x150?text=Pizza'),
('Pepperoni Pizza', 'Pepperoni, mozzarella, tomato sauce', 14.99, 1, 'https://via.placeholder.com/200x150?text=Pizza'),
('Classic Burger', 'Beef patty, lettuce, tomato, cheese', 8.99, 2, 'https://via.placeholder.com/200x150?text=Burger'),
('Chicken Burger', 'Grilled chicken, lettuce, mayo', 9.99, 2, 'https://via.placeholder.com/200x150?text=Burger'),
('Coca Cola', 'Refreshing carbonated drink', 2.99, 3, 'https://via.placeholder.com/200x150?text=Drink'),
('Chocolate Cake', 'Rich chocolate cake slice', 4.99, 4, 'https://via.placeholder.com/200x150?text=Dessert');

-- Insert Admin User (password: admin123)
INSERT INTO users (name, email, password, phone, address, role) VALUES
('Admin', 'admin@foodapp.com', '$2b$10$YourHashedPasswordHere', '1234567890', 'Admin Address', 'admin');

-- Insert Sample User (password: user123)
INSERT INTO users (name, email, password, phone, address, role) VALUES
('John Doe', 'john@example.com', '$2b$10$YourHashedPasswordHere', '9876543210', '123 Main St', 'user');