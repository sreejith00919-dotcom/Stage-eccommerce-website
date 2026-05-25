import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Star, ShoppingCart, Eye } from 'lucide-react';
import { Product } from '../types';
import { tracker } from '../mixpanelService';

interface ProductCardProps {
  product: Product;
  index: number;
  onViewDetails: (product: Product) => void;
  onAddToCart: (product: Product, selectedVariant: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  index,
  onViewDetails,
  onAddToCart,
}) => {
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants && product.variants.length > 0 ? product.variants[0] : ''
  );

  const handleCardClick = () => {
    // Track standard product click event
    tracker.track('Clicked Product Card', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      position: index + 1,
      stock_status: product.stock > 0 ? 'In Stock' : 'Out of Stock',
    });
    onViewDetails(product);
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Stop from triggering card view details

    tracker.track('Added to Cart', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      quantity: 1,
      variantSelected: selectedVariant || 'None',
      origin: 'Product List Card',
    });

    onAddToCart(product, selectedVariant);
  };

  const handleVariantChanged = (variant: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedVariant(variant);

    // Track a nice micro-action: Variant Selected
    tracker.track('Selected Variant', {
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      previous_variant: selectedVariant,
      new_variant: variant,
      trigger: 'Storefront Card QuickSelect',
    });
  };

  return (
    <motion.div
      id={`product-card-${product.id}`}
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      whileHover={{ y: -6 }}
      onClick={handleCardClick}
      className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer flex flex-col h-full relative"
    >
      {/* Product Image Panel */}
      <div className="relative aspect-4/3 bg-gray-50 overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Rating Badge */}
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
          <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
          <span className="text-xs font-semibold text-gray-700">{product.rating}</span>
          <span className="text-[10px] text-gray-400">({product.reviewsCount})</span>
        </div>
        
        {/* Category Badge */}
        <span className="absolute top-3 right-3 text-[10px] uppercase font-bold tracking-wider bg-gray-900/80 backdrop-blur-md text-white px-2.5 py-1 rounded-full">
          {product.category}
        </span>

        {/* Hover Hover Overlay Accent */}
        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="bg-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg scale-90 group-hover:scale-100 transition-transform duration-300">
            <Eye className="w-4 h-4 text-gray-700" />
            <span className="text-xs font-medium text-gray-700">Quick View</span>
          </div>
        </div>
      </div>

      {/* Product Information Area */}
      <div className="p-4 flex flex-col flex-grow">
        <h3 className="font-semibold text-gray-900 tracking-tight text-base mb-1 line-clamp-1 group-hover:text-blue-600 transition-colors">
          {product.name}
        </h3>
        <p className="text-xs text-gray-500 line-clamp-2 mb-3 min-h-[32px]">
          {product.description}
        </p>

        {/* Variant Picker */}
        {product.variants && product.variants.length > 0 && (
          <div className="mb-4">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">
              Select Variant
            </span>
            <div className="flex flex-wrap gap-1">
              {product.variants.map((v) => (
                <button
                  key={v}
                  id={`variant-btn-${product.id}-${v.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={(e) => handleVariantChanged(v, e)}
                  className={`text-[11px] px-2.5 py-1 rounded-md transition-colors ${
                    selectedVariant === v
                      ? 'bg-blue-50 text-blue-600 font-semibold border border-blue-200'
                      : 'bg-gray-50 text-gray-600 border border-transparent hover:bg-gray-100'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price & Action Button Footer */}
        <div className="mt-auto pt-3 border-t border-gray-50 flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold block leading-none mb-0.5">Price</span>
            <span className="text-lg font-bold text-gray-900">${product.price.toFixed(2)}</span>
          </div>

          <button
            id={`add-to-cart-quick-${product.id}`}
            onClick={handleAddToCartClick}
            disabled={product.stock === 0}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all text-xs font-medium ${
              product.stock === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-900 text-white hover:bg-blue-600 shadow-sm active:scale-95'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};
