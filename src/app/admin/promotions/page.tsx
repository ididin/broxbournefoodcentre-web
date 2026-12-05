'use client';

import { useState, useEffect } from 'react';
import { Search, Loader2, Save, X, Tag, Calendar, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import {
    getPromotionStatus,
    formatPromoDateRange,
    toDateInputValue,
    type PromotionStatus,
} from '@/lib/promo';

interface ProductVariant {
    id?: string;
    weightLabel: string;
    price: number;
    promoPrice?: number | null;
}

interface Product {
    id: string;
    name: string;
    price: number;
    promoPrice?: number | null;
    isPromoted: boolean;
    promoStartDate?: string | null;
    promoEndDate?: string | null;
    sellType: 'PIECE' | 'WEIGHT';
    variants: ProductVariant[];
    imageUrl?: string | null;
    categoryRef?: { name: string };
}

type StatusFilter = 'PROMOTED' | 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'ALL';

export default function PromotionsAdmin() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [startDateInput, setStartDateInput] = useState('');
    const [endDateInput, setEndDateInput] = useState('');
    const [dateError, setDateError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('PROMOTED');

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await fetch('/api/admin/products');
            const data = await res.json();
            setProducts(data);
        } catch (error) {
            console.error('Failed to fetch products', error);
        } finally {
            setLoading(false);
        }
    };

    const openEditModal = (product: Product) => {
        setEditingProduct({
            ...product,
            variants: product.variants ? product.variants.map((v) => ({ ...v })) : [],
        });
        setStartDateInput(toDateInputValue(product.promoStartDate));
        setEndDateInput(toDateInputValue(product.promoEndDate));
        setDateError(null);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingProduct) return;

        if (startDateInput && endDateInput && endDateInput < startDateInput) {
            setDateError('End date cannot be earlier than start date.');
            return;
        }

        setDateError(null);
        setSaving(true);
        try {
            const res = await fetch('/api/admin/products', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: editingProduct.id,
                    isPromoted: editingProduct.isPromoted,
                    price: editingProduct.price,
                    promoPrice: editingProduct.promoPrice,
                    promoStartDate: startDateInput || null,
                    promoEndDate: endDateInput || null,
                    sellType: editingProduct.sellType,
                    variants: editingProduct.variants,
                }),
            });
            if (res.ok) {
                await fetchProducts();
                setEditingProduct(null);
            } else {
                const err = await res.json().catch(() => ({}));
                setDateError(err.error || 'Failed to save promotion.');
            }
        } catch (error) {
            console.error('Failed to save promotion', error);
            setDateError('Failed to save promotion.');
        } finally {
            setSaving(false);
        }
    };

    const togglePromoteQuick = async (product: Product, isPromoted: boolean) => {
        try {
            const res = await fetch('/api/admin/products', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: product.id, isPromoted }),
            });
            if (res.ok) {
                setProducts(products.map((p) => (p.id === product.id ? { ...p, isPromoted } : p)));
            }
        } catch (error) {
            console.error('Failed to toggle promotion', error);
        }
    };

    const counts = products.reduce(
        (acc, p) => {
            const st = getPromotionStatus(p);
            if (p.isPromoted) acc.PROMOTED++;
            if (st === 'ACTIVE') acc.ACTIVE++;
            if (st === 'SCHEDULED') acc.SCHEDULED++;
            if (st === 'EXPIRED') acc.EXPIRED++;
            acc.ALL++;
            return acc;
        },
        { PROMOTED: 0, ACTIVE: 0, SCHEDULED: 0, EXPIRED: 0, ALL: 0 }
    );

    const filteredProducts = products.filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
        const st = getPromotionStatus(p);
        let matchesFilter = true;
        if (statusFilter === 'PROMOTED') matchesFilter = p.isPromoted;
        else if (statusFilter === 'ACTIVE') matchesFilter = st === 'ACTIVE';
        else if (statusFilter === 'SCHEDULED') matchesFilter = st === 'SCHEDULED';
        else if (statusFilter === 'EXPIRED') matchesFilter = st === 'EXPIRED';
        return matchesSearch && matchesFilter;
    });

    const renderStatusBadge = (status: PromotionStatus) => {
        if (status === 'ACTIVE') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3" /> Active
                </span>
            );
        }
        if (status === 'SCHEDULED') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    <Clock className="w-3 h-3" /> Scheduled
                </span>
            );
        }
        if (status === 'EXPIRED') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                    <AlertCircle className="w-3 h-3" /> Expired
                </span>
            );
        }
        return <span className="text-xs text-gray-400">Inactive</span>;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Promotions Management</h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Manage special offers, discounts, and scheduled date-range promotions
                    </p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center shadow-sm">
                <div className="relative flex-1 max-w-md w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search products..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                    {(
                        [
                            { key: 'PROMOTED', label: 'Promoted' },
                            { key: 'ACTIVE', label: 'Active Now' },
                            { key: 'SCHEDULED', label: 'Scheduled' },
                            { key: 'EXPIRED', label: 'Expired' },
                            { key: 'ALL', label: 'All Products' },
                        ] as { key: StatusFilter; label: string }[]
                    ).map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                statusFilter === tab.key
                                    ? 'bg-black text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                            {tab.label} ({counts[tab.key]})
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Product</th>
                                <th className="px-6 py-3 font-semibold">Type</th>
                                <th className="px-6 py-3 font-semibold">Current Price</th>
                                <th className="px-6 py-3 font-semibold">Schedule &amp; Status</th>
                                <th className="px-6 py-3 font-semibold text-center">Promoted</th>
                                <th className="px-6 py-3 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredProducts.map((product) => {
                                const status = getPromotionStatus(product);
                                const dateRangeLabel = formatPromoDateRange(
                                    product.promoStartDate,
                                    product.promoEndDate
                                );
                                return (
                                    <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {product.imageUrl ? (
                                                    <img
                                                        src={product.imageUrl}
                                                        alt={product.name}
                                                        className="w-10 h-10 rounded-md object-cover border"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center border">
                                                        <Tag className="w-4 h-4 text-gray-400" />
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-bold text-gray-900">{product.name}</div>
                                                    <div className="text-xs text-gray-500">
                                                        {product.categoryRef?.name}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-xs font-semibold">
                                                {product.sellType}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {product.sellType === 'PIECE' ? (
                                                <div>
                                                    {product.isPromoted && product.promoPrice ? (
                                                        <>
                                                            <span className="text-xs text-gray-400 line-through mr-2">
                                                                £{product.price.toFixed(2)}
                                                            </span>
                                                            <span className="font-semibold text-emerald-600">
                                                                £{product.promoPrice.toFixed(2)}
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <span className="font-semibold text-emerald-600">
                                                            £{product.price.toFixed(2)}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-xs text-gray-500">
                                                    {product.variants?.length || 0} variants
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <div>{renderStatusBadge(status)}</div>
                                                {product.isPromoted && (
                                                    <div className="text-xs text-gray-500 flex items-center gap-1">
                                                        <Calendar className="w-3 h-3 text-gray-400" />
                                                        {dateRangeLabel || 'Always on (no date limit)'}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="sr-only peer"
                                                    checked={product.isPromoted}
                                                    onChange={(e) => togglePromoteQuick(product, e.target.checked)}
                                                />
                                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                                            </label>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => openEditModal(product)}
                                                className="px-3 py-1.5 bg-black text-white rounded-md text-sm font-medium hover:bg-gray-800"
                                            >
                                                Manage Promo
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredProducts.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                        No products found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Promotion Management Modal */}
            {editingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div>
                                <h3 className="font-bold text-lg">Manage Promotion</h3>
                                <p className="text-xs text-gray-500">{editingProduct.name}</p>
                            </div>
                            <button
                                onClick={() => setEditingProduct(null)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
                            <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                                <div>
                                    <h4 className="font-bold text-emerald-900">Enable Promotion</h4>
                                    <p className="text-xs text-emerald-700 mt-1">
                                        Display this product in Special Offers during the selected dates.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={editingProduct.isPromoted}
                                        onChange={(e) =>
                                            setEditingProduct({ ...editingProduct, isPromoted: e.target.checked })
                                        }
                                    />
                                    <div className="w-11 h-6 bg-emerald-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                </label>
                            </div>

                            {/* Date Range Section */}
                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-semibold text-sm text-gray-800 flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4 text-emerald-600" />
                                        Promotion Date Range
                                    </h4>
                                    {(startDateInput || endDateInput) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStartDateInput('');
                                                setEndDateInput('');
                                                setDateError(null);
                                            }}
                                            className="text-xs text-gray-500 hover:text-gray-800 underline"
                                        >
                                            Clear dates
                                        </button>
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                                            Start Date
                                        </label>
                                        <input
                                            type="date"
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            value={startDateInput}
                                            onChange={(e) => {
                                                setStartDateInput(e.target.value);
                                                setDateError(null);
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                                            End Date
                                        </label>
                                        <input
                                            type="date"
                                            min={startDateInput || undefined}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                            value={endDateInput}
                                            onChange={(e) => {
                                                setEndDateInput(e.target.value);
                                                setDateError(null);
                                            }}
                                        />
                                    </div>
                                </div>
                                {dateError && (
                                    <p className="text-xs text-red-600 font-medium">{dateError}</p>
                                )}
                                <p className="text-[11px] text-gray-500">
                                    Leave empty for an always-on promotion. End date stays active until 23:59 on that day.
                                </p>
                            </div>

                            {editingProduct.sellType === 'PIECE' ? (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold mb-1 text-gray-700">
                                            Normal Price (£)
                                        </label>
                                        <input
                                            required
                                            type="number"
                                            step="0.01"
                                            className="w-full px-3 py-2 border rounded-md"
                                            value={editingProduct.price}
                                            onChange={(e) =>
                                                setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                                            }
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold mb-1 text-emerald-700">
                                            Promo Price (£)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            className="w-full px-3 py-2 border-2 border-emerald-500 rounded-md"
                                            placeholder="e.g. 5.99"
                                            value={editingProduct.promoPrice || ''}
                                            onChange={(e) =>
                                                setEditingProduct({
                                                    ...editingProduct,
                                                    promoPrice: e.target.value ? Number(e.target.value) : null,
                                                })
                                            }
                                        />
                                        <p className="text-[10px] text-emerald-600/70 mt-1">
                                            Leave empty to disable discount.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <h4 className="font-semibold text-gray-800 border-b pb-2">Variant Prices</h4>
                                    {editingProduct.variants.map((variant, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg border"
                                        >
                                            <div className="flex-1 font-semibold text-sm">{variant.weightLabel}</div>
                                            <div className="w-24">
                                                <label className="block text-[10px] font-medium text-gray-500 mb-1">
                                                    Normal Price
                                                </label>
                                                <input
                                                    required
                                                    type="number"
                                                    step="0.01"
                                                    className="w-full px-2 py-1.5 border rounded text-sm"
                                                    value={variant.price}
                                                    onChange={(e) => {
                                                        const newVariants = [...editingProduct.variants];
                                                        newVariants[index].price = Number(e.target.value);
                                                        setEditingProduct({ ...editingProduct, variants: newVariants });
                                                    }}
                                                />
                                            </div>
                                            <div className="w-24">
                                                <label className="block text-[10px] font-medium text-emerald-600 mb-1">
                                                    Promo Price
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    className="w-full px-2 py-1.5 border-2 border-emerald-400 rounded text-sm"
                                                    placeholder="Empty"
                                                    value={variant.promoPrice || ''}
                                                    onChange={(e) => {
                                                        const newVariants = [...editingProduct.variants];
                                                        newVariants[index].promoPrice = e.target.value
                                                            ? Number(e.target.value)
                                                            : null;
                                                        setEditingProduct({ ...editingProduct, variants: newVariants });
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={() => setEditingProduct(null)}
                                    className="px-4 py-2 border rounded-lg text-gray-600 font-medium hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-6 py-2 bg-black text-white rounded-lg font-medium flex items-center gap-2 hover:bg-gray-800 disabled:opacity-50"
                                >
                                    {saving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
