import { Product, CouponCode } from './types';

export const CATEGORIES = [
  'All',
  'Electronics',
  'Desk Setup',
  'Lifestyle',
  'Accessories'
];

export const PRODUCTS: Product[] = [
  {
    id: 'prod_1',
    name: 'AcousticMax Wireless Headphones',
    description: 'Active noise-canceling over-ear headphones with 40-hour battery life, spatial audio, and memory foam padding.',
    price: 249.99,
    rating: 4.8,
    reviewsCount: 124,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    variants: ['Space Gray', 'Alpine White', 'Sand Pink'],
    features: [
      'Hybrid Active Noise Cancellation (ANC)',
      'High-Res Wireless Audio Certified',
      'Up to 40 Hours Playback Time',
      'Ultra-Plush Custome Cushion Comfort'
    ],
    stock: 12
  },
  {
    id: 'prod_2',
    name: 'Tactile85 Mechanical Keyboard',
    description: 'An elegant 75% compact mechanical keyboard featuring hot-swappable tactile brown switches and seamless multi-device Bluetooth pairing.',
    price: 139.50,
    rating: 4.7,
    reviewsCount: 89,
    category: 'Desk Setup',
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80',
    variants: ['Classic Gray', 'Midnight Stealth'],
    features: [
      'Premium PBT Dye-Sublimated Keycaps',
      'Hot-Swappable Gateron Brown Switches',
      'Triple Connected: USB-C, 2.4GHz, and Bluetooth 5.1',
      'Dual OS Layout (macOS & Windows Support)'
    ],
    stock: 8
  },
  {
    id: 'prod_3',
    name: 'Merino Felt Desk Pad',
    description: 'A luxurious desk pad crafted from 100% natural merino wool felt to protect your workspace and provide precision tracking.',
    price: 49.00,
    rating: 4.6,
    reviewsCount: 215,
    category: 'Desk Setup',
    image: 'https://images.unsplash.com/photo-1632292224971-0d45778bd364?w=600&auto=format&fit=crop&q=80',
    variants: ['Medium Gray', 'Dark Charcoal', 'Soft Oatmeal'],
    features: [
      '100% Biodegradable Virgin Merino Wool Felt',
      'Non-slip Natural Rubber Backing',
      'Comfortable anti-static writing surface',
      'Stitched anti-frat margins'
    ],
    stock: 25
  },
  {
    id: 'prod_4',
    name: 'Luxe Grain Leather Wallet',
    description: 'A sleek, top-grain leather minimalist bi-fold card sleeve equipped with military-grade RFID shielding technology.',
    price: 65.00,
    rating: 4.9,
    reviewsCount: 310,
    category: 'Accessories',
    image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop&q=80',
    variants: ['Chestnut Brown', 'Obsidian Black', 'Tan Suede'],
    features: [
      'Holds up to 10 cards and folded bills',
      'Advanced RFID Blocking Shielding',
      'Full Grain Vegetable-Tanned Leather',
      'Ultra-thin pocket silhouette'
    ],
    stock: 18
  },
  {
    id: 'prod_5',
    name: 'HydroSense Smart Bottle',
    description: 'A vacuum-insulated stainless steel water bottle with a built-in UV-C water purification system and glow hydration alerts.',
    price: 79.99,
    rating: 4.5,
    reviewsCount: 64,
    category: 'Lifestyle',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80',
    variants: ['Ember Black', 'Glacier Teal'],
    features: [
      'Kills 99.9% of bacteria using built-in UV-C light',
      'Double-wall vacuum insulation keeps drinks cold for 24 hours',
      'Custom smart glow rings track daily hydration targets',
      'Rechargeable USB magnetic battery'
    ],
    stock: 10
  },
  {
    id: 'prod_6',
    name: 'NovaMag 3-in-1 Charging Stand',
    description: 'A magnetic floating charging dock for your smartphone, watch, and wireless earbud cases all in a minimalist modern format.',
    price: 95.00,
    rating: 4.7,
    reviewsCount: 142,
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=600&auto=format&fit=crop&q=80',
    variants: ['Alloy Silver', 'Carbon Black'],
    features: [
      '15W fast wireless alignment charger',
      'Solid heavy-duty aluminum construct base',
      'Angle-adjustable viewing joints',
      'Requires single USB-C cable setup'
    ],
    stock: 15
  }
];

export const COUPONS: CouponCode[] = [
  { code: 'ANALYTICS20', discountType: 'percentage', value: 20 },
  { code: 'SAVE10', discountType: 'percentage', value: 10 },
  { code: 'MIXPANEL15', discountType: 'fixed', value: 15 }
];
