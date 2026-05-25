import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Star, ShoppingCart, X, Check, ShieldCheck, Heart } from 'lucide-react';
import { Product } from '../types';
import { tracker } from '../mixpanelService';

interface ProductDetailsProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, selectedVariant: string) => void;
}

export const ProductDetails: React.FC<ProductDetailsProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants && product.variants.length > 0 ? product.variants[0] : ''
  );
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [viewStartTime] = useState<number>(Date.now());

  // Track the initial presentation
  useEffect(() => {
    tracker.track('Viewed Product Details', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      has_variants: !!product.variants,
      available_stock: product.stock,
    });
  }, [product]);

  // Track the closing event, calculating exactly how long they spent looking at this product
  const handleClose = () => {
    const durationSeconds = parseFloat(((Date.now() - viewStartTime) / 1000).toFixed(2));
    
    tracker.track('Closed Product Details', {
      product_id: product.id,
      product_name: product.name,
      duration_seconds: durationSeconds,
      did_add_to_cart: false, // will update with local flag if they did
    });
    
    onClose();
  };

  const handleVariantChanged = (v: string) => {
    tracker.track('Selected Variant', {
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      previous_variant: selectedVariant,
      new_variant: v,
      trigger: 'Product Details Modal LargeSelect',
    });
    setSelectedVariant(v);
  };

  const handleAddToCart = () => {
    const durationUntilCart = parseFloat(((Date.now() - viewStartTime) / 1000).toFixed(2));
    
    tracker.track('Added to Cart', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      quantity: 1,
      variantSelected: selectedVariant || 'None',
      origin: 'Product Details Modal Content',
      seconds_before_adding: durationUntilCart,
    });

    onAddToCart(product, selectedVariant);
  };

  const handleToggleWishlist = () => {
    const newState = !isWishlisted;
    setIsWishlisted(newState);

    tracker.track(newState ? 'Added to Wishlist' : 'Removed from Wishlist', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      trigger: 'Product Details Cover Star',
    });
  };

  return (
    <div className="fixed inset-0 z-55 bg-black/50 backdrop-blur-sm flex justify-end">
      {/* Backdrop Close Zone */}
      <div className="absolute inset-0 cursor-pointer" onClick={handleClose} />

      <motion.div
        id={`product-details-sheet-${product.id}`}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto"
      >
        {/* Navigation actions bar */}
        <div className="p-4 flex items-center justify-between border-b border-gray-100">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
            Product Deep Dive
          </span>
          <button
            id="close-details-btn"
            onClick={handleClose}
            className="p-1 px-2.5 py-1 text-gray-500 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-1.5 text-xs font-medium"
          >
            <X className="w-4 h-4" />
            <span>Close Details</span>
          </button>
        </div>

        {/* Hero image and overlay stars */}
        <div className="relative aspect-16/10 bg-gray-100">
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <button
            id="wishlist-detail-btn"
            onClick={handleToggleWishlist}
            className="absolute bottom-4 right-4 p-3 rounded-full shadow-lg bg-white/95 backdrop-blur-md transition-all active:scale-90"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isWishlisted ? 'fill-rose-500 stroke-rose-500' : 'text-gray-400 hover:text-rose-500'
              }`}
            />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="p-6 flex-grow flex flex-col">
          {/* Header */}
          <div className="mb-4">
            <span className="text-[10px] uppercase tracking-widest font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
              {product.category}
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 mt-2.5">
              {product.name}
            </h2>
            
            {/* Social Proof Stats */}
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(product.rating)
                        ? 'fill-amber-400 stroke-amber-400'
                        : 'text-gray-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-gray-700">{product.rating} / 5</span>
              <span className="text-sm text-gray-400">({product.reviewsCount} customer reviews)</span>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-600 leading-relaxed mb-6">
            {product.description}
          </p>

          {/* Features bullet list */}
          <div className="mb-6 bg-gray-50/50 rounded-xl p-4 border border-gray-100">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2.5">
              Key Specifications & features
            </h4>
            <ul className="space-y-2">
              {product.features.map((feat, i) => (
                <li key={i} className="flex gap-2.5 items-start text-xs text-gray-600">
                  <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Variants Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="mb-6">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">
                Available Shades / Options: <span className="text-gray-900 font-semibold">{selectedVariant}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v}
                    id={`detail-variant-${v.replace(/\s+/g, '-').toLowerCase()}`}
                    onClick={() => handleVariantChanged(v)}
                    className={`px-4 py-2 rounded-xl text-sm transition-all border ${
                      selectedVariant === v
                        ? 'border-gray-900 bg-gray-900 text-white font-medium shadow-sm'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock Notification */}
          <div className="mb-4">
            <span className="text-xs text-gray-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>
                Standard Lifetime warranty included. Stock level: {product.stock > 0 ? (
                  <span className="text-emerald-600 font-bold">{product.stock} left in stock</span>
                ) : (
                  <span className="text-rose-500 font-bold">Out of stock</span>
                )}
              </span>
            </span>
          </div>

          {/* Sticky Checkout Panel */}
          <div className="mt-auto pt-6 border-t border-gray-100 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs text-gray-400 uppercase tracking-widest block font-medium">Price Tag</span>
              <span className="text-3xl font-extrabold text-gray-900">${product.price.toFixed(2)}</span>
            </div>

            <button
              id="detail-add-to-cart-btn"
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className={`flex-grow py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all shadow-md active:scale-95 ${
                product.stock === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add Variant to Cart</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
