
export interface Review {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  rating: number; // 1 to 5
  text: string;
  date: string; // ISO string
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  stock: number;
  category: string;
  averageRating: number;
  reviewCount: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface ShippingAddress {
  fullName: string;
  phoneNumber: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Address extends ShippingAddress {
    id: string;
    isDefault?: boolean;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface Order {
  id: string;
  displayId: string;
  userId: string;
  items: OrderItem[];
  total: number;
  date: string;
  status: OrderStatus;
  shippingAddress?: ShippingAddress;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  whatsappNumber?: string;
  passwordHash: string;
  role: 'buyer' | 'seller';
  // Deprecated flat address fields, kept for backward compatibility if needed, 
  // but preferably we use the addresses array now.
  street?: string;
  landmark?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  
  addresses?: Address[];
}

export interface Category {
  id: string;
  name: string;
}


export type Page = 'home' | 'productDetail' | 'cart' | 'sellerDashboard' | 'login' | 'register' | 'profile' | 'faq';

export type SellerPage = 'dashboard' | 'inventory' | 'orders' | 'profile' | 'categories';