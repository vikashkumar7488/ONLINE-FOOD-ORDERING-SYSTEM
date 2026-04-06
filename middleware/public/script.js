// API Base URL
const API_URL = window.location.origin + '/api';

// Toast notification function
function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    if (!toast) {
        // Create toast if not exists
        const newToast = document.createElement('div');
        newToast.id = 'toast';
        newToast.className = 'toast';
        document.body.appendChild(newToast);
    }
    const toastEl = document.getElementById('toast');
    toastEl.textContent = message;
    toastEl.style.backgroundColor = isError ? '#dc3545' : '#28a745';
    toastEl.classList.add('show');
    setTimeout(() => {
        toastEl.classList.remove('show');
    }, 3000);
}

// Get token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// Check if user is logged in
function isLoggedIn() {
    return !!getToken();
}

// Get user data
function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// Update navigation based on login status
function updateNavigation() {
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    const logoutLink = document.getElementById('logoutLink');
    const ordersLink = document.getElementById('ordersLink');
    const cartCount = document.getElementById('cartCount');
    
    if (isLoggedIn()) {
        if (loginLink) loginLink.style.display = 'none';
        if (registerLink) registerLink.style.display = 'none';
        if (logoutLink) logoutLink.style.display = 'inline';
        if (ordersLink) ordersLink.style.display = 'inline';
        
        // Update cart count
        updateCartCount();
    } else {
        if (loginLink) loginLink.style.display = 'inline';
        if (registerLink) registerLink.style.display = 'inline';
        if (logoutLink) logoutLink.style.display = 'none';
        if (ordersLink) ordersLink.style.display = 'none';
        if (cartCount) cartCount.textContent = '0';
    }
}

// Update cart count
async function updateCartCount() {
    if (!isLoggedIn()) return;
    
    try {
        const response = await fetch(`${API_URL}/cart/count`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const data = await response.json();
        const cartCount = document.getElementById('cartCount');
        if (cartCount && data.count > 0) {
            cartCount.textContent = data.count;
        } else if (cartCount) {
            cartCount.textContent = '0';
        }
    } catch (error) {
        console.error('Error fetching cart count:', error);
    }
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showToast('Logged out successfully');
    setTimeout(() => {
        window.location.href = '/';
    }, 1000);
}

// Handle login form
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                showToast('Login successful!');
                setTimeout(() => {
                    window.location.href = data.user.role === 'admin' ? '/admin' : '/';
                }, 1000);
            } else {
                showToast(data.error, true);
            }
        } catch (error) {
            showToast('Login failed: ' + error.message, true);
        }
    });
}

// Handle register form
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const phone = document.getElementById('phone').value;
        const address = document.getElementById('address').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm_password').value;
        
        if (password !== confirmPassword) {
            showToast('Passwords do not match', true);
            return;
        }
        
        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, phone, address, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showToast('Registration successful! Please login.');
                setTimeout(() => {
                    window.location.href = '/login';
                }, 1500);
            } else {
                showToast(data.error, true);
            }
        } catch (error) {
            showToast('Registration failed: ' + error.message, true);
        }
    });
}

// Load menu on menu page
async function loadMenu() {
    const container = document.getElementById('menuContainer');
    if (!container) return;
    
    try {
        const response = await fetch(`${API_URL}/menu`);
        const categories = await response.json();
        
        if (categories.length === 0) {
            container.innerHTML = '<p>No items available</p>';
            return;
        }
        
        let html = '';
        for (const category of categories) {
            if (category.items && category.items.length > 0) {
                html += `<div class="category-section"><h2>${category.name}</h2><div class="menu-grid">`;
                for (const item of category.items) {
                    html += `
                        <div class="menu-card">
                            <img src="${item.image_url || 'https://via.placeholder.com/300x200?text=Food'}" alt="${item.name}">
                            <div class="menu-card-content">
                                <h3>${item.name}</h3>
                                <p>${item.description || 'Delicious food item'}</p>
                                <div class="price">$${item.price}</div>
                                ${isLoggedIn() ? `<button class="btn btn-primary btn-small" onclick="addToCart(${item.id})">Add to Cart</button>` : '<a href="/login" class="btn btn-primary btn-small">Login to Order</a>'}
                            </div>
                        </div>
                    `;
                }
                html += `</div></div>`;
            }
        }
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading menu:', error);
        container.innerHTML = '<p>Error loading menu</p>';
    }
}

