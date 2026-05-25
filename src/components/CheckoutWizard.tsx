import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeft, ArrowRight, ShieldCheck, Mail, MapPin, CreditCard, Check, Sparkles } from 'lucide-react';
import { CartItem, CouponCode, CustomerInfo, Order } from '../types';
import { tracker } from '../mixpanelService';

interface CheckoutWizardProps {
  cart: CartItem[];
  appliedCoupon: CouponCode | null;
  onClose: () => void;
  onClearCart: () => void;
}

export const CheckoutWizard: React.FC<CheckoutWizardProps> = ({
  cart,
  appliedCoupon,
  onClose,
  onClearCart,
}) => {
  const [step, setStep] = useState<number>(1); // 1: Shipping, 2: Payment, 3: Confirmation
  
  // Prep customer details state (prefilled with representative standard sandbox details for testing ease)
  const [customer, setCustomer] = useState<CustomerInfo>({
    fullName: 'Jane Doe',
    email: 'jane.doe@gmail.com',
    address: '1600 Amphitheatre Parkway',
    city: 'Mountain View',
    postalCode: '94043'
  });

  const [paymentMethod, setPaymentMethod] = useState<'Credit Card' | 'PayPal' | 'Mock Crypto'>('Credit Card');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [didIdentify, setDidIdentify] = useState(true); // default to true to show best analytics practice

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      discountAmount = subtotal * (appliedCoupon.value / 100);
    } else {
      discountAmount = appliedCoupon.value;
    }
  }

  const shippingCost = subtotal > 150 ? 0 : 9.99;
  const taxCost = parseFloat(((subtotal - discountAmount) * 0.0825).toFixed(2));
  const finalTotal = parseFloat((subtotal - discountAmount + shippingCost + taxCost).toFixed(2));
  
  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const uniqueItemsCount = cart.length;

  useEffect(() => {
    // Stage tracking on load
    if (step === 1) {
      tracker.track('Started Checkout Stage', {
        checkout_step: 1,
        stage_name: 'Shipping Information',
        total_items: totalItemsCount,
        value: finalTotal,
      });
    } else if (step === 2) {
      tracker.track('Started Checkout Stage', {
        checkout_step: 2,
        stage_name: 'Payment Selection',
        total_items: totalItemsCount,
        value: finalTotal,
      });
    }
  }, [step]);

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate email
    if (!customer.email || !customer.email.includes('@')) {
      alert('Please select a valid email address.');
      return;
    }

    const emailDomain = customer.email.substring(customer.email.indexOf('@') + 1);

    // Track state completion
    tracker.track('Completed Checkout Stage', {
      checkout_step: 1,
      stage_name: 'Shipping Information',
      value: finalTotal,
      customer_city: customer.city,
      customer_email_domain: emailDomain,
      entered_postal_code: customer.postalCode,
    });

    setStep(2);
  };

  const handlePrevStep2 = () => {
    tracker.track('Clicked Back in Checkout', {
      from_step: 2,
      to_step: 1,
    });
    setStep(1);
  };

  const handleSelectPaymentMethod = (method: 'Credit Card' | 'PayPal' | 'Mock Crypto') => {
    tracker.track('Selected Payment Method', {
      previous_method: paymentMethod,
      new_method: method,
    });
    setPaymentMethod(method);
  };

  const handlePlaceOrder = () => {
    setIsPlacingOrder(true);

    tracker.track('Clicked Place Order Button', {
      payment_method: paymentMethod,
      cart_value: finalTotal,
    });

    setTimeout(() => {
      // Fetch historical count
      const storedCountVal = localStorage.getItem('mixpanel_orders_count') || '0';
      const orderCount = parseInt(storedCountVal, 10) + 1;
      localStorage.setItem('mixpanel_orders_count', orderCount.toString());

      const orderId = `order_${Math.floor(100000 + Math.random() * 900000)}`;
      const timestamp = new Date().toISOString();

      const newOrder: Order = {
        id: orderId,
        items: [...cart],
        subtotal,
        discount: discountAmount,
        shipping: shippingCost,
        tax: taxCost,
        total: finalTotal,
        customerInfo: customer,
        timestamp,
        status: 'Pending'
      };

      setCreatedOrder(newOrder);

      // Track the core Purchase Event
      const productsManifestForPurchase = cart.map(item => ({
        product_id: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        variant_chosen: item.selectedVariant || 'None',
        category: item.product.category,
      }));

      const emailDomain = customer.email.substring(customer.email.indexOf('@') + 1);

      // MIXPANEL BEST PRACTICE: Track full completed transaction details
      tracker.track('Completed Transaction', {
        transaction_id: orderId,
        revenue: finalTotal,
        subtotal: subtotal,
        tax: taxCost,
        shipping: shippingCost,
        discount_saved: discountAmount,
        coupon_applied: appliedCoupon?.code || 'None',
        total_items_quantity: totalItemsCount,
        unique_items_count: uniqueItemsCount,
        purchased_items: productsManifestForPurchase,
        payment_gateway: paymentMethod,
        
        // Demographic profiling features
        customer_city: customer.city,
        customer_postal_code: customer.postalCode,
        customer_email_domain: emailDomain,
        
        // Multi-purchase cohort segments
        orders_sequence_index: orderCount,
        is_first_buy: orderCount === 1,
      });

      // Execute Identify & Profile calls if chosen (standard Analytics setup)
      if (didIdentify) {
        // Distinct account designation
        tracker.identify(customer.email);

        // Populate Mixpanel Profile database cards
        tracker.peopleSet({
          $name: customer.fullName,
          $email: customer.email,
          $city: customer.city,
          'Total Orders Count': orderCount,
          'Last Order Price': finalTotal,
          'Last Coupon Applied': appliedCoupon?.code || 'None',
        });
      }

      setIsPlacingOrder(false);
      setStep(3);
    }, 1500);
  };

  const handleFinishWizard = () => {
    onClearCart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      {/* Container Card */}
      <motion.div
        id="checkout-wizard-card"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
      >
        {/* Left Side: Summary Panel (Steps 1 & 2 only) */}
        {step < 3 ? (
          <div className="w-full md:w-80 bg-gray-50 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-gray-150 overflow-y-auto">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Sandbox Checkout</span>
              </div>

              <h2 className="text-lg font-bold text-gray-900 tracking-tight mb-2">Order Breakdown</h2>
              
              {/* Product mini list */}
              <div className="space-y-3 max-h-48 overflow-y-auto pr-1 mb-6">
                {cart.map((item, i) => (
                  <div key={i} className="flex gap-2.5 items-center text-xs">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded object-cover border"
                    />
                    <div className="flex-grow min-w-0">
                      <p className="font-semibold text-gray-800 truncate">{item.product.name}</p>
                      <p className="text-gray-400 text-[10px]">
                        Qty: {item.quantity} {item.selectedVariant && `• ${item.selectedVariant}`}
                      </p>
                    </div>
                    <span className="font-bold text-gray-800 shrink-0">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations summaries */}
            <div className="space-y-2 pt-4 border-t border-dashed border-gray-200">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Items Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-xs text-emerald-600 font-medium">
                  <span>Coupon Deduction ({appliedCoupon.code})</span>
                  <span>-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-gray-500">
                <span>Shipping Fee</span>
                <span>{shippingCost === 0 ? 'FREE' : `$${shippingCost}`}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Est. Local Tax (8.25%)</span>
                <span>${taxCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-150">
                <span>Total Payment</span>
                <span className="text-base text-blue-600">${finalTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ) : null}

        {/* Right Side: Step Active Pane */}
        <div className="flex-grow flex flex-col overflow-y-auto">
          {/* Header (Show only if steps are editable) */}
          {step < 3 && (
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              {/* Progress Tracker */}
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                  step === 1 ? 'bg-blue-600 text-white' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                }`}>
                  {step > 1 ? '✓' : '1'} Shipping
                </span>
                <span className="text-gray-300">→</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                  step === 2 ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
                }`}>
                  2 Payment
                </span>
              </div>

              <button
                id="quit-checkout-btn"
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Active Step Panel */}
          <div className="p-6 flex-grow">
            <AnimatePresence mode="wait">
              {/* Step 1: Shipping Addresses */}
              {step === 1 && (
                <motion.form
                  key="checkout-step-1"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  onSubmit={handleNextStep1}
                  className="space-y-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-2">
                      <Mail className="w-5 h-5 text-gray-400" />
                      <span>Who is placing this test order?</span>
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                      Supply mock details. Using distinct emails allows you to view different customer profiles side-by-side inside Mixpanel.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="Jane Doe"
                        value={customer.fullName}
                        onChange={e => setCustomer({ ...customer, fullName: e.target.value })}
                        className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Customer Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="jane.doe@gmail.com"
                        value={customer.email}
                        onChange={e => setCustomer({ ...customer, email: e.target.value })}
                        className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-gray-50">
                    <h3 className="text-xs font-bold text-gray-800 uppercase tracking-widest flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span>Delivery Sandbox address</span>
                    </h3>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Street address</label>
                      <input
                        type="text"
                        required
                        placeholder="1600 Amphitheatre Parkway"
                        value={customer.address}
                        onChange={e => setCustomer({ ...customer, address: e.target.value })}
                        className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">City</label>
                        <input
                          type="text"
                          required
                          placeholder="Mountain View"
                          value={customer.city}
                          onChange={e => setCustomer({ ...customer, city: e.target.value })}
                          className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Postal Code</label>
                        <input
                          type="text"
                          required
                          placeholder="94043"
                          value={customer.postalCode}
                          onChange={e => setCustomer({ ...customer, postalCode: e.target.value })}
                          className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="finish-step-1-btn"
                    className="w-full py-3 bg-gray-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Continue to Payment Method</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.form>
              )}

              {/* Step 2: Payment Selector and Simulation Button */}
              {step === 2 && (
                <motion.div
                  key="checkout-step-2"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-gray-400" />
                      <span>Select Checkout Payment Method</span>
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Choose one to review how parameters are added to your Completed Transaction event payload.
                    </p>
                  </div>

                  {/* Payment Options Grid */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {[
                      { id: 'Credit Card', name: 'Credit card ending in 4242', info: 'Simulated Visa secure payment gateway' },
                      { id: 'PayPal', name: 'Pay with PayPal Sandbox', info: 'Launches local merchant authentication flow' },
                      { id: 'Mock Crypto', name: 'Solana Sandbox wallet connect', info: 'Simulated decentralized token settlement route' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        id={`pay-option-${opt.id.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => handleSelectPaymentMethod(opt.id as any)}
                        className={`text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
                          paymentMethod === opt.id
                            ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/10'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-gray-900">{opt.name}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{opt.info}</p>
                        </div>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          paymentMethod === opt.id ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
                        }`}>
                          {paymentMethod === opt.id && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Identity integration helper info checkbox block */}
                  <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-4 space-y-2 text-xs">
                    <label className="flex gap-2.5 items-start cursor-pointer">
                      <input
                        type="checkbox"
                        id="identify-checkbox"
                        checked={didIdentify}
                        onChange={(e) => setDidIdentify(e.target.checked)}
                        className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <span className="font-bold text-blue-900">Map Anonymous History to distinct profile ID ($identify)</span>
                        <p className="text-[10px] text-blue-700 mt-0.5">
                          When checked, the app will associate all anonymous storefront actions (views/cart clicks) with <strong>{customer.email}</strong> on purchase, creating an interactive user profile in Mixpanel. Highly recommended!
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Navigation Footer */}
                  <div className="flex gap-3 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      id="back-step-2-btn"
                      onClick={handlePrevStep2}
                      className="px-4 py-3 border border-gray-250 hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      id="place-order-wizard-btn"
                      disabled={isPlacingOrder}
                      onClick={handlePlaceOrder}
                      className="flex-grow py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                    >
                      {isPlacingOrder ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Processing order payload...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit & Place Test Order</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Success Acknowledgement / Receipts details */}
              {step === 3 && createdOrder && (
                <motion.div
                  key="checkout-step-3"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6 text-center py-4"
                >
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-500 shadow-sm border border-emerald-100 relative">
                    <Check className="w-8 h-8" />
                    <Sparkles className="w-5 h-5 text-amber-400 absolute -top-1.5 -right-1.5 animate-bounce" />
                  </div>

                  <div>
                    <h2 className="text-xl font-black text-gray-900 tracking-tight">Purchase Successful!</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Your mock order has been logged and the telemetry events are fired.
                    </p>
                  </div>

                  {/* Order snapshot block */}
                  <div className="bg-gray-50 rounded-2xl p-4 border border-gray-150 inline-block text-left text-xs max-w-sm mx-auto w-full space-y-2">
                    <div className="flex justify-between font-bold border-b border-gray-200 pb-2">
                      <span className="text-gray-400 text-[10px] uppercase">Receipt Overview</span>
                      <span className="text-gray-900 tracking-tight font-mono">{createdOrder.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Customer Registered</span>
                      <span className="text-gray-900 font-semibold">{createdOrder.customerInfo.fullName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">E-mail Verified ID</span>
                      <span className="text-gray-900 font-semibold max-w-[200px] truncate">{createdOrder.customerInfo.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount Charged</span>
                      <span className="text-blue-600 font-extrabold">${createdOrder.total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Payment Channel</span>
                      <span className="text-gray-900 font-semibold">{paymentMethod}</span>
                    </div>
                  </div>

                  {/* Analytics Explainer Banner */}
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 text-left text-xs max-w-md mx-auto space-y-1">
                    <span className="font-extrabold text-emerald-800 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>Product Analytics Captured:</span>
                    </span>
                    <p className="text-emerald-700 text-[11px] leading-relaxed">
                      1. Fired a <strong>Completed Transaction</strong> event with full line-item details, total prices, and city locations.<br />
                      {didIdentify ? (
                        <>2. Executed a profile identifier association mapping historical anonymous storefront clicks to the new profile ID <strong>{createdOrder.customerInfo.email}</strong>.</>
                      ) : (
                        <>2. Running in anonymous checkout mode: events stay fully isolated in an anonymous visitor cohort.</>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    id="finish-receipt-wizard-btn"
                    onClick={handleFinishWizard}
                    className="px-6 py-3 bg-gray-950 text-white font-bold rounded-xl text-xs hover:bg-blue-600 transition-all shadow-md"
                  >
                    Clear Cart & Return to Store
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
