import React, { useState } from 'react';
import { Package } from 'lucide-react';
import type { Product } from '../types/pos';

interface ProductThumbnailProps {
  product: Pick<Product, 'name' | 'image'>;
  sizeClass?: string;
  onOpenLightbox?: (e: React.MouseEvent) => void;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  product,
  sizeClass = 'w-10 h-10',
  onOpenLightbox,
}) => {
  const [imgError, setImgError] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (onOpenLightbox) {
      e.stopPropagation();
      onOpenLightbox(e);
    }
  };

  if (onOpenLightbox) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Ampliar imagen de ${product.name}`}
        className={`${sizeClass} shrink-0 rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] cursor-zoom-in`}
      >
        {product.image && !imgError ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Package
            size={18}
            strokeWidth={1.5}
            className="text-[#64748B] dark:text-[#94A3B8]"
          />
        )}
      </button>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] flex items-center justify-center`}
    >
      {product.image && !imgError ? (
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Package
          size={18}
          strokeWidth={1.5}
          className="text-[#64748B] dark:text-[#94A3B8]"
        />
      )}
    </div>
  );
};
