import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Trash2, Plus, Minus, Ticket, Check, ShieldCheck, ArrowRight } from 'lucide-react';
import { CartItem, CouponCode } from '../types';
import { COUPONS } from '../data';
import { tracker } from '../mixpanelService';

interface CartDrawerProps {
  cart: CartItem[];
  isOpen: boolean;
  onClose: () => void;
  onUpdateQuantity: (productId: string, variant: string, amount: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  appliedCoupon: CouponCode | null;
  onApplyCoupon: (coupon: CouponCode | null) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  cart,
  isOpen,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  appliedCoupon,
  onApplyCoupon,
  onProceedToCheckout,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  if (!isOpen) return null;

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  
  // Calculate discount
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      discountAmount = subtotal * (appliedCoupon.value / 100);
    } else {
      discountAmount = appliedCoupon.value;
    }
  }
  const total = Math.max(0, subtotal - discountAmount);
  
  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');

    const trimmedInput = couponInput.trim().toUpperCase();
    if (!trimmedInput) return;

    // Track attempt
    tracker.track('Attempted Coupon Apply', {
      coupon_code: trimmedInput,
      cart_value: subtotal,
      total_items: totalItemsCount,
    });

    const foundCoupon = COUPONS.find(c => c.code === trimmedInput);

    if (foundCoupon) {
      onApplyCoupon(foundCoupon);
      setCouponInput('');
      
      // Track success
      tracker.track('Applied Coupon Success', {
        coupon_code: foundCoupon.code,
        discount_type: foundCoupon.discountType,
        discount_value: foundCoupon.value,
        saved_amount: foundCoupon.discountType === 'percentage' 
          ? parseFloat((subtotal * (foundCoupon.value / 100)).toFixed(2))
          : foundCoupon.value,
      });
    } else {
      setCouponError('Invalid coupon code. Try: ANALYTICS20');
      
      // Track fail
      tracker.track('Applied Coupon Failed', {
        coupon_code: trimmedInput,
        error_message: 'Invalid coupon code',
      });
    }
  };

  const handleRemoveCoupon = () => {
    if (!appliedCoupon) return;

    tracker.track('Removed Coupon Code', {
      coupon_code: appliedCoupon.code,
      discount_value: appliedCoupon.value,
    });

    onApplyCoupon(null);
  };

  const handleUpdateQty = (productId: string, variant: string, amount: number, currentQty: number) => {
    const item = cart.find(i => i.product.id === productId && i.selectedVariant === variant);
    if (!item) return;

    const actionType = amount > 0 ? 'Increase' : 'Decrease';
    onUpdateQuantity(productId, variant, amount);

    tracker.track('Modified Cart Quantity', {
      product_id: productId,
      product_name: item.product.name,
      selected_variant: variant || 'None',
      modification_type: actionType,
      previous_quantity: currentQty,
      new_quantity: currentQty + amount,
      single_unit_price: item.product.price,
      updated_total_items: totalItemsCount + amount,
    });
  };

  const handleRemove = (productId: string, variant: string) => {
    const item = cart.find(i => i.product.id === productId && i.selectedVariant === variant);
    if (!item) return;

    onRemoveItem(productId, variant);

    tracker.track('Removed From Cart', {
      product_id: productId,
      product_name: item.product.name,
      selected_variant: variant || 'None',
      single_unit_price: item.product.price,
      item_quantity: item.quantity,
      remaining_cart_items: totalItemsCount - item.quantity,
    });
  };

  const handleProceedClick = () => {
    // Collect full cart contents payload for funnel trigger
    const productsInCart = cart.map(item => ({
      product_id: item.product.id,
      name: item.product.name,
      price: item.product.price,
      qty: item.quantity,
      variant: item.selectedVariant || 'None'
    }));

    tracker.track('Initiated Checkout', {
      total_cart_items: totalItemsCount,
      cart_subtotal: subtotal,
      discount_applied: discountAmount,
      cart_total_value: total,
      products_manifest: productsInCart,
      coupon_used: appliedCoupon?.code || 'None',
    });

    onProceedToCheckout();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
      {/* Backdrop click zone to close */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      <motion.div
        id="shopping-cart-drawer"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10"
      >
        {/* Title row */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900 tracking-tight">Shopping Cart</h2>
            <span className="bg-gray-100 px-2.5 py-0.5 rounded-full text-xs font-semibold text-gray-600">
              {totalItemsCount}
            </span>
          </div>
          <button
            id="close-cart-btn"
            onClick={onClose}
            className="p-1 px-2.5 py-1 text-gray-400 hover:bg-gray-100 font-medium hover:text-gray-700 text-xs rounded-lg flex items-center gap-1 transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* List of items */}
        <div className="flex-grow overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6 text-gray-300" />
              </div>
              <h3 className="font-semibold text-gray-700 text-sm mb-1">Your cart is empty</h3>
              <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
                Add products from the catalog to see them list out here and fire standard telemetry events when managed.
              </p>
            </div>
          ) : (
            cart.map((item, idx) => (
              <motion.div
                key={`${item.product.id}-${item.selectedVariant}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 bg-white p-3 border border-gray-100 rounded-xl hover:border-gray-200 transition-all shadow-sm"
              >
                {/* Thumb */}
                <div className="w-16 h-16 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Details */}
                <div className="flex-grow min-w-0">
                  <h4 className="text-xs font-bold text-gray-900 truncate">
                    {item.product.name}
                  </h4>
                  {item.selectedVariant && (
                    <span className="text-[10px] bg-blue-50/50 text-blue-600 font-medium px-2 py-0.5 rounded-full mt-0.5 inline-block">
                      {item.selectedVariant}
                    </span>
                  )}

                  {/* Quantity and controls row */}
                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50/50 overflow-hidden">
                      <button
                        id={`qty-minus-${item.product.id}-${item.selectedVariant}`}
                        disabled={item.quantity <= 1}
                        onClick={() => handleUpdateQty(item.product.id, item.selectedVariant || '', -1, item.quantity)}
                        className={`p-1 px-2.5 hover:bg-gray-100 text-xs transition-colors disabled:opacity-30 disabled:hover:bg-transparent`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-bold text-gray-800 shrink-0 min-w-[12px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        id={`qty-plus-${item.product.id}-${item.selectedVariant}`}
                        onClick={() => handleUpdateQty(item.product.id, item.selectedVariant || '', 1, item.quantity)}
                        className="p-1 px-2.5 hover:bg-gray-100 text-xs transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      id={`remove-item-${item.product.id}-${item.selectedVariant}`}
                      onClick={() => handleRemove(item.product.id, item.selectedVariant || '')}
                      className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                      title="Remove product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Price block */}
                <div className="text-right shrink-0 flex flex-col justify-between">
                  <span className="text-xs font-extrabold text-gray-900">
                    ${(item.product.price * item.quantity).toFixed(2)}
                  </span>
                  <span className="text-[9px] text-gray-400">
                    (${item.product.price.toFixed(2)} ea)
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Promo code applying block */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-gray-100 bg-gray-50/40">
            <form onSubmit={handleApplyCoupon} className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest block">
                Promo Code Discount
              </label>
              <div className="flex gap-2">
                <div className="relative flex-grow">
                  <input
                    type="text"
                    id="coupon-code-input"
                    placeholder="e.g. ANALYTICS20 or SAVE10"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="w-full text-xs px-3.5 py-2 border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <Ticket className="absolute right-3 top-2.5 w-4 h-4 text-gray-300" />
                </div>
                <button
                  type="submit"
                  id="apply-coupon-btn"
                  className="px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-semibold hover:bg-blue-600 transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-[11px] text-rose-500 font-medium">{couponError}</p>}
              
              {appliedCoupon && (
                <div className="flex items-center justify-between bg-emerald-50/80 border border-emerald-100 px-3 py-1.5 rounded-xl mt-2 text-xs">
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    Coupon <strong>{appliedCoupon.code}</strong> Active (
                    {appliedCoupon.discountType === 'percentage' 
                      ? `${appliedCoupon.value}% OFF` 
                      : `$${appliedCoupon.value} OFF`}
                    )
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-emerald-500 hover:text-rose-500 font-bold px-1.5 py-0.5 rounded"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Checkout Summarizations block */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-gray-200 space-y-4 shadow-2xl bg-white">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600 font-medium text-xs">
                  <span>Coupon Deduction</span>
                  <span>-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-gray-900 text-base pt-1 border-t border-dashed border-gray-100">
                <span>Total Value</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              id="proceed-checkout-drawer-btn"
              onClick={handleProceedClick}
              className="w-full py-4 bg-blue-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 shadow-md active:scale-95 transition-all"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4 animate-pulse" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>SSL Secured & Verified Sandbox</span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