// Add to cart function
window.addToCart = async function(foodItemId) {
    if (!isLoggedIn()) {
        window.location.href = '/login';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            body: JSON.stringify({ food_item_id: foodItemId, quantity: 1 })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('Item added to cart!');
            updateCartCount();
        } else {
            showToast(data.error, true);
        }
    } catch (error) {
        showToast('Failed to add to cart', true);
    }
};

// Load cart on cart page
async function loadCart() {
    const container = document.getElementById('cartItems');
    const emptyMessage = document.getElementById('emptyCartMessage');
    
    if (!container) return;
    
    if (!isLoggedIn()) {
        window.location.href = '/login';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/cart`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const data = await response.json();
        
        if (!response.ok) {
            showToast(data.error, true);
            return;
        }
        
        if (!data.items || data.items.length === 0) {
            container.style.display = 'none';
            if (emptyMessage) emptyMessage.style.display = 'block';
            return;
        }
        
        container.style.display = 'block';
        if (emptyMessage) emptyMessage.style.display = 'none';
        
        let itemsHtml = '';
        for (const item of data.items) {
            itemsHtml += `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <div class="cart-item-price">$${item.price}</div>
                    </div>
                    <div class="cart-item-quantity">
                        <input type="number" value="${item.quantity}" min="1" onchange="updateCartItem(${item.cart_id}, this.value)">
                        <button class="btn btn-danger btn-small" onclick="removeCartItem(${item.cart_id})">Remove</button>
                    </div>
                    <div>$${(item.price * item.quantity).toFixed(2)}</div>
                </div>
            `;
        }
        
        itemsHtml += `
            <div class="cart-summary">
                <div><span>Subtotal:</span><span>$${data.subtotal.toFixed(2)}</span></div>
                <div><span>Tax (10%):</span><span>$${data.tax.toFixed(2)}</span></div>
                <div class="cart-total"><span>Total:</span><span>$${data.total.toFixed(2)}</span></div>
                <button class="btn btn-success" onclick="checkout()">Proceed to Checkout</button>
            </div>
        `;
        
        container.innerHTML = itemsHtml;
    } catch (error) {
        console.error('Error loading cart:', error);
        container.innerHTML = '<p>Error loading cart</p>';
    }
}

// Update cart item
window.updateCartItem = async function(cartId, quantity) {
    try {
        const response = await fetch(`${API_URL}/cart/update/${cartId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            body: JSON.stringify({ quantity: parseInt(quantity) })
        });
        
        if (response.ok) {
            loadCart();
            updateCartCount();
        } else {
            const data = await response.json();
            showToast(data.error, true);
        }
    } catch (error) {
        showToast('Failed to update cart', true);
    }
};

