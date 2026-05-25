import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ShoppingCart, SlidersHorizontal, Sliders, TrendingUp, Sparkles, RefreshCw, Layers } from 'lucide-react';
import { Product, CartItem, CouponCode } from './types';
import { PRODUCTS, CATEGORIES } from './data';
import { ProductCard } from './components/ProductCard';
import { ProductDetails } from './components/ProductDetails';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutWizard } from './components/CheckoutWizard';
import { EventDebugger } from './components/EventDebugger';
import { tracker } from './mixpanelService';

export default function App() {
  // Shopping Cart & Funnel States
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem('mixpanel_sandbox_cart');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);

  // Storefront Filter & Sort States
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  
  // Custom split view responsive states
  const [isDoublePane, setIsDoublePane] = useState(true);

  // Synchronize cart changes to local storage
  useEffect(() => {
    try {
      localStorage.setItem('mixpanel_sandbox_cart', JSON.stringify(cart));
    } catch (err) {
      console.warn('Failed to snapshot cart storage', err);
    }
  }, [cart]);

  // Page Load View Tracking
  useEffect(() => {
    tracker.track('Visited Storefront', {
      initial_cart_items_count: cart.reduce((acc, c) => acc + c.quantity, 0),
      viewport_aspect: window.innerWidth > window.innerHeight ? 'Landscape' : 'Portrait',
      is_dual_pane_active: isDoublePane,
    });
  }, []);

  // Filter Categories Callback
  const handleSelectCategory = (category: string) => {
    if (activeCategory === category) return;
    
    setActiveCategory(category);
    tracker.track('Filtered Products', {
      by_category: category,
      previous_category: activeCategory,
      active_search_filter: searchQuery ? 'Yes' : 'No',
    });
  };

  // Sort catalog products callback
  const handleSortChange = (order: string) => {
    setSortBy(order);
    tracker.track('Sorted Products', {
      sort_order_selected: order,
      active_category: activeCategory,
    });
  };

  // Handle live Searching
  const handleSearchKeyPress = (e: React.FormEvent) => {
    e.preventDefault();
    tracker.track('Searched Products', {
      search_term_query: searchQuery,
      results_found_count: filteredProducts.length,
      category_constraint: activeCategory,
    });
  };

  // Clear search filter helper
  const handleClearSearch = () => {
    setSearchQuery('');
    tracker.track('Cleared Product Search', {
      previous_query: searchQuery,
    });
  };

  // Cart operations
  const handleAddToCart = (product: Product, variant: string) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.product.id === product.id && item.selectedVariant === variant
      );

      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + 1,
        };
        return next;
      } else {
        return [...prev, { product, quantity: 1, selectedVariant: variant }];
      }
    });

    // Pulse the Cart Drawer after a minor delay for user reward
    setTimeout(() => {
      setIsCartOpen(true);
    }, 450);
  };

  const handleUpdateCartQty = (productId: string, variant: string, amount: number) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.product.id === productId && item.selectedVariant === variant
      );

      if (existingIdx === -1) return prev;

      const next = [...prev];
      const updatedQty = next[existingIdx].quantity + amount;

      if (updatedQty <= 0) {
        next.splice(existingIdx, 1);
      } else {
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: updatedQty,
        };
      }
      return next;
    });
  };

  const handleRemoveCartItem = (productId: string, variant: string) => {
    setCart((prev) => prev.filter(
      (item) => !(item.product.id === productId && item.selectedVariant === variant)
    ));
  };

  const handleClearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
    localStorage.removeItem('mixpanel_sandbox_cart');
  };

  // Filter and Sort Computing logic
  const filteredProducts = PRODUCTS.filter((product) => {
    const matchesCategory = activeCategory === 'All' || product.category === activeCategory;
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    // Featured (default)
    return parseFloat(a.id.replace('prod_', '')) - parseFloat(b.id.replace('prod_', ''));
  });

  const cartTotalQty = cart.reduce((acc, item) => acc + item.quantity, 0);

  const isRealActive = tracker.isRealActive();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased h-screen overflow-hidden text-slate-800">
      
      {/* Dynamic Navigation Header Panel */}
      <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between shrink-0 shadow-xs z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md shadow-blue-200">
            A
          </div>
          <div>
            <h1 className="font-extrabold text-sm md:text-base text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>Checkout Sandbox & Analytics Tester</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                E-Commerce
              </span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">
              Mock purchases designed exclusively to test real-time product tracking metrics
            </p>
          </div>
        </div>

        {/* Global Nav actions, cart indicators */}
        <div className="flex items-center gap-4">
          
          {/* Debug Pane toggle button for smaller viewports */}
          <button
            id="toggle-telemetry-panel-btn"
            onClick={() => {
              setIsDoublePane(!isDoublePane);
              tracker.track('Toggled Inspector View', {
                is_inspector_visible: !isDoublePane,
              });
            }}
            className={`text-xs px-3.5 py-2.5 rounded-xl font-medium border flex items-center gap-1.5 transition-all md:flex hidden ${
              isDoublePane
                ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Developer Telemetry Hub ({isDoublePane ? 'Visible' : 'Hidden'})</span>
          </button>

          {/* Checkout Shopping Cart summary button */}
          <button
            id="shopping-cart-nav-btn"
            onClick={() => {
              setIsCartOpen(true);
              tracker.track('Opened Cart Drawer', {
                cart_items_count: cartTotalQty,
                current_cart_value: cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
                origin: 'Header Navigation Button',
              });
            }}
            className="relative px-4 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl flex items-center gap-2.5 transition-all text-xs font-bold text-slate-700 shadow-xs active:scale-95"
          >
            <ShoppingCart className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Cart</span>
            {cartTotalQty > 0 ? (
              <motion.span
                id="shopping-cart-qty-pill"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                key={cartTotalQty}
                className="bg-blue-600 text-white px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center justify-center min-w-[18px]"
              >
                {cartTotalQty}
              </motion.span>
            ) : (
              <span className="text-slate-400 font-normal">Empty</span>
            )}
          </button>
        </div>
      </header>

      {/* Main split dashboard pane */}
      <div className="flex-grow flex overflow-hidden">
        
        {/* Left pane: The entire Storefront interface */}
        <main className="flex-grow flex flex-col overflow-y-auto p-4 md:p-6 bg-slate-50/60 lg:max-w-7xl lg:mx-auto w-full lg:px-8">
          
          {/* Welcome Campaign banner cards */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-5 md:p-6 text-white shadow-lg mb-6 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
            <div className="absolute inset-0 bg-white/5 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
            
            <div className="space-y-1 md:max-w-xl text-center md:text-left z-10">
              <span className="text-[10px] uppercase font-black tracking-widest text-blue-200 bg-white/10 px-2.5 py-1 rounded-full inline-block mb-1.5">
                Analytics Campaign Coupon Active
              </span>
              <h2 className="text-xl md:text-2xl font-black tracking-tight leading-tight">
                Try checkout to fire Completed Transactions
              </h2>
              <p className="text-xs text-blue-100 font-medium">
                Testing promo codes? Provide coupon code <span className="font-mono bg-white/10 px-1.5 py-0.5 rounded font-bold text-white">ANALYTICS20</span> inside your cart for an instant 20% discount!
              </p>
            </div>

            <div className="z-10 bg-white/10 backdrop-blur-md px-4 py-3 rounded-xl border border-white/10 max-w-xs text-center shrink-0">
              <span className="text-[9px] tracking-wider uppercase font-extrabold text-blue-200 block mb-0.5">Active Target API</span>
              <span className="font-mono text-xs font-bold block truncate">
                {isRealActive ? 'Real Mixpanel Enabled' : 'Integrated Simulator Active'}
              </span>
            </div>
          </div>

          {/* Filtering, Searching, catalog sorts row */}
          <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between mb-6 z-10">
            {/* Left side: Categories list */}
            <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  id={`category-filter-btn-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => handleSelectCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold tracking-tight transition-all ${
                    activeCategory === cat
                      ? 'bg-blue-50 text-blue-600 border border-blue-200 shadow-2xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Right side: Search field and sort dropdown */}
            <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto shrink-0">
              {/* Search Form */}
              <form onSubmit={handleSearchKeyPress} className="relative flex-grow sm:flex-grow-0">
                <input
                  type="text"
                  id="product-search-input"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-56 text-xs pl-9 pr-8 py-2 border border-slate-200 focus:outline-none focus:border-blue-500 rounded-xl bg-slate-50/50"
                />
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-2.5 top-2.5 text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-600 px-1.5 rounded transition-transform active:scale-90 font-bold"
                  >
                    ✕
                  </button>
                )}
              </form>

              {/* Sorting selectivity dropdown */}
              <div className="relative shrink-0 flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  id="product-sort-dropdown"
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="text-xs border border-slate-250 bg-white py-2 pl-2.5 pr-8 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
                >
                  <option value="featured">Featured Order</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Top Rated Stars</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active search filter notifications bar */}
          {(searchQuery || activeCategory !== 'All') && (
            <div className="mb-4 flex items-center justify-between text-xs bg-slate-100 px-4 py-2.5 rounded-xl border border-slate-200">
              <span className="text-slate-600 font-medium">
                Showing {sortedProducts.length} items filtering by:{' '}
                {activeCategory !== 'All' && (
                  <strong className="text-slate-900 bg-white/70 px-2 py-0.5 rounded border">
                    {activeCategory}
                  </strong>
                )}
                {searchQuery && (
                  <span className="ml-1.5 text-slate-900">
                    matching query "<strong>{searchQuery}</strong>"
                  </span>
                )}
              </span>
              <button
                id="reset-all-filters-btn"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All');
                  tracker.track('Reset Storefront Directory Filters', {
                    previous_category: activeCategory,
                    previous_query: searchQuery,
                  });
                }}
                className="text-blue-600 font-bold hover:underline"
              >
                Clear Filters
              </button>
            </div>
          )}

          {/* Core catalog listings grid wrapper */}
          {sortedProducts.length === 0 ? (
            <div className="p-16 text-center bg-white border border-slate-100 rounded-3xl shadow-xs">
              <p className="text-slate-400 text-sm mb-2 font-mono">No matching products found</p>
              <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
                Try clearing search tags or switching categories to browse alternative segments on-screen.
              </p>
              <button
                id="unmatched-reset-btn"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All');
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-20"
            >
              {sortedProducts.map((prod, idx) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  index={idx}
                  onViewDetails={setSelectedProduct}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </motion.div>
          )}
        </main>

        {/* Right Pane: Telemetry Live Dev Panel (Split Layout) */}
        {isDoublePane && (
          <aside className="w-full md:w-96 lg:w-[440px] shrink-0 border-l border-slate-250 bg-slate-900 h-full hidden md:block z-10">
            <EventDebugger />
          </aside>
        )}
      </div>

      {/* Floating Action Trigger for Mobile inspector console toggle */}
      <div className="fixed bottom-4 right-4 z-40 md:hidden flex flex-col gap-2">
        <button
          id="mobile-cart-float-btn"
          onClick={() => setIsCartOpen(true)}
          className="p-3.5 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center relative active:scale-95"
          title="Open Cart"
        >
          <ShoppingCart className="w-5 h-5" />
          {cartTotalQty > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white font-extrabold text-[9px] w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
              {cartTotalQty}
            </span>
          )}
        </button>
        <button
          id="mobile-inspector-float-btn"
          onClick={() => {
            setIsDoublePane(!isDoublePane);
          }}
          className="p-3.5 bg-slate-900 text-white rounded-full shadow-lg flex items-center justify-center border border-slate-850 active:scale-95"
          title="Inspector Console"
        >
          <Layers className="w-5 h-5 text-blue-400" />
        </button>
      </div>

      {/* Full Page Slide-up / Modal Layout Panels */}
      
      {/* Product Information Details Overlay */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductDetails
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
          />
        )}
      </AnimatePresence>

      {/* Shopping Cart Slider Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <CartDrawer
            cart={cart}
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            onUpdateQuantity={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            onProceedToCheckout={() => {
              setIsCartOpen(false);
              setIsCheckoutOpen(true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Checkout wizard Funnel modal overlay */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <CheckoutWizard
            cart={cart}
            appliedCoupon={appliedCoupon}
            onClose={() => setIsCheckoutOpen(false)}
            onClearCart={handleClearCart}
          />
        )}
      </AnimatePresence>

      {/* Mobile Telemetry Full Drawer (When Pane active and screen under tablet metrics) */}
      <AnimatePresence>
        {isDoublePane && (
          <div className="fixed inset-0 z-50 md:hidden flex justify-end">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsDoublePane(false)} />
            <motion.div
              initial={{ x: '105%' }}
              animate={{ x: 0 }}
              exit={{ x: '105%' }}
              className="w-full max-w-sm bg-slate-905 h-full relative z-10"
            >
              <div className="absolute top-4 left-4 z-54">
                <button
                  id="close-mobile-inspector"
                  onClick={() => setIsDoublePane(false)}
                  className="bg-slate-800 text-white px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-slate-700"
                >
                  ✕ Close Console
                </button>
              </div>
              <EventDebugger />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
