'use client';

import { useState, useMemo } from 'react';
import { isPromotionCurrentlyActive } from '@/lib/promo';
import ProductCard from '@/components/ui/ProductCard';
import CartSidebar from '@/components/cart/CartSidebar';
import { DELIVERY_POSTCODES_SHORT } from '@/lib/delivery-areas';
import {
  Search,
  Tag,
  Truck,
  Clock,
  MapPin,
  CreditCard,
  ShoppingBasket,
  CheckCircle2,
} from 'lucide-react';

export interface CleanCategory {
  id: string;
  name: string;
  subcategories: string[];
}

export interface CleanProduct {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  price: number;
  promoPrice?: number | null;
  isPromoted?: boolean;
  promoStartDate?: string | null;
  promoEndDate?: string | null;
  isBestSeller?: boolean;
  imageUrl?: string | null;
  stockOut: boolean;
  sellType?: 'PIECE' | 'WEIGHT';
  variants?: {
    weightLabel: string;
    price: number;
    promoPrice?: number | null;
  }[];
}

interface Props {
  categories: CleanCategory[];
  products: CleanProduct[];
}

export default function GroceryDeliveryClient({ categories, products }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      let matchCat = false;
      if (selectedCategory === 'All') {
        matchCat = true;
      } else if (selectedCategory === 'Special Offers') {
        matchCat = isPromotionCurrentlyActive(product);
      } else if (product.category === selectedCategory) {
        matchCat = true;
      } else {
        const parent = categories.find((c) => c.name === selectedCategory);
        if (parent && parent.subcategories.includes(product.category)) {
          matchCat = true;
        }
      }

      const matchSub = !selectedSubcategory || product.category === selectedSubcategory;
      const matchSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.description && product.description.toLowerCase().includes(q));

      return matchCat && matchSub && matchSearch;
    });
  }, [products, categories, selectedCategory, selectedSubcategory, searchQuery]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const activeSubcategories =
    categories.find((c) => c.name === selectedCategory)?.subcategories || [];

  const handleSelectCategory = (catName: string) => {
    setSelectedCategory(catName);
    setSelectedSubcategory(null);
    setVisibleCount(40);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      {/* Clean Local B2C Grocery Hero */}
      <section className="bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm text-emerald-100 text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full mb-4">
              <MapPin className="w-4 h-4" />
              Local Home Delivery: {DELIVERY_POSTCODES_SHORT}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight mb-4">
              Fresh Local Grocery Delivery Straight to Your Door
            </h1>
            <p className="text-emerald-50/90 text-base sm:text-lg leading-relaxed mb-6">
              Order fresh fruit &amp; vegetables, dairy, bakery, pantry staples, soft drinks,
              and household essentials online from Broxbourne Food Centre. Delivered across
              EN1–EN11, SG11–SG13 &amp; CM17–CM20 (Enfield, Barnet, Potters Bar, Cheshunt,
              Waltham Cross, Waltham Abbey, Broxbourne, Hoddesdon, Ware, Hertford &amp; Harlow)
              within 24 hours.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3.5 flex items-center gap-3">
              <Truck className="w-6 h-6 text-emerald-300 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Free Delivery Over £20</p>
                <p className="text-xs text-emerald-100/80">£6.99 under £20</p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3.5 flex items-center gap-3">
              <Clock className="w-6 h-6 text-emerald-300 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Fast 24h Delivery</p>
                <p className="text-xs text-emerald-100/80">Open daily 7am–11pm</p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3.5 flex items-center gap-3">
              <CreditCard className="w-6 h-6 text-emerald-300 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Pay Online or Cash</p>
                <p className="text-xs text-emerald-100/80">Secure card or at door</p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3.5 flex items-center gap-3">
              <ShoppingBasket className="w-6 h-6 text-emerald-300 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">Fresh Daily Stock</p>
                <p className="text-xs text-emerald-100/80">Local neighbourhood store</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grocery Shop Grid */}
      <div className="max-w-[1600px] mx-auto w-full flex flex-col lg:flex-row lg:gap-8 lg:p-8 p-4 sm:p-6">
        {/* Desktop Category Sidebar */}
        <aside
          className="hidden lg:block w-72 flex-shrink-0 self-start sticky z-20 pt-2"
          style={{ top: 'var(--header-offset, 112px)' }}
        >
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar">
            <h2 className="text-xl font-extrabold text-slate-800 mb-5">
              Grocery Aisles
            </h2>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => handleSelectCategory('All')}
                  className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${
                    selectedCategory === 'All'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Fresh Groceries
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSelectCategory('Special Offers')}
                  className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${
                    selectedCategory === 'Special Offers'
                      ? 'bg-red-50 text-red-700 border border-red-200 shadow-sm'
                      : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  <Tag className="w-4 h-4" /> Special Offers
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => handleSelectCategory(cat.name)}
                    className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${
                      selectedCategory === cat.name
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat.name}
                  </button>
                  {selectedCategory === cat.name && cat.subcategories.length > 0 && (
                    <ul className="mt-2 ml-4 space-y-1 border-l-2 border-emerald-100 pl-4 py-2">
                      {cat.subcategories.map((sub) => (
                        <li key={sub}>
                          <button
                            onClick={() => {
                              setSelectedSubcategory(sub);
                              setVisibleCount(40);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                              selectedSubcategory === sub
                                ? 'text-emerald-700 bg-emerald-50 shadow-sm'
                                : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-50'
                            }`}
                          >
                            {sub}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Products & Search */}
        <div className="flex-1 min-w-0">
          {/* Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-5">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(40);
                }}
                placeholder="Search fruit, veg, bread, dairy, drinks, snacks..."
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-slate-800"
              />
            </div>

            {/* Mobile Category Pills */}
            <div className="flex lg:hidden gap-2 overflow-x-auto pt-4 pb-1 no-scrollbar">
              <button
                onClick={() => handleSelectCategory('All')}
                className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                  selectedCategory === 'All'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                All Groceries
              </button>
              <button
                onClick={() => handleSelectCategory('Special Offers')}
                className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                  selectedCategory === 'Special Offers'
                    ? 'bg-red-600 text-white'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                Special Offers
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.name)}
                  className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                    selectedCategory === cat.name
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Mobile Subcategories */}
            {activeSubcategories.length > 0 && (
              <div className="flex lg:hidden gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
                <button
                  onClick={() => setSelectedSubcategory(null)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                    !selectedSubcategory
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  All {selectedCategory}
                </button>
                {activeSubcategories.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubcategory(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                      selectedSubcategory === sub
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {selectedSubcategory ||
                (selectedCategory === 'All' ? 'Fresh Groceries & Essentials' : selectedCategory)}
            </h2>
            <span className="text-sm text-slate-500 font-medium">
              {filteredProducts.length} items available
            </span>
          </div>

          {/* Product Grid */}
          {displayedProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="mt-8 text-center">
                  <button
                    onClick={() => setVisibleCount((prev) => prev + 40)}
                    className="px-8 py-3.5 bg-black text-white font-bold rounded-xl hover:bg-gray-800 transition-colors shadow-sm"
                  >
                    Load More Groceries ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <p className="text-slate-600 font-semibold text-lg mb-2">
                No matching groceries found
              </p>
              <p className="text-slate-400 text-sm mb-4">
                Try another search term or browse all fresh groceries.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  handleSelectCategory('All');
                }}
                className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Show All Groceries
              </button>
            </div>
          )}

          {/* Local Delivery Coverage Info */}
          <section className="mt-12 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-3">
              Local Grocery Delivery Areas
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mb-5">
              We deliver fresh supermarket shopping directly from our store at 5-6 The Precinct,
              Broxbourne (EN10 7HY) to homes in the following postcodes:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">EN1, EN2 &amp; EN3 — Enfield</p>
                  <p className="text-slate-600">Enfield Town, Bush Hill Park, Ponders End &amp; Brimsdown</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">EN4, EN5 &amp; EN6 — Barnet &amp; Potters Bar</p>
                  <p className="text-slate-600">Cockfosters, East Barnet, High Barnet &amp; Potters Bar</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">EN7, EN8 &amp; EN9 — Cheshunt &amp; Waltham</p>
                  <p className="text-slate-600">Goffs Oak, Cheshunt, Waltham Cross, Waltham Abbey &amp; Nazeing</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">EN10 &amp; EN11 — Broxbourne &amp; Hoddesdon</p>
                  <p className="text-slate-600">Broxbourne, Wormley, Turnford &amp; Hoddesdon</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">SG11, SG12 &amp; SG13 — Ware &amp; Hertford</p>
                  <p className="text-slate-600">Ware, Hertford, Standon &amp; surrounding villages</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">CM17, CM18, CM19 &amp; CM20 — Harlow</p>
                  <p className="text-slate-600">Harlow, Old Harlow &amp; Church Langley</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Desktop Cart Sidebar */}
        <CartSidebar />
      </div>
    </div>
  );
}
