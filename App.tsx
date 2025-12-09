
import React, { useState, useEffect, useMemo } from 'react';
import { Product, CartItem, Page, Order, User, SellerPage, Category, Review, OrderStatus, ShippingAddress } from './types';
import { onProductsChange, addProduct as addProductService, updateProduct as updateProductService, deleteProduct as deleteProductService, getProductById, initializeProducts, onReviewsForUserChange } from './services/productService';
import { onOrdersChange, addOrder as addOrderService, onUserOrdersChange, updateOrderStatus } from './services/orderService';
import { loginUser, registerUser, onAuthUserChanged, logoutUser, updateUserProfile, updateUserPassword, addUserAddress } from './services/authService';
import { onCategoriesChange, addCategory as addCategoryService, updateCategory as updateCategoryService, deleteCategory as deleteCategoryService, initializeCategories } from './services/categoryService';
import { onWishlistChange, toggleWishlistItem } from './services/wishlistService';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import Footer from './components/Footer';
import Login from './components/Login';
import Register from './components/Register';
import ProductDetail from './components/ProductDetail';
import BottomNavBar from './components/BottomNavBar';
import UserProfile from './components/UserProfile';
import SellerBottomNavBar from './components/SellerBottomNavBar';
import SellerSideBar from './components/SellerSideBar';
import SellerDashboardView from './components/SellerDashboardView';
import SellerInventoryView from './components/SellerInventoryView';
import SellerOrdersView from './components/SellerOrdersView';
import SellerCategoriesView from './components/SellerCategoriesView';
import FloatingLabelSelect from './components/FloatingLabelSelect';
import ConfirmationModal from './components/ConfirmationModal';
import DeliveryDetailsModal from './components/DeliveryDetailsModal';
import ScrollToTop from './components/ScrollToTop';
import FAQ from './components/FAQ';
import ImageWithFallback from './components/ImageWithFallback';

const ITEMS_PER_PAGE = 12;

