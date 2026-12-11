const BASE_URL = import.meta.env.VITE_API_URL || 'https://kenya-agri-ecosystem.onrender.com';

// ── Helpers ────────────────────────────────────────────────────────
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(
      Array.isArray(err.detail)
        ? err.detail.map((d: { msg: string }) => d.msg).join(", ")
        : err.detail ?? "Request failed"
    );
  }
  return res.json() as Promise<T>;
}

// ── Auth ───────────────────────────────────────────────────────────
export interface VerifyOtpResponse {
    access_token: string;
    token_type: string;
    is_new_user: boolean;
    user_id: number;
    role: string;
    full_name: string;
}

export const authApi = {
    sendOtp: async (phone: string): Promise<void> => {
        const res = await fetch(`${BASE_URL}/api/auth/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone }),
        });
        await handleResponse<string>(res);
    },

    verifyOtp: async (
        phone: string,
        otp: string,
        full_name?: string,
        role?: string
    ): Promise<VerifyOtpResponse> => {
        const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, otp, full_name, role }),
        });
        return handleResponse<VerifyOtpResponse>(res);
    },
};

// ── Auth Headers ───────────────────────────────────────────────────
function getToken(): string | null {
    return localStorage.getItem('km_token');
}

function authHeaders(customToken?: string): Record<string, string> {
    const token = customToken || getToken();
    return {
        'Content-Type': 'application/json',
        ...(token ? { authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {}),
    };
}

// ── Products ───────────────────────────────────────────────────────
import type { Address, AddressCreate, AddressUpdate, Review, CreateReviewPayload, FarmerAnalytics } from '../types';

export type ApiProductType = 'PRODUCE' | 'INPUT';

export interface ApiProduct {
    product_id: number;
    product_uuid: string;
    seller_id: number;
    category_id: number;
    type: ApiProductType;
    name: string;
    description?: string;
    price_per_unit: string;
    currency: string;
    unit_of_measure: string;
    stock_quantity: string;
    
    // B2B / Export Fields
    min_order_quantity: string;
    is_organic: boolean;
    export_ready: boolean;
    certifications?: string;
    
    harvest_date?: string;
    shelf_life_days?: number;
    farming_method?: string;
    image_url?: string;
    average_rating: number;
    review_count: number;
    created_at: string;
    is_active: boolean;
}

export interface ProductsResponse {
    total: number;
    page: number;
    limit: number;
    pages: number;
    items: ApiProduct[];
}

export interface ProductsQuery {
    skip?: number;
    limit?: number;
    q?: string;
    category_id?: number;
    min_price?: number;
    max_price?: number;
    min_rating?: number;
    sort_by?: 'newest' | 'price_asc' | 'price_desc';
}

export interface CreateProductPayload {
    name: string;
    category_id: number;
    type: ApiProductType;
    description?: string;
    price_per_unit: number;
    currency?: string;
    unit_of_measure: string;
    stock_quantity: number;
    min_order_quantity?: number;
    is_organic?: boolean;
    export_ready?: boolean;
    certifications?: string;
    harvest_date?: string;
    shelf_life_days?: number;
    farming_method?: string;
    image_url?: string;
    seller_id: number;
}

export interface UpdateProductPayload {
    name?: string;
    category_id?: number;
    type?: ApiProductType;
    description?: string;
    price_per_unit?: number;
    currency?: string;
    unit_of_measure?: string;
    stock_quantity?: number;
    min_order_quantity?: number;
    is_organic?: boolean;
    export_ready?: boolean;
    certifications?: string;
    harvest_date?: string;
    shelf_life_days?: number;
    farming_method?: string;
    image_url?: string;
    is_active?: boolean;
}

export const productsApi = {
    list: async (query: ProductsQuery = {}): Promise<ProductsResponse> => {
        const params = new URLSearchParams();
        if (query.skip !== undefined) params.set('skip', String(query.skip));
        if (query.limit !== undefined) params.set('limit', String(query.limit));
        if (query.q) params.set('q', query.q);
        if (query.category_id) params.set('category_id', String(query.category_id));
        if (query.min_price !== undefined) params.set('min_price', String(query.min_price));
        if (query.max_price !== undefined) params.set('max_price', String(query.max_price));
        if (query.min_rating !== undefined) params.set('min_rating', String(query.min_rating));
        if (query.sort_by) params.set('sort_by', query.sort_by);

        const res = await fetch(`${BASE_URL}/api/v1/products/?${params}`);
        return handleResponse<ProductsResponse>(res);
    },

    get: async (product_id: number): Promise<ApiProduct> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/${product_id}`);
        return handleResponse<ApiProduct>(res);
    },

    getByUuid: async (uuid: string): Promise<ApiProduct> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/uuid/${uuid}`);
        return handleResponse<ApiProduct>(res);
    },

    create: async (payload: CreateProductPayload): Promise<ApiProduct> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<ApiProduct>(res);
    },

    update: async (product_id: number, payload: UpdateProductPayload): Promise<ApiProduct> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/${product_id}`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<ApiProduct>(res);
    },

    delete: async (product_id: number): Promise<void> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/${product_id}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });
        await handleResponse<string>(res);
    },

    processImage: async (file: File): Promise<string> => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${BASE_URL}/api/v1/products/process-image`, {
            method: 'POST',
            body: formData,
        });
        const data = await handleResponse<{ image_data: string }>(res);
        return data.image_data;
    },

    getCategories: async (): Promise<{ category_id: number; name: string; parent_category_id?: number }[]> => {
        const res = await fetch(`${BASE_URL}/api/v1/products/categories`);
        return handleResponse<{ category_id: number; name: string; parent_category_id?: number }[]>(res);
    },
};

// ── Orders ─────────────────────────────────────────────────────────
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
export interface OrderItem {
    product_id: number;
    quantity: string;
    order_item_id: number;
    seller_id: number;
    price_at_purchase: string;
    product: ApiProduct;
}

export interface OrderStatusHistory {
    status: OrderStatus;
    comments: string;
    history_id: number;
    updated_by: number;
    created_at: string;
}

export interface OrderPayment {
    transaction_id: string;
    amount: string;
    payment_method: string;
    status: PaymentStatus;
    payment_id: number;
    created_at: string;
}

export interface ApiOrder {
    buyer_id: number;
    shipping_address_id: number;
    order_id: number;
    order_uuid: string;
    total_amount: string;
    current_status: OrderStatus;
    created_at: string;
    items: OrderItem[];
    status_history: OrderStatusHistory[];
    payment: OrderPayment;
}

export interface CreateOrderItemPayload {
    product_id: number;
    quantity: number;
}

export interface CreateOrderPayload {
    buyer_id: number;
    shipping_address_id: number;
    items: CreateOrderItemPayload[];
}

export const ordersApi = {
    create: async (payload: CreateOrderPayload): Promise<ApiOrder> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<ApiOrder>(res);
    },

    get: async (order_id: number): Promise<ApiOrder> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/${order_id}`, {
            headers: authHeaders(),
        });
        return handleResponse<ApiOrder>(res);
    },

    getByUuid: async (order_uuid: string): Promise<ApiOrder> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/uuid/${order_uuid}`, {
            headers: authHeaders(),
        });
        return handleResponse<ApiOrder>(res);
    },

    listByBuyer: async (buyer_id: number): Promise<ApiOrder[]> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/buyer/${buyer_id}`, {
            headers: authHeaders(),
        });
        return handleResponse<ApiOrder[]>(res);
    },

    listBySeller: async (seller_id: number): Promise<ApiOrder[]> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/seller/${seller_id}`, {
            headers: authHeaders(),
        });
        return handleResponse<ApiOrder[]>(res);
    },

    updateStatus: async (order_id: number, status: OrderStatus): Promise<ApiOrder> => {
        const res = await fetch(
            `${BASE_URL}/api/v1/orders/${order_id}/status?status=${status}`,
            {
                method: 'PATCH',
                headers: authHeaders(),
            }
        );
        return handleResponse<ApiOrder>(res);
    },

    delete: async (order_id: number): Promise<void> => {
        const res = await fetch(`${BASE_URL}/api/v1/orders/${order_id}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });
        await handleResponse<string>(res);
    },

    checkout: async (shipping_address_id: number): Promise<ApiOrder> => {
        const res = await fetch(
            `${BASE_URL}/api/v1/orders/checkout?shipping_address_id=${shipping_address_id}`,
            {
                method: 'POST',
                headers: authHeaders(),
            }
        );
        return handleResponse<ApiOrder>(res);
    },
};

// ── Order Helpers ──────────────────────────────────────────────────
export function parseOrderAmount(amount: string): number {
    return parseFloat(amount) || 0;
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
    PENDING:          'Pending',
    CONFIRMED:        'Confirmed',
    PROCESSING:       'Processing',
    SHIPPED:          'Shipped',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    DELIVERED:        'Delivered',
    CANCELLED:        'Cancelled',
};

// ─── Address API ───────────────────────────────────────────────
export const addressAPI = {
  getUserAddresses: async (userId: number): Promise<Address[]> => {
    const response = await fetch(`${BASE_URL}/api/v1/addresses/user/${userId}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error("Failed to fetch addresses");
    return response.json();
  },

  createAddress: async (data: AddressCreate): Promise<Address> => {
    const response = await fetch(`${BASE_URL}/api/v1/addresses/`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to create address");
    return response.json();
  },

  updateAddress: async (addressId: number, data: AddressUpdate): Promise<Address> => {
    const response = await fetch(`${BASE_URL}/api/v1/addresses/${addressId}`, {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to update address");
    return response.json();
  },

  deleteAddress: async (addressId: number): Promise<void> => {
    const response = await fetch(`${BASE_URL}/api/v1/addresses/${addressId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error("Failed to delete address");
  },
};

// ── Cart ───────────────────────────────────────────────────────────
export interface CartItem {
    cart_item_id: number;
    buyer_id: number;
    product_id: number;
    quantity: string;
    added_at: string;
    product: ApiProduct;
}

export interface AddToCartPayload {
    product_id: number;
    quantity: number;
    buyer_id: number;
}

export const cartApi = {
    getCart: async (buyer_id: number): Promise<CartItem[]> => {
        const res = await fetch(`${BASE_URL}/api/v1/cart/${buyer_id}`, {
            headers: authHeaders(),
        });
        return handleResponse<CartItem[]>(res);
    },

    addItem: async (payload: AddToCartPayload): Promise<CartItem> => {
        const res = await fetch(`${BASE_URL}/api/v1/cart/`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<CartItem>(res);
    },

    removeItem: async (cart_item_id: number): Promise<void> => {
        const res = await fetch(`${BASE_URL}/api/v1/cart/${cart_item_id}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });
        await handleResponse<string>(res);
    },
};

// ── Reviews ────────────────────────────────────────────────────────
export async function getProductReviews(productId: number): Promise<Review[]> {
  const res = await fetch(`${BASE_URL}/api/v1/reviews/product/${productId}`);
  return handleResponse<Review[]>(res);
}
 
export async function createReview(payload: CreateReviewPayload, token?: string): Promise<Review> {
  const res = await fetch(`${BASE_URL}/api/v1/reviews/`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return handleResponse<Review>(res);
}
 
// ── Analytics ──────────────────────────────────────────────────────
export async function getFarmerAnalytics(token: string): Promise<FarmerAnalytics> {
  const res = await fetch(`${BASE_URL}/api/v1/analytics/farmer/dashboard`, {
    headers: authHeaders(token),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Failed to fetch analytics");
  }
  const raw = await res.text();
  try {
    return JSON.parse(raw) as FarmerAnalytics;
  } catch {
    return { raw } as unknown as FarmerAnalytics;
  }
}

// ── Payments ───────────────────────────────────────────────────────
interface PaymentCaptureParams {
  order_id: number;
  transaction_id: string;
  payment_method: string;
}

interface PaymentCaptureResponse {
  message: string;
  order_id: number;
  transaction_id: string;
  status: string;
}

export const capturePayment = async (params: PaymentCaptureParams): Promise<PaymentCaptureResponse> => {
  const queryParams = new URLSearchParams({
    order_id: params.order_id.toString(),
    transaction_id: params.transaction_id,
    payment_method: params.payment_method,
  });

  const response = await fetch(`${BASE_URL}/api/v1/payments/capture?${queryParams}`, {
    method: 'POST',
    headers: authHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || 'Payment capture failed');
  }

  return response.json();
};

// ── Schemes (Kenyan Offline Fallback) ──────────────────────────────
export interface Scheme {
  id: string;
  name: string;
  description: string;
  category: string;
  benefits: string[];
  official_url: string;
  criteria: {
    min_farm_size: number;
    max_farm_size: number | null;
    crops: string[];
    states: string[];
  };
}

export const schemesApi = {
  list: async (category?: string): Promise<Scheme[]> => {
    try {
      const url = category && category.toLowerCase() !== 'all'
        ? `${BASE_URL}/api/v1/schemes?category=${encodeURIComponent(category)}`
        : `${BASE_URL}/api/v1/schemes`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API failed');
      return await handleResponse<Scheme[]>(res);
    } catch (e) {
      console.warn("Schemes API failed, falling back to static Kenyan offline backup.", e);
      
      const kenyanMockDb: Scheme[] = [
        {
          id: "afc-loans",
          name: "Agricultural Finance Corporation (AFC)",
          description: "Provides affordable credit facilities to farmers for land development, farm machinery, and production.",
          category: "Credit",
          benefits: [
            "Flexible repayment schedules aligned with harvest cycles.",
            "Financing for purchase of tractors and irrigation equipment.",
            "Competitive interest rates compared to commercial banks."
          ],
          official_url: "https://www.afc.co.ke/",
          criteria: { min_farm_size: 0.1, max_farm_size: null, crops: ["all"], states: ["all"] }
        },
        {
          id: "klip",
          name: "Kenya Livestock and Crop Insurance (KLIP)",
          description: "Index-based insurance to protect farmers against drought and excessive rainfall.",
          category: "Insurance",
          benefits: [
            "Payouts triggered automatically by satellite weather data.",
            "Protects against catastrophic losses due to climate change.",
            "Subsidized premiums for smallholder farmers."
          ],
          official_url: "https://kilimo.go.ke/kilimo-bora/",
          criteria: { min_farm_size: 0, max_farm_size: null, crops: ["Maize", "Livestock", "Wheat", "Beans"], states: ["all"] }
        },
        {
          id: "kalro-soil",
          name: "KALRO Soil Testing Services",
          description: "Scientific soil testing and fertilizer recommendations by the Kenya Agricultural and Livestock Research Organization.",
          category: "Soil",
          benefits: [
            "Accurate analysis of soil pH and essential nutrients.",
            "Customized fertilizer advice to prevent soil degradation.",
            "Increases yield while reducing unnecessary fertilizer costs."
          ],
          official_url: "https://www.kalro.org/",
          criteria: { min_farm_size: 0, max_farm_size: null, crops: ["all"], states: ["all"] }
        },
        {
          id: "m-farm",
          name: "M-Farm Digital Marketplace",
          description: "Connects farmers directly with buyers, providing real-time market prices.",
          category: "Marketplace",
          benefits: [
            "Eliminates middlemen by connecting farmers directly to bulk buyers.",
            "SMS and USSD based system (works on feature phones without internet).",
            "Provides daily price updates for major crops."
          ],
          official_url: "https://mfarm.co.ke/",
          criteria: { min_farm_size: 0, max_farm_size: null, crops: ["all"], states: ["all"] }
        },
        {
          id: "fertilizer-subsidy",
          name: "Kenya Fertilizer Subsidy Program",
          description: "Government initiative to provide subsidized fertilizer to farmers to lower production costs.",
          category: "Subsidies",
          benefits: [
            "Access to cheaper DAP and CAN fertilizers via the e-voucher system.",
            "Increased national food security and reduced cost of living.",
            "Available through NCPB depots."
          ],
          official_url: "https://www.kilimo.go.ke/",
          criteria: { min_farm_size: 0, max_farm_size: null, crops: ["all"], states: ["all"] }
        },
        {
          id: "nia-irrigation",
          name: "National Irrigation Authority (NIA)",
          description: "Focuses on developing irrigation infrastructure and extending micro-irrigation systems.",
          category: "Irrigation",
          benefits: [
            "Access to reliable water supply for year-round farming.",
            "Support for installing drip and sprinkler irrigation systems.",
            "Reduces reliance on rain-fed agriculture."
          ],
          official_url: "https://www.irrigation.go.ke/",
          criteria: { min_farm_size: 0.1, max_farm_size: null, crops: ["all"], states: ["all"] }
        }
      ];

      if (category && category.toLowerCase() !== 'all') {
        return kenyanMockDb.filter(s => s.category.toLowerCase() === category.toLowerCase());
      }
      return kenyanMockDb;
    }
  }
};