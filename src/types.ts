export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  rating: number;
  reviewsCount: number;
  category: string;
  image: string;
  variants?: string[]; // e.g. Color option or Size option
  features: string[];
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: string;
}

export interface MixpanelEvent {
  id: string;
  name: string;
  properties: Record<string, any>;
  timestamp: string; // ISO String or Local string
  isSimulated: boolean;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  customerInfo: CustomerInfo;
  timestamp: string;
  status: 'Pending' | 'Shipped' | 'Completed';
}

export interface CouponCode {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
}