const App: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [userOrders, setUserOrders] = useState<Order[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [userReviews, setUserReviews] = useState<Review[]>([]);
    const [wishlist, setWishlist] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState<Page>('home');
    const [sellerTab, setSellerTab] = useState<SellerPage>('dashboard');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState('best-selling'); // Default to best selling
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [confirmation, setConfirmation] = useState<{
        title: string;
        message: string;
        onConfirm: () => void;
    } | null>(null);
    const [currentProductPage, setCurrentProductPage] = useState(1);
    const [showDeliveryModal, setShowDeliveryModal] = useState(false);

    // Scroll to top whenever the main page or seller tab changes
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [currentPage, sellerTab]);

    useEffect(() => {
        const initializeApp = async () => {
            await initializeProducts();
            await initializeCategories();

            // Handle deep linking to product pages from shared URLs
            const urlParams = new URLSearchParams(window.location.search);
            const productId = urlParams.get('product_id');
            if (productId) {
                const product = await getProductById(productId);
                if (product) {
                    setSelectedProduct(product);
                    setCurrentPage('productDetail');
                    window.scrollTo(0, 0);
                }
            }
        };
        initializeApp();

        const unsubscribeProducts = onProductsChange(setProducts);
        const unsubscribeSellerOrders = onOrdersChange(setOrders);
        const unsubscribeCategories = onCategoriesChange(setCategories);
        
        let unsubscribeUserOrders = () => {};
        let unsubscribeUserReviews = () => {};
        let unsubscribeWishlist = () => {};

        const unsubscribeAuth = onAuthUserChanged((user) => {
            setCurrentUser(user);
            setLoading(false);
            
            unsubscribeUserOrders();
            unsubscribeUserReviews();
            unsubscribeWishlist();

            if (user && user.role === 'buyer') {
                unsubscribeUserOrders = onUserOrdersChange(user.id, setUserOrders);
                unsubscribeUserReviews = onReviewsForUserChange(user.id, setUserReviews);
                unsubscribeWishlist = onWishlistChange(user.id, setWishlist);
            } else {
                setUserOrders([]);
                setUserReviews([]);
                setWishlist([]);
            }
        });

        return () => {
            unsubscribeProducts();
            unsubscribeSellerOrders();
            unsubscribeCategories();
            unsubscribeAuth();
            unsubscribeUserOrders();
            unsubscribeUserReviews();
            unsubscribeWishlist();
        };
    }, []);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentProductPage(1);
    }, [searchQuery, selectedCategory, sortOrder]);

    const categoryNamesForFilter = useMemo(() => ['All', ...categories.map(c => c.name).sort((a,b) => a.localeCompare(b))], [categories]);
    
    // Calculate sold counts for "Best Selling" sort
    const soldCounts = useMemo(() => {
        const counts: { [key: string]: number } = {};
        orders.forEach(order => {
            // Include items from all valid orders
            if (order.status !== 'Cancelled') {
                order.items.forEach(item => {
                    counts[item.productId] = (counts[item.productId] || 0) + item.quantity;
                });
            }
        });
        return counts;
    }, [orders]);

    const navigate = (page: Page) => {
        if (page === 'sellerDashboard' && currentUser?.role !== 'seller') {
            setCurrentPage('login');
            return;
        }
        if (page === 'sellerDashboard') {
            setSellerTab('dashboard'); // Reset to default tab
        }
        window.scrollTo(0, 0);
        setCurrentPage(page);
    };
    
    const handleLogin = async (email: string, pass: string): Promise<void> => {
        await loginUser(email, pass);
    };

     useEffect(() => {
        if (!loading && currentUser) {
            if (currentPage === 'login' || currentPage === 'register') {
                if (currentUser.role === 'seller') {
                    navigate('sellerDashboard');
                } else {
                    navigate('profile');
                }
            }
        }
     }, [currentUser, loading, currentPage]);
    
    const handleRegister = async (email: string, pass: string, fullName: string, phoneNumber: string): Promise<void> => {
        await registerUser(email, pass, fullName, phoneNumber);
        alert('Registration successful! Please log in.');
        navigate('login');
    };


    const handleLogout = async () => {
        await logoutUser();
        setCurrentPage('home');
    };
    
    const handleUpdateProfile = async (data: Partial<User>): Promise<void> => {
        if (!currentUser) throw new Error("User not logged in");
        await updateUserProfile(currentUser.id, data);
        setCurrentUser(prevUser => prevUser ? { ...prevUser, ...data } : null);
        alert('Profile updated successfully!');
    };

    const handleUpdatePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
        await updateUserPassword(currentPassword, newPassword);
        alert('Password updated successfully!');
    };

    const handleViewProduct = (product: Product) => {
        setSelectedProduct(product);
        navigate('productDetail');
    };

    const addToCart = (product: Product, quantity: number = 1) => {
        const existingItem = cart.find(item => item.product.id === product.id);
        const currentQuantityInCart = existingItem ? existingItem.quantity : 0;

        if (product.stock < currentQuantityInCart + quantity) {
            alert(`Sorry, only ${product.stock} items are available.`);
            return;
        }

        setCart(prevCart => {
            if (existingItem) {
                return prevCart.map(item =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                );
            }
            return [...prevCart, { product, quantity }];
        });
        alert(`${product.name} added to cart!`);
    };

    const updateCartQuantity = (productId: string, quantity: number) => {
        const itemInCart = cart.find(item => item.product.id === productId);
        if (itemInCart && quantity > itemInCart.product.stock) {
            alert(`Sorry, only ${itemInCart.product.stock} items are available.`);
            setCart(prevCart => prevCart.map(item => 
                item.product.id === productId ? { ...item, quantity: itemInCart.product.stock } : item
            ));
            return;
        }

        setCart(prevCart => {
            if (quantity <= 0) {
                return prevCart.filter(item => item.product.id !== productId);
            }
            return prevCart.map(item =>
                item.product.id === productId ? { ...item, quantity } : item
            );
        });
    };
    
    const handleCartQuantityChange = (product: Product, newQuantity: number) => {
        const quantity = Math.max(0, Math.min(newQuantity, product.stock));
        
        if (newQuantity > product.stock) {
            alert(`Sorry, only ${product.stock} items are available.`);
        }

        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.product.id === product.id);
            
            if (quantity <= 0) {
                if (existingItem) {
                    return prevCart.filter(item => item.product.id !== product.id);
                }
                return prevCart; 
            }

            if (existingItem) {
                return prevCart.map(item =>
                    item.product.id === product.id ? { ...item, quantity } : item
                );
            } else {
                return [...prevCart, { product, quantity }];
            }
        });
    };
    
    const handleCloseConfirmation = () => {
        setConfirmation(null);
    };

    const removeFromCart = (productId: string) => {
        const itemToRemove = cart.find(item => item.product.id === productId);
        if (!itemToRemove) return;
    
        setConfirmation({
            title: 'Remove from Cart',
            message: `Are you sure you want to remove "${itemToRemove.product.name}" from your cart?`,
            onConfirm: () => {
                setCart(prevCart => prevCart.filter(item => item.product.id !== productId));
            }
        });
    };

    const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);

    const handleSaveProduct = async (product: Product) => {
        if (product.id && products.some(p => p.id === product.id)) {
            await updateProductService(product);
        } else {
            const { id, ...productData } = product;
            await addProductService(productData);
        }
    };

    const handleCheckoutClick = () => {
        if (!currentUser) {
            alert("Please log in to place an order.");
            navigate('login');
            return;
        }
        setShowDeliveryModal(true);
    };

    const handleFinalizeOrder = async (shippingAddress: ShippingAddress, saveToProfile: boolean) => {
        if (!currentUser) return;

        // 1. Verify stock availability again
        for (const item of cart) {
            const freshProduct = await getProductById(item.product.id);
            if (!freshProduct || item.quantity > freshProduct.stock) {
                setShowDeliveryModal(false);
                alert(`Cannot complete order. Not enough stock for ${item.product.name}. Please update your cart.`);
                return;
            }
        }

        // 2. Save Address to Profile if requested (New Logic for Multiple Addresses)
        if (saveToProfile) {
            try {
                // If it's a new address (no ID) or we just want to save it as a new entry
                await addUserAddress(currentUser.id, {
                    fullName: shippingAddress.fullName,
                    phoneNumber: shippingAddress.phoneNumber,
                    street: shippingAddress.street,
                    landmark: shippingAddress.landmark,
                    city: shippingAddress.city,
                    state: shippingAddress.state,
                    zipCode: shippingAddress.zipCode
                });
            } catch (error) {
                console.error("Failed to save address to profile:", error);
                // Continue with order placement even if saving address fails
            }
        }

        // 3. Place Order
        await addOrderService(cart, cartTotal, currentUser.id, shippingAddress);
        
        setShowDeliveryModal(false);
        setCart([]);

        alert('Thank you for your order! Your items are on their way.');
        navigate('home');
    };
    
    const handleDeleteProduct = (productId: string) => {
        const productToDelete = products.find(p => p.id === productId);
        if (!productToDelete) return;

        setConfirmation({
            title: 'Delete Product',
            message: `Are you sure you want to permanently delete "${productToDelete.name}"? This action cannot be undone.`,
            onConfirm: async () => {
                await deleteProductService(productId);
            }
        });
    };

    const handleSaveCategory = async (categoryData: { id?: string; name: string }) => {
        try {
            if (categoryData.id) { // Update
                const oldCategory = categories.find(c => c.id === categoryData.id);
                if (!oldCategory || oldCategory.name.toLowerCase() === categoryData.name.toLowerCase()) return;
                
                await updateCategoryService({ id: categoryData.id, name: categoryData.name }, products);

            } else { // Add
                await addCategoryService(categoryData.name);
            }
        } catch (error) {
            if (error instanceof Error) {
                alert(error.message);
            }
        }
    };

    const handleDeleteCategory = (categoryId: string) => {
        const categoryToDelete = categories.find(c => c.id === categoryId);
        if (!categoryToDelete) return;

        const isCategoryInUse = products.some(p => p.category === categoryToDelete.name);
        if (isCategoryInUse) {
            alert('Cannot delete category as it is in use. Please re-assign products to another category first.');
            return;
        }
        
        setConfirmation({
            title: 'Delete Category',
            message: `Are you sure you want to delete the category "${categoryToDelete.name}"? This action cannot be undone.`,
            onConfirm: () => {
                deleteCategoryService(categoryId);
            }
        });
    };
    
    const handleToggleWishlist = (productId: string) => {
        if (!currentUser) {
            navigate('login');
            return;
        }
        toggleWishlistItem(currentUser.id, productId);
    };

    const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
        try {
            await updateOrderStatus(orderId, status);
        } catch (error) {
            console.error("Failed to update order status:", error);
            alert("Could not update the order status. Please try again.");
        }
    };

    const handlePageChange = (newPage: number) => {
        setCurrentProductPage(newPage);
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
    };

    const filteredProducts = useMemo(() => {
        let filtered = [...products];

        // Filter by category
        if (selectedCategory !== 'All') {
            filtered = filtered.filter(p => p.category === selectedCategory);
        }

        // Filter by search query
        if (searchQuery) {
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                product.description.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        
        // Sort
        switch (sortOrder) {
            case 'best-selling':
                filtered.sort((a, b) => (soldCounts[b.id] || 0) - (soldCounts[a.id] || 0));
                break;
            case 'price-asc':
                filtered.sort((a, b) => a.price - b.price);
                break;
            case 'price-desc':
                filtered.sort((a, b) => b.price - a.price);
                break;
            case 'name-asc':
                filtered.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'name-desc':
                filtered.sort((a, b) => b.name.localeCompare(a.name));
                break;
            default:
                break;
        }

        return filtered;
    }, [products, searchQuery, sortOrder, selectedCategory, soldCounts]);

    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
    
    const displayedProducts = useMemo(() => {
        const startIndex = (currentProductPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        return filteredProducts.slice(startIndex, endIndex);
    }, [filteredProducts, currentProductPage]);


    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-background"><h1 className="text-2xl font-serif text-primary">Glamour AI</h1></div>
    }

    const renderContent = () => {
        switch (currentPage) {
            case 'login':
                return <Login onLogin={handleLogin} onNavigateToRegister={() => navigate('register')} />;
            case 'register':
                return <Register onRegister={handleRegister} onNavigateToLogin={() => navigate('login')} />;
            case 'profile':
                if (!currentUser) {
                    navigate('login');
                    return null; 
                }
                return <UserProfile 
                            currentUser={currentUser} 
                            onLogout={handleLogout} 
                            orders={userOrders} 
                            onUpdateProfile={handleUpdateProfile}
                            onUpdatePassword={handleUpdatePassword}
                            userReviews={userReviews}
                            products={products}
                            onViewProduct={handleViewProduct}
                            wishlist={wishlist}
                            onToggleWishlist={handleToggleWishlist}
                        />;
            case 'productDetail':
                if (!selectedProduct) {
                    return <div className="text-center p-8">Product not found. <button onClick={() => navigate('home')} className="text-primary hover:underline">Go back</button></div>;
                }
                return <ProductDetail
                            product={selectedProduct}
                            onAddToCart={addToCart}
                            onBack={() => navigate('home')}
                            currentUser={currentUser}
                            userOrders={userOrders}
                            isInWishlist={wishlist.includes(selectedProduct.id)}
                            onToggleWishlist={handleToggleWishlist}
                        />;
            case 'cart':
                return (
                    <div className="container mx-auto px-4 py-12">
                        <h1 className="text-3xl font-serif text-text-dark mb-8">Your Shopping Cart</h1>
                        {cart.length === 0 ? (
                            <div className="text-center py-16 bg-secondary rounded-lg">
                                <p className="text-text-light mb-4">Your cart is empty.</p>
                                <button onClick={() => navigate('home')} className="bg-primary text-white font-bold py-2 px-6 rounded-full hover:bg-opacity-80 transition">
                                    Continue Shopping
                                </button>
                            </div>
                        ) : (
                            <div className="grid lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-4">
                                    {cart.map(item => (
                                        <div key={item.product.id} className="flex items-center justify-between bg-white p-4 rounded-lg shadow-sm">
                                            <div className="flex items-center space-x-4">
                                                <ImageWithFallback 
                                                    src={item.product.imageUrl} 
                                                    alt={item.product.name} 
                                                    className="w-20 h-20 object-cover rounded-md"
                                                />
                                                <div>
                                                    <p className="font-semibold text-text-dark">{item.product.name}</p>
                                                    <p className="text-sm text-text-light">{item.product.price.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-4">
                                                <input
                                                    type="number"
                                                    value={item.quantity}
                                                    onChange={(e) => updateCartQuantity(item.product.id, parseInt(e.target.value))}
                                                    className="w-16 p-1 border rounded-md text-center"
                                                    min="1"
                                                    max={item.product.stock}
                                                />
                                                <button onClick={() => removeFromCart(item.product.id)} className="text-red-500 hover:text-red-700">
                                                    <ion-icon name="trash-outline" class="text-xl"></ion-icon>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="bg-secondary p-6 rounded-lg shadow-md h-fit">
                                    <h2 className="text-xl font-bold text-text-dark mb-4">Order Summary</h2>
                                    <div className="flex justify-between mb-2">
                                        <span className="text-text-light">Subtotal</span>
                                        <span className="text-text-dark font-semibold">{cartTotal.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</span>
                                    </div>
                                    <div className="flex justify-between mb-4">
                                        <span className="text-text-light">Shipping</span>
                                        <span className="text-text-dark font-semibold">FREE</span>
                                    </div>
                                    <div className="border-t border-primary pt-4 flex justify-between font-bold text-lg">
                                        <span className="text-text-dark">Total</span>
                                        <span className="text-text-dark">{cartTotal.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</span>
                                    </div>
                                    <button onClick={handleCheckoutClick} className="w-full mt-6 bg-primary text-white font-bold py-3 rounded-full hover:bg-opacity-80 transition">
                                        Proceed to Checkout
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                );
            case 'faq':
                return <FAQ />;
            case 'sellerDashboard':
                 const renderSellerContent = () => {
                    switch (sellerTab) {
                        case 'inventory':
                            return (
                                <SellerInventoryView
                                    products={products}
                                    categories={categories}
                                    onSaveProduct={handleSaveProduct}
                                    onDeleteProduct={handleDeleteProduct}
                                    orders={orders}
                                />
                            );
                        case 'orders':
                            return <SellerOrdersView orders={orders} onUpdateStatus={handleUpdateOrderStatus} />;
                        case 'categories':
                            return (
                                <SellerCategoriesView
                                    categories={categories}
                                    products={products}
                                    onSaveCategory={handleSaveCategory}
                                    onDeleteCategory={handleDeleteCategory}
                                />
                            );
                        case 'profile':
                             if (!currentUser) return null;
                            return <UserProfile 
                                        currentUser={currentUser} 
                                        onLogout={handleLogout} 
                                        onUpdateProfile={handleUpdateProfile}
                                        onUpdatePassword={handleUpdatePassword}
                                    />;
                        case 'dashboard':
                        default:
                            return <SellerDashboardView orders={orders} />;
                    }
                };

                 return (
                    <div className="bg-secondary/20 min-h-[calc(100vh-80px)] pb-16 md:pb-0">
                        <div className="container mx-auto px-4 py-8">
                            <div className="md:flex md:space-x-8">
                                <aside className="hidden md:block md:w-60 flex-shrink-0">
                                    <SellerSideBar currentTab={sellerTab} setTab={setSellerTab} currentUser={currentUser} />
                                </aside>
                                <main className="flex-grow">
                                    {renderSellerContent()}
                                </main>
                            </div>
                        </div>
                        <SellerBottomNavBar currentTab={sellerTab} setTab={setSellerTab} />
                    </div>
                );
            case 'home':
            default:
                return (
                    <>
                        <div className="relative bg-secondary text-center py-20 md:py-24">
                            <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{backgroundImage: "url('https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=1600')"}}></div>
                            <div className="relative container mx-auto px-4">
                                <h1 className="text-5xl md:text-6xl font-serif text-text-dark mb-4">Discover Your Radiance</h1>
                                <p className="text-lg text-text-light max-w-2xl mx-auto mb-8">Hand-crafted cosmetics made with the finest ingredients to bring out your natural beauty.</p>
                                <div className="max-w-xl mx-auto mb-8">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Search for products by name or keyword..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full py-3 px-5 pr-12 text-lg rounded-full border-2 border-primary/50 bg-background/80 focus:border-primary focus:ring-primary focus:outline-none transition"
                                            aria-label="Search products"
                                        />
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-4 text-text-light text-2xl pointer-events-none">
                                            <ion-icon name="search-outline"></ion-icon>
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })} className="bg-primary text-white font-bold py-3 px-8 rounded-full hover:bg-opacity-80 transition duration-300 transform hover:scale-105 shadow-lg">
                                    Browse Collection
                                </button>
                            </div>
                        </div>
                        <div id="products" className="container mx-auto px-4 py-16">
                            <h2 className="text-3xl font-serif text-center text-text-dark mb-4">Our Collection</h2>

                             <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-4 mb-10 flex-wrap">
                                <div className="flex flex-wrap justify-center gap-2">
                                    {categoryNamesForFilter.map(category => (
                                        <button 
                                            key={category}
                                            onClick={() => setSelectedCategory(category)}
                                            className={`px-4 py-2 text-sm font-semibold rounded-full transition ${selectedCategory === category ? 'bg-primary text-white' : 'bg-white text-text-dark hover:bg-secondary'}`}
                                        >
                                            {category}
                                        </button>
                                    ))}
                                </div>

                                <div className="w-full sm:w-64">
                                    <FloatingLabelSelect
                                        id="homeSort"
                                        label="Sort by"
                                        value={sortOrder} 
                                        onChange={e => setSortOrder(e.target.value)}
                                    >
                                        <option value="best-selling">Best Selling</option>
                                        <option value="price-asc">Price: Low to High</option>
                                        <option value="price-desc">Price: High to Low</option>
                                        <option value="name-asc">Name: A-Z</option>
                                        <option value="name-desc">Name: Z-A</option>
                                    </FloatingLabelSelect>
                                </div>
                            </div>

                            {displayedProducts.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                        {displayedProducts.map(product => (
                                            <ProductCard 
                                                key={product.id} 
                                                product={product} 
                                                onViewProduct={handleViewProduct}
                                                cartItem={cart.find(item => item.product.id === product.id)}
                                                onQuantityChange={handleCartQuantityChange}
                                                currentUser={currentUser}
                                                isInWishlist={wishlist.includes(product.id)}
                                                onToggleWishlist={handleToggleWishlist}
                                            />
                                        ))}
                                    </div>
                                    
                                    {/* Pagination Controls */}
                                    {totalPages > 1 && (
                                        <div className="flex justify-center mt-12 gap-2">
                                            <button
                                                onClick={() => handlePageChange(Math.max(1, currentProductPage - 1))}
                                                disabled={currentProductPage === 1}
                                                className="px-4 py-2 border border-gray-300 rounded-md text-text-dark bg-white hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition"
                                                aria-label="Previous Page"
                                            >
                                                &laquo; Prev
                                            </button>
                                            
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                                <button
                                                    key={page}
                                                    onClick={() => handlePageChange(page)}
                                                    className={`px-4 py-2 border rounded-md transition ${currentProductPage === page ? 'bg-primary text-white border-primary' : 'bg-white text-text-dark border-gray-300 hover:bg-secondary'}`}
                                                >
                                                    {page}
                                                </button>
                                            ))}
                                            
                                            <button
                                                onClick={() => handlePageChange(Math.min(totalPages, currentProductPage + 1))}
                                                disabled={currentProductPage === totalPages}
                                                className="px-4 py-2 border border-gray-300 rounded-md text-text-dark bg-white hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition"
                                                aria-label="Next Page"
                                            >
                                                Next &raquo;
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="text-center py-16 bg-secondary rounded-lg">
                                    <p className="text-text-light text-lg mb-4">No products found matching your search and filters.</p>
                                    <button onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }} className="bg-primary text-white font-bold py-2 px-6 rounded-full hover:bg-opacity-80 transition">
                                        Clear Filters & View All
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                );
        }
    };

    return (
        <div className="min-h-screen bg-background font-sans flex flex-col">
            <Header 
                navigate={navigate} 
                cartItemCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
                currentUser={currentUser}
                handleLogout={handleLogout}
                wishlistItemCount={wishlist.length}
            />
            <main className="flex-grow">
                {renderContent()}
            </main>
            {currentPage !== 'sellerDashboard' && <Footer navigate={navigate} />}
            <BottomNavBar 
                navigate={navigate} 
                currentPage={currentPage}
                cartItemCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
                currentUser={currentUser}
            />
            {/* Scroll to Top Component */}
            <ScrollToTop />
            
            {confirmation && (
                <ConfirmationModal
                    isOpen={!!confirmation}
                    title={confirmation.title}
                    message={confirmation.message}
                    onClose={handleCloseConfirmation}
                    onConfirm={confirmation.onConfirm}
                />
            )}
            {showDeliveryModal && currentUser && (
                <DeliveryDetailsModal 
                    currentUser={currentUser}
                    onClose={() => setShowDeliveryModal(false)}
                    onConfirm={handleFinalizeOrder}
                />
            )}
        </div>
    );
};

export default App;
