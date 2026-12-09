'use client';

import { useState, useEffect, useRef } from 'react';
import ProductCard from '@/components/ui/ProductCard';
import { Search, Loader2, Tag, Truck, Clock, MapPin, CreditCard, ShoppingBasket, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useAgeStore } from '@/store/useAgeStore';
import CartSidebar from '@/components/cart/CartSidebar';
import { DELIVERY_POSTCODES_SHORT } from '@/lib/delivery-areas';
import { isPromotionCurrentlyActive } from '@/lib/promo';

export default function Shop() {
    const { items } = useCartStore();
    const [categories, setCategories] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);
    const productsTopRef = useRef<HTMLDivElement>(null);

    const scrollToProductsTop = () => {
        if (typeof window !== 'undefined' && productsTopRef.current) {
            const headerOffset = parseInt(
                getComputedStyle(document.documentElement).getPropertyValue('--header-offset') || '120',
                10
            );
            const y = productsTopRef.current.getBoundingClientRect().top + window.scrollY - headerOffset - 12;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    };

    const { requireVerification, isVerified } = useAgeStore();

    useEffect(() => {
        // Initialize category from URL if present
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const cat = params.get('category');
            if (cat) {
                const isRestricted = /alcohol|tobacco|spirits|beer|wine/i.test(cat);
                if (isRestricted) {
                    useAgeStore.getState().requireVerification(() => {
                        setSelectedCategory(cat);
                    });
                } else {
                    setSelectedCategory(cat);
                }
            }
        }

        Promise.all([
            fetch('/api/admin/categories').then(res => res.json()),
            fetch('/api/admin/products').then(res => res.json())
        ]).then(([cats, prods]) => {
            // Reformat categories into parent-child structure for UI
            const topLevel = cats.filter((c: any) => !c.parentId);
            const formattedCats = topLevel.map((parent: any) => ({
                id: parent.id,
                name: parent.name,
                subcategories: cats.filter((c: any) => c.parentId === parent.id).map((c: any) => c.name)
            }));

            setCategories(formattedCats);
            setProducts(prods);
            setLoading(false);
        }).catch(err => {
            console.error('Failed to load shop data', err);
            setLoading(false);
        });
    }, []);

    const filteredProducts = products.filter((product) => {
        // Handle relation and fallback string
        const pCat = product.categoryRef ? product.categoryRef.name : product.category;

        // Find if selectedCategory is a parent of pCat
        let isInCategoryOrSub = false;
        if (selectedCategory === 'All') {
            isInCategoryOrSub = true;
        } else if (selectedCategory === 'Special Offers') {
            isInCategoryOrSub = isPromotionCurrentlyActive(product);
        } else if (pCat === selectedCategory) {
            isInCategoryOrSub = true;
        } else {
            // check if pCat is a subcategory of selectedCategory
            const parentCatObj = categories.find(c => c.name === selectedCategory);
            if (parentCatObj && parentCatObj.subcategories.includes(pCat)) {
                isInCategoryOrSub = true;
            }
        }

        const matchSubcategory = !selectedSubcategory || pCat === selectedSubcategory;
        const searchLower = searchQuery.toLowerCase();
        const matchSearch = product.name.toLowerCase().includes(searchLower) ||
                            (product.description && product.description.toLowerCase().includes(searchLower));

        return isInCategoryOrSub && matchSubcategory && matchSearch;
    });

    const activeSubcategories = categories.find(c => c.name === selectedCategory)?.subcategories || [];



    const handleCategoryClick = (categoryName: string, shouldScroll = false) => {
        const isRestricted = /alcohol|tobacco|spirits|beer|wine/i.test(categoryName);
        
        const changeCategory = () => {
            setSelectedCategory(categoryName);
            setSelectedSubcategory(null);
            setIsMobileCategoryOpen(false);
            if (shouldScroll) {
                setTimeout(scrollToProductsTop, 50);
            }
        };

        if (isRestricted) {
            requireVerification(changeCategory);
        } else {
            changeCategory();
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-[#f8f9fa]">
                <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f8f9fa] overflow-x-clip">
            {/* Balanced Local SEO Delivery Banner */}
            <section className="bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-7 md:py-8">
                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm text-emerald-100 text-xs font-bold px-3 py-1 rounded-full mb-3">
                            <MapPin className="w-3.5 h-3.5" />
                            Local Online Supermarket • {DELIVERY_POSTCODES_SHORT}
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-2">
                            Fresh Local Grocery Delivery in Broxbourne &amp; Surrounding Areas
                        </h1>
                        <p className="text-emerald-50/90 text-sm sm:text-base leading-relaxed mb-5">
                            Shop fresh fruit &amp; veg, dairy, bakery, international foods, drinks, and everyday essentials online from Broxbourne Food Centre. Fast 24-hour doorstep delivery across EN1–EN11 (Enfield, Barnet, Potters Bar, Cheshunt, Waltham Cross, Waltham Abbey, Broxbourne &amp; Hoddesdon), SG11–SG13 (Ware &amp; Hertford), and CM17–CM20 (Harlow).
                        </p>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                            <Truck className="w-5 h-5 text-emerald-300 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-xs sm:text-sm leading-tight">Free Delivery Over £20</p>
                                <p className="text-[11px] sm:text-xs text-emerald-100/80">£6.99 under £20</p>
                            </div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                            <Clock className="w-5 h-5 text-emerald-300 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-xs sm:text-sm leading-tight">Fast 24h Delivery</p>
                                <p className="text-[11px] sm:text-xs text-emerald-100/80">Open daily 7am–11pm</p>
                            </div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                            <CreditCard className="w-5 h-5 text-emerald-300 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-xs sm:text-sm leading-tight">Pay Online or Cash</p>
                                <p className="text-[11px] sm:text-xs text-emerald-100/80">Secure card or at door</p>
                            </div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                            <ShoppingBasket className="w-5 h-5 text-emerald-300 flex-shrink-0" />
                            <div>
                                <p className="font-bold text-xs sm:text-sm leading-tight">Fresh Daily Stock</p>
                                <p className="text-[11px] sm:text-xs text-emerald-100/80">Local neighbourhood store</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Desktop Container */}
            <div className="max-w-[1600px] mx-auto w-full flex flex-col lg:flex-row lg:gap-8 lg:p-8 lg:pt-8 p-4 sm:p-6">
                
                {/* Left Sidebar - Categories list (desktop only) */}
                <aside className="hidden lg:block w-72 flex-shrink-0 self-start sticky z-20 transition-all duration-300 pt-4" style={{ top: 'var(--header-offset, 112px)' }}>
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 max-h-[calc(100vh-8rem)] overflow-y-auto custom-scrollbar">
                        <h2 className="text-xl font-extrabold text-slate-800 mb-6">Categories</h2>
                        <ul className="space-y-2">
                            <li>
                                <button
                                    onClick={() => handleCategoryClick('All')}
                                    className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${selectedCategory === 'All'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                                        : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                >
                                    All Products
                                </button>
                            </li>
                            {categories.map((cat) => (
                                <li key={cat.id}>
                                    <button
                                        onClick={() => handleCategoryClick(cat.name)}
                                        className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${selectedCategory === cat.name
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                                            : 'text-slate-600 hover:bg-slate-50'
                                            }`}
                                    >
                                        {cat.name}
                                    </button>
                                    {selectedCategory === cat.name && cat.subcategories.length > 0 && (
                                        <ul className="mt-2 ml-4 space-y-1 border-l-2 border-emerald-100 pl-4 py-2">
                                            {cat.subcategories.map((sub: string) => (
                                                <li key={sub}>
                                                    <button
                                                        onClick={() => setSelectedSubcategory(sub)}
                                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-all ${selectedSubcategory === sub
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
                            <li className="pt-2 border-t border-gray-100 mt-2">
                                <button
                                    onClick={() => handleCategoryClick('Special Offers')}
                                    className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${selectedCategory === 'Special Offers'
                                        ? 'bg-red-50 text-red-700 border border-red-200 shadow-sm'
                                        : 'text-red-600 hover:bg-red-50'
                                        }`}
                                >
                                    <Tag className="w-5 h-5" /> Special Offers
                                </button>
                            </li>
                        </ul>
                    </div>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 min-w-0">
                    <div ref={productsTopRef} />

                    {/* Mobile Sticky Category Filter Bar (always accessible while scrolling) */}
                    <div
                        className="lg:hidden sticky z-30 -mx-4 px-4 sm:-mx-6 sm:px-6 py-2.5 mb-4 bg-[#f8f9fa]/95 backdrop-blur-md border-b border-gray-200/80 shadow-sm"
                        style={{ top: 'var(--header-offset, 112px)' }}
                    >
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setIsMobileCategoryOpen(true)}
                                className="flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold bg-emerald-600 text-white shadow-sm active:scale-95 transition-all"
                            >
                                <SlidersHorizontal className="w-4 h-4" />
                                <span>Categories</span>
                                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                            </button>

                            <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar snap-x py-0.5 flex-1">
                                <button
                                    onClick={() => handleCategoryClick('All', true)}
                                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all flex-shrink-0 snap-start ${selectedCategory === 'All'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-500 shadow-sm'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500 hover:text-emerald-600'
                                        }`}
                                >
                                    All Products
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat.id}
                                        onClick={() => handleCategoryClick(cat.name, true)}
                                        className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all flex-shrink-0 snap-start ${selectedCategory === cat.name
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-500 shadow-sm'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-500 hover:text-emerald-600'
                                            }`}
                                    >
                                        {cat.name}
                                    </button>
                                ))}
                                <button
                                    onClick={() => handleCategoryClick('Special Offers', true)}
                                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all flex-shrink-0 snap-start flex items-center gap-1 ${selectedCategory === 'Special Offers'
                                        ? 'bg-red-600 text-white border-red-600 shadow-sm'
                                        : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                                        }`}
                                >
                                    <Tag className="w-3.5 h-3.5" /> Special Offers
                                </button>
                            </div>
                        </div>

                        {/* Subcategory Pills inside sticky mobile bar */}
                        {selectedCategory !== 'All' && activeSubcategories.length > 0 && (
                            <div className="flex gap-2 mt-2 overflow-x-auto pb-0.5 custom-scrollbar snap-x">
                                <button
                                    onClick={() => {
                                        setSelectedSubcategory(null);
                                        setTimeout(scrollToProductsTop, 50);
                                    }}
                                    className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold border transition-all flex-shrink-0 snap-start ${selectedSubcategory === null
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                >
                                    All {selectedCategory}
                                </button>
                                {activeSubcategories.map((sub: string) => (
                                    <button
                                        key={sub}
                                        onClick={() => {
                                            setSelectedSubcategory(sub);
                                            setTimeout(scrollToProductsTop, 50);
                                        }}
                                        className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold border transition-all flex-shrink-0 snap-start ${selectedSubcategory === sub
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white text-slate-600 border-slate-200'
                                            }`}
                                    >
                                        {sub}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Sticky Search and Title Header */}
                    <div className="lg:sticky z-20 lg:bg-[#f8f9fa] lg:pb-4 lg:pt-4 transition-all duration-300" style={{ top: 'var(--header-offset, 112px)' }}>
                        {/* Search Header */}
                        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col justify-between gap-4 mb-6">
                            <div className="relative w-full">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-600" />
                                <input
                                    type="text"
                                    placeholder="Search thousands of products..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSearchQuery(val);
                                        if (val.trim().length > 0 && selectedCategory !== 'All') {
                                            setSelectedCategory('All');
                                            setSelectedSubcategory(null);
                                        }
                                    }}
                                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-emerald-100 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium text-slate-800 placeholder:text-slate-400 outline-none"
                                />
                            </div>
                        </div>

                        {/* Products Grid Title */}
                        <h1 className="text-2xl font-extrabold text-slate-900 lg:mb-2 mb-6">
                            {selectedSubcategory ? `${selectedSubcategory} (${filteredProducts.length})`
                                : selectedCategory !== 'All' ? `${selectedCategory} (${filteredProducts.length})`
                                    : `All Products (${filteredProducts.length})`}
                        </h1>
                    </div>

                    {filteredProducts.length === 0 ? (
                        <div className="bg-white rounded-3xl p-16 text-center border border-gray-100 shadow-sm">
                            <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Search className="h-10 w-10 text-emerald-600" />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-800 mb-2">No products found</h3>
                            <p className="text-slate-500 text-lg">Try adjusting your search or category filter to find what you're looking for.</p>
                            <button
                                onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setSelectedSubcategory(null); }}
                                className="mt-8 px-8 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/20 transition-all active:scale-95"
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <div className={`grid gap-3 sm:gap-4 lg:gap-5 ${items.length > 0 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'}`}>
                            {filteredProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    )}
                </main>

                {/* Right Sidebar - Desktop Cart (inside flex-row so it stays pinned on the right) */}
                <CartSidebar />
            </div>

            {/* Mobile Category Filter Bottom Sheet */}
            {isMobileCategoryOpen && (
                <div className="lg:hidden fixed inset-0 z-[70] flex flex-col justify-end">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setIsMobileCategoryOpen(false)}
                    />
                    <div className="relative bg-white rounded-t-3xl shadow-2xl max-h-[82vh] flex flex-col z-10 overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                                <SlidersHorizontal className="w-5 h-5 text-emerald-600" />
                                Browse Categories
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsMobileCategoryOpen(false)}
                                className="p-2 rounded-full hover:bg-gray-100 text-slate-500"
                                aria-label="Close categories"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="overflow-y-auto p-4 space-y-2 custom-scrollbar">
                            <button
                                onClick={() => handleCategoryClick('All', true)}
                                className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${selectedCategory === 'All'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'text-slate-700 hover:bg-slate-50'
                                    }`}
                            >
                                All Products
                            </button>

                            {categories.map((cat) => (
                                <div key={cat.id}>
                                    <button
                                        onClick={() => handleCategoryClick(cat.name, true)}
                                        className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all ${selectedCategory === cat.name
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : 'text-slate-700 hover:bg-slate-50'
                                            }`}
                                    >
                                        {cat.name}
                                    </button>
                                    {cat.subcategories.length > 0 && selectedCategory === cat.name && (
                                        <div className="mt-1.5 ml-4 pl-3 border-l-2 border-emerald-100 space-y-1">
                                            {cat.subcategories.map((sub: string) => (
                                                <button
                                                    key={sub}
                                                    onClick={() => {
                                                        setSelectedSubcategory(sub);
                                                        setIsMobileCategoryOpen(false);
                                                        setTimeout(scrollToProductsTop, 50);
                                                    }}
                                                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-semibold transition-all ${selectedSubcategory === sub
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                                                        }`}
                                                >
                                                    {sub}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}

                            <div className="pt-2 border-t border-gray-100 mt-2">
                                <button
                                    onClick={() => handleCategoryClick('Special Offers', true)}
                                    className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${selectedCategory === 'Special Offers'
                                        ? 'bg-red-50 text-red-700 border border-red-200'
                                        : 'text-red-600 hover:bg-red-50'
                                        }`}
                                >
                                    <Tag className="w-5 h-5" /> Special Offers
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