// Remove cart item
window.removeCartItem = async function(cartId) {
    try {
        const response = await fetch(`${API_URL}/cart/remove/${cartId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        
        if (response.ok) {
            loadCart();
            updateCartCount();
            showToast('Item removed from cart');
        }
    } catch (error) {
        showToast('Failed to remove item', true);
    }
};

// Checkout function
window.checkout = async function() {
    const deliveryAddress = prompt('Enter delivery address:');
    if (!deliveryAddress) return;
    
    const paymentMethod = confirm('Pay with COD? Click OK for COD, Cancel for Card') ? 'cod' : 'card';
    
    try {
        const response = await fetch(`${API_URL}/orders/place`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            body: JSON.stringify({ delivery_address: deliveryAddress, payment_method: paymentMethod })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('Order placed successfully!');
            setTimeout(() => {
                window.location.href = '/orders';
            }, 1500);
        } else {
            showToast(data.error, true);
        }
    } catch (error) {
        showToast('Failed to place order', true);
    }
};

// Load orders on orders page
async function loadOrders() {
    const container = document.getElementById('ordersList');
    if (!container) return;
    
    if (!isLoggedIn()) {
        window.location.href = '/login';
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/orders/my-orders`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const orders = await response.json();
        
        if (orders.length === 0) {
            container.innerHTML = '<p>No orders yet. <a href="/menu">Start ordering!</a></p>';
            return;
        }
        
        let html = '';
        for (const order of orders) {
            html += `
                <div class="order-card">
                    <div class="order-header">
                        <span class="order-id">Order #${order.id}</span>
                        <span class="order-status status-${order.status}">${order.status.toUpperCase()}</span>
                        <span>${new Date(order.order_date).toLocaleDateString()}</span>
                    </div>
                    <div><strong>Total:</strong> $${parseFloat(order.total_amount).toFixed(2)}</div>
                    <div><strong>Payment:</strong> ${order.payment_method.toUpperCase()}</div>
                    <div><strong>Delivery Address:</strong> ${order.delivery_address}</div>
                    <div class="order-items">
                        <strong>Items:</strong>
                        ${order.items.map(item => `<div class="order-item">${item.quantity}x ${item.name} - $${(item.price * item.quantity).toFixed(2)}</div>`).join('')}
                    </div>
                    ${order.status === 'pending' ? `<button class="btn btn-danger btn-small" onclick="cancelOrder(${order.id})">Cancel Order</button>` : ''}
                </div>
            `;
        }
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading orders:', error);
        container.innerHTML = '<p>Error loading orders</p>';
    }
}

// Cancel order
window.cancelOrder = async function(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    
    try {
        const response = await fetch(`${API_URL}/orders/cancel/${orderId}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('Order cancelled');
            loadOrders();
        } else {
            showToast(data.error, true);
        }
    } catch (error) {
        showToast('Failed to cancel order', true);
    }
};

// Load popular items on homepage
async function loadPopularItems() {
    const container = document.getElementById('popularItems');
    if (!container) return;
    
    try {
        const response = await fetch(`${API_URL}/menu`);
        const categories = await response.json();
        
        let allItems = [];
        for (const category of categories) {
            if (category.items) {
                allItems = allItems.concat(category.items);
            }
        }
        
        const popular = allItems.slice(0, 6);
        
        if (popular.length === 0) {
            container.innerHTML = '<p>No items available</p>';
            return;
        }
        
        let html = '';
        for (const item of popular) {
            html += `
                <div class="menu-card">
                    <img src="${item.image_url || 'https://via.placeholder.com/300x200?text=Food'}" alt="${item.name}">
                    <div class="menu-card-content">
                        <h3>${item.name}</h3>
                        <div class="price">$${item.price}</div>
                        ${isLoggedIn() ? `<button class="btn btn-primary btn-small" onclick="addToCart(${item.id})">Add to Cart</button>` : '<a href="/login" class="btn btn-primary btn-small">Login to Order</a>'}
                    </div>
                </div>
            `;
        }
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading popular items:', error);
        container.innerHTML = '<p>Error loading items</p>';
    }
}

// Admin Functions
async function loadAdminDashboard() {
    if (!isLoggedIn()) {
        window.location.href = '/login';
        return;
    }
    
    const user = getUser();
    if (user?.role !== 'admin') {
        window.location.href = '/';
        return;
    }
    
    loadAdminStats();
    loadAdminOrders();
    loadAdminMenu();
    loadCategories();
}

async function loadAdminStats() {
    try {
        const response = await fetch(`${API_URL}/admin/stats`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const stats = await response.json();
        
        document.getElementById('totalOrders').textContent = stats.totalOrders;
        document.getElementById('totalUsers').textContent = stats.totalUsers;
        document.getElementById('totalItems').textContent = stats.totalItems;
        document.getElementById('totalRevenue').textContent = `$${stats.totalRevenue.toFixed(2)}`;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadAdminOrders() {
    try {
        const response = await fetch(`${API_URL}/admin/orders`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const orders = await response.json();
        
        const tbody = document.querySelector('#ordersTable tbody');
        tbody.innerHTML = orders.map(order => `
            <tr>
                <td>#${order.id}</td>
                <td>${order.user_name}<br><small>${order.user_email}</small></td>
                <td>$${parseFloat(order.total_amount).toFixed(2)}</td>
                <td>
                    <select onchange="updateOrderStatus(${order.id}, this.value)" class="status-select">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="confirmed" ${order.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                        <option value="preparing" ${order.status === 'preparing' ? 'selected' : ''}>Preparing</option>
                        <option value="out_for_delivery" ${order.status === 'out_for_delivery' ? 'selected' : ''}>Out for Delivery</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </td>
                <td>${new Date(order.order_date).toLocaleDateString()}</td>
                <td><button class="btn btn-info btn-small" onclick="viewOrderDetails(${order.id})">View</button></td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

window.updateOrderStatus = async function(orderId, status) {
    try {
        const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            showToast('Order status updated');
            loadAdminStats();
        }
    } catch (error) {
        showToast('Failed to update status', true);
    }
};

async function loadAdminMenu() {
    try {
        const response = await fetch(`${API_URL}/admin/food-items`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const items = await response.json();
        
        const tbody = document.querySelector('#menuTable tbody');
        tbody.innerHTML = items.map(item => `
            <tr>
                <td>${item.id}</td>
                <td>${item.name}</td>
                <td>$${item.price}</td>
                <td>${item.category_name || 'Uncategorized'}</td>
                <td>${item.is_available ? 'Available' : 'Unavailable'}</td>
                <td>
                    <button class="btn btn-danger btn-small" onclick="deleteMenuItem(${item.id})">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading menu:', error);
    }
}

window.deleteMenuItem = async function(id) {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    try {
        const response = await fetch(`${API_URL}/admin/food-items/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        
        if (response.ok) {
            showToast('Item deleted');
            loadAdminMenu();
            loadAdminStats();
        }
    } catch (error) {
        showToast('Failed to delete item', true);
    }
};

async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/admin/categories`, {
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        const categories = await response.json();
        
        // Populate category dropdown in add item form
        const categorySelect = document.getElementById('itemCategory');
        if (categorySelect) {
            categorySelect.innerHTML = categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
        }
        
        // Populate categories table
        const tbody = document.querySelector('#categoriesTable tbody');
        if (tbody) {
            tbody.innerHTML = categories.map(cat => `
                <tr>
                    <td>${cat.id}</td>
                    <td>${cat.name}</td>
                    <td>${cat.description || ''}</td>
                    <td><button class="btn btn-danger btn-small" onclick="deleteCategory(${cat.id})">Delete</button></td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

window.deleteCategory = async function(id) {
    if (!confirm('Are you sure? This will affect menu items.')) return;
    
    try {
        const response = await fetch(`${API_URL}/admin/categories/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${getToken()}` }
        });
        
        if (response.ok) {
            showToast('Category deleted');
            loadCategories();
        }
    } catch (error) {
        showToast('Failed to delete category', true);
    }
};

// Add item form handler
if (document.getElementById('addItemForm')) {
    document.getElementById('addItemForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const itemData = {
            name: document.getElementById('itemName').value,
            description: document.getElementById('itemDesc').value,
            price: parseFloat(document.getElementById('itemPrice').value),
            category_id: parseInt(document.getElementById('itemCategory').value),
            image_url: document.getElementById('itemImage').value,
            is_available: true
        };
        
        try {
            const response = await fetch(`${API_URL}/admin/food-items`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify(itemData)
            });
            
            if (response.ok) {
                showToast('Item added successfully');
                e.target.reset();
                loadAdminMenu();
                loadAdminStats();
            } else {
                const data = await response.json();
                showToast(data.error, true);
            }
        } catch (error) {
            showToast('Failed to add item', true);
        }
    });
}

// Add category form handler
if (document.getElementById('addCategoryForm')) {
    document.getElementById('addCategoryForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const catData = {
            name: document.getElementById('catName').value,
            description: document.getElementById('catDesc').value
        };
        
        try {
            const response = await fetch(`${API_URL}/admin/categories`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify(catData)
            });
            
            if (response.ok) {
                showToast('Category added successfully');
                e.target.reset();
                loadCategories();
            } else {
                const data = await response.json();
                showToast(data.error, true);
            }
        } catch (error) {
            showToast('Failed to add category', true);
        }
    });
}

// Tab switching for admin panel
window.showTab = function(tabName) {
    const tabs = ['orders', 'menu', 'add-item', 'categories'];
    tabs.forEach(tab => {
        const tabContent = document.getElementById(`${tab}Tab`);
        if (tabContent) tabContent.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
};

// Initialize page based on current URL
document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    
    const path = window.location.pathname;
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutLink');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }
    
    if (path === '/menu') {
        loadMenu();
    } else if (path === '/cart') {
        loadCart();
    } else if (path === '/orders') {
        loadOrders();
    } else if (path === '/admin') {
        loadAdminDashboard();
    } else if (path === '/') {
        loadPopularItems();
    }
});