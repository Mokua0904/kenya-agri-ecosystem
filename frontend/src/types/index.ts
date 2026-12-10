// Schema-exact TypeScript types for MkulimaTrade
// Mirrors the database schema exactly — ensures frontend and backend are in sync.

export type UserRole = 'farmer' | 'buyer' | 'seller' | 'importer';

// Matches backend OrderStatus Enum
export type OrderStatus = 
  | 'PENDING' 
  | 'CONFIRMED' 
  | 'PROCESSING' 
  | 'SHIPPED' 
  | 'OUT_FOR_DELIVERY' 
  | 'DELIVERED' 
  | 'CANCELLED';

// Matches backend PaymentStatus Enum
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

// Matches backend ProductType Enum
export type ProductType = 'PRODUCE' | 'INPUT';

export interface User {
  user_id: number;
  full_name: string;
  phone_number: string;
  email?: string;
  role: UserRole;
  is_verified: boolean;
  created_at: string;
  
  // MkulimaTrade Profile Fields
  country?: string;
  tax_id?: string;            // KRA PIN or Importer Tax ID
  location?: string;          // computed from default address
  farm_size?: string;
  crop_type?: string;
  business_name?: string;
  business_type?: string;
  preferred_language?: string;
  addresses?: Address[];
}

export interface Address {
  address_id: number;
  user_id: number;
  address_type: string;       // 'farm' | 'warehouse' | 'business'
  street_address: string;
  town_city: string;          // Updated for Kenya
  county: string;             // Updated for Kenya
  postal_code: string;        // Updated for Kenya
  is_default: boolean;
}

export interface Category {
  category_id: number;
  name: string;
  parent_category_id?: number;
  children?: Category[];
}

export interface Product {
  product_id: number;
  seller_id: number;
  category_id: number;
  type: ProductType;
  name: string;
  description?: string;
  price_per_unit: number;
  currency: string;           // e.g., 'KES'
  unit_of_measure: string;    // 'kg' | 'ton' | 'litre'
  stock_quantity: number;
  
  // B2B / Export Fields
  min_order_quantity: number; // Bulk buying requirement
  is_organic: boolean;        // Chemical-free certification
  export_ready: boolean;      // International shipping ready
  certifications?: string;    // e.g., Global GAP
  
  harvest_date?: string;
  shelf_life_days?: number;
  farming_method?: string;
  created_at: string;
  is_active: boolean;
  
  // Joined / computed fields
  seller?: Partial<User>;
  category?: Category;
  average_rating?: number;
  review_count?: number;
}

export interface CartItem {
  cart_item_id: number;
  buyer_id: number;
  product_id: number;
  quantity: number;
  added_at: string;
  product?: Product;
}

export interface Order {
  order_id: number;
  buyer_id: number;
  total_amount: number;
  shipping_address_id: number;
  current_status: OrderStatus;
  created_at: string;
  items?: OrderItem[];
  payment?: Payment;
  status_history?: OrderStatusHistory[];
}

export interface OrderItem {
  order_item_id: number;
  order_id: number;
  product_id: number;
  seller_id: number;
  quantity: number;
  price_at_purchase: number;
  product?: Product;
}

export interface Payment {
  payment_id: number;
  order_id: number;
  transaction_id?: string;
  amount: number;
  payment_method?: string;
  status: PaymentStatus;
  created_at: string;
}

export interface Review {
  review_id: number;
  product_id: number;
  reviewer_id: number;
  rating: number;
  comment?: string;
  created_at: string;
  reviewer?: Partial<User>;
}

export interface OrderStatusHistory {
  history_id: number;
  order_id: number;
  status: OrderStatus;
  updated_by?: number;
  comments?: string;
  created_at: string;
}

export type AddressCreate = Omit<Address, 'address_id'>;
export type AddressUpdate = Partial<AddressCreate>;

export interface CreateReviewPayload {
  product_id: number;
  reviewer_id: number;
  rating: number;
  comment?: string;
  reviewer_name?: string;
}

export interface FarmerAnalytics {
  revenue: number;
  total_sales: number;
  top_products: { name: string; sold: number }[];
  low_stock_alerts: { product_id: number; name: string; stock: number }[];
}