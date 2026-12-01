'use client';

import { useState, useEffect, useRef } from 'react';
import { useCartStore } from '@/store/useCartStore';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { PaymentForm, CreditCard } from 'react-square-web-payments-sdk';
import { trackBeginCheckout, trackOrderPurchase } from '@/lib/analytics';
import {
    POSTAL_CITY_MAP,
    SERVED_POSTAL_CODES,
    DELIVERY_AREA_GROUPS,
    DELIVERY_POSTCODES_SHORT,
    extractServedPostcodePrefix,
} from '@/lib/delivery-areas';

export default function CheckoutPage() {
    const { items, getTotalPrice, clearCart, removeItem } = useCartStore();
    const router = useRouter();
    const { data: session, status } = useSession();
    
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        addressLine: '',
        postalCode: '',
        serviceArea: '',
        deliveryTime: '',
        paymentMethod: 'CASH', // or CREDIT_CARD, SQUARE_ONLINE
    });
    
    const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [orderNumber, setOrderNumber] = useState<string | null>(null);
    const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
    const hasTrackedCheckout = useRef(false);

    useEffect(() => {
        if (!hasTrackedCheckout.current && items.length > 0 && !isSuccess) {
            hasTrackedCheckout.current = true;
            trackBeginCheckout(items, getTotalPrice());
        }
    }, [items, isSuccess, getTotalPrice]);

    useEffect(() => {
        if (status === 'authenticated') {
            if (session.user) {
                setFormData(prev => ({
                    ...prev,
                    name: prev.name || session.user.name || '',
                    email: prev.email || session.user.email || ''
                }));
            }
            fetch('/api/profile')
                .then(res => res.json())
                .then(data => {
                    if (data.addresses && data.addresses.length > 0) {
                        setSavedAddresses(data.addresses);
                        const defaultAddress = data.addresses.find((a: any) => a.isDefault);
                        if (defaultAddress) {
                            handleSelectAddress(defaultAddress.id, data.addresses);
                        }
                    }
                })
                .catch(err => console.error('Error fetching profile:', err));
        }
    }, [status, session]);

    const handleSelectAddress = (addressId: string, addressList = savedAddresses) => {
        if (!addressId) return;
        
        setSelectedAddressId(addressId);
        
        if (addressId === 'new') {
            setFormData(prev => ({
                ...prev,
                addressLine: '',
                postalCode: '',
                serviceArea: '',
                city: ''
                // keep name/email/phone from session or previous input
            }));
            return;
        }

        const address = addressList.find(a => a.id === addressId);
        if (address) {
            let sArea = '';
            let pCode = address.postalCode || '';
            if (SERVED_POSTAL_CODES.includes(pCode)) {
                sArea = pCode;
                pCode = '';
            } else {
                sArea = address.serviceArea || extractServedPostcodePrefix(pCode);
            }

            setFormData(prev => ({
                ...prev,
                name: address.name || prev.name,
                email: address.email || prev.email,
                phone: address.phone || prev.phone,
                addressLine: address.addressLine || '',
                postalCode: pCode,
                serviceArea: sArea,
                city: address.city || ''
            }));
        }
    };

    const processOrder = async (squareToken?: string) => {
        if (!formData.serviceArea) {
            alert('Please select a valid service area.');
            return;
        }
        if (!formData.postalCode) {
            alert('Please enter a valid postal code.');
            return;
        }

        setIsSubmitting(true);

        const subtotal = getTotalPrice();
        const deliveryFee = subtotal >= 50 ? 0 : 6.99;
        const totalAmount = subtotal + deliveryFee;

        const city = POSTAL_CITY_MAP[formData.serviceArea] || 'UK';
        const fullAddress = `${formData.addressLine}, ${formData.postalCode}, ${city}, UK`;

        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    guestEmail: formData.email,
                    deliveryAddress: fullAddress,
                    deliveryTimePref: formData.deliveryTime,
                    paymentMethod: formData.paymentMethod,
                    totalAmount: totalAmount,
                    items: items,
                    squareToken // Optional, only passed if SQUARE_ONLINE
                })
            });

            if (res.ok) {
                const data = await res.json();
                trackOrderPurchase({
                    orderNumber: data.orderNumber || `BFC-${Date.now()}`,
                    totalAmount,
                    deliveryFee,
                    paymentMethod: formData.paymentMethod,
                    items,
                    customer: {
                        email: formData.email,
                        phone: formData.phone,
                        name: formData.name,
                        postalCode: formData.postalCode,
                        city,
                    },
                });
                setOrderNumber(data.orderNumber);
                setIsSuccess(true);
                clearCart();
            } else {
                const errorData = await res.json();
                if (Array.isArray(errorData.missingItemIds) && errorData.missingItemIds.length > 0) {
                    errorData.missingItemIds.forEach((id: string) => removeItem(id));
                }
                alert(`Order could not be placed. ${errorData.error || 'Please try again.'}`);
            }
        } catch (error) {
            console.error('Checkout error:', error);
            alert('A network error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Standard submit for Cash or Card on Delivery
        if (formData.paymentMethod !== 'SQUARE_ONLINE') {
            await processOrder();
        }
    };

    if (isSuccess) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-20 text-center">
                <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </div>
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-emerald-800 mb-4">Order Confirmed!</h1>
                <p className="text-xl text-gray-600 mb-4">Thank you for your order, {formData.name}. We will deliver it to {formData.postalCode} within 24 hours.</p>
                {orderNumber && (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 mb-8 inline-block">
                        <p className="text-sm text-gray-500 mb-1">Your Order Number</p>
                        <p className="text-2xl font-bold tracking-wider">{orderNumber}</p>
                        <p className="text-sm text-gray-500 mt-2">You can use this number to track your order.</p>
                    </div>
                )}
                <div>
                    <button onClick={() => router.push('/')} className="bg-black text-white px-8 py-3 rounded-xl font-bold hover:bg-gray-800 transition mr-4">Return to Home</button>
                    {orderNumber && (
                        <button onClick={() => router.push(`/order-tracking?orderNumber=${orderNumber}`)} className="bg-white border-2 border-black text-black px-8 py-3 rounded-xl font-bold hover:bg-gray-50 transition">Track Order</button>
                    )}
                </div>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-20 text-center">
                <h1 className="text-3xl font-bold mb-4">Your Cart is Empty</h1>
                <button onClick={() => router.push('/shop')} className="bg-black text-white px-8 py-3 rounded-full font-bold">Go Shopping</button>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h1 className="text-3xl font-bold mb-8">Checkout</h1>

            <div className="flex flex-col lg:flex-row gap-12">
                <div className="flex-1">
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                        {savedAddresses.length > 0 && (
                            <div>
                                <h2 className="text-xl font-bold border-b pb-2 mb-4">Saved Addresses</h2>
                                <select 
                                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none bg-white mb-4"
                                    value={selectedAddressId}
                                    onChange={(e) => handleSelectAddress(e.target.value)}
                                >
                                    <option value="new">-- Use a different address --</option>
                                    {savedAddresses.map(addr => (
                                        <option key={addr.id} value={addr.id}>
                                            {addr.title} - {addr.addressLine}, {addr.postalCode}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <h2 className="text-xl font-bold border-b pb-2 mb-4">Contact Information</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                    <input required type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                    <input required type="email" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                                </div>
                            </div>
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                <input required type="tel" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                            </div>
                        </div>

                        <div className="pt-4">
                            <h2 className="text-xl font-bold border-b pb-2 mb-4">Delivery Details</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                                    <input required type="text" placeholder="House number and street name" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.addressLine} onChange={e => setFormData({ ...formData, addressLine: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Service Area</label>
                                    <select required className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none bg-white" value={formData.serviceArea} onChange={e => setFormData({ ...formData, serviceArea: e.target.value })}>
                                        <option value="" disabled>Select area</option>
                                        {DELIVERY_AREA_GROUPS.map(group => (
                                            <optgroup key={group.label} label={group.label}>
                                                {group.codes.map(code => (
                                                    <option key={code} value={code}>{code} — {POSTAL_CITY_MAP[code]}</option>
                                                ))}
                                            </optgroup>
                                        ))}
                                    </select>
                                    <p className="text-xs text-emerald-600 mt-1">We deliver to {DELIVERY_POSTCODES_SHORT}.</p>
                                </div>
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
                                <input required type="text" placeholder="e.g. EN10 6RF, SG13 8AB, CM18 7XY" className="w-full md:w-1/2 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.postalCode} onChange={e => setFormData({ ...formData, postalCode: e.target.value })} />
                            </div>

                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Delivery Time (Optional)</label>
                                <input type="time" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none" value={formData.deliveryTime} onChange={e => setFormData({ ...formData, deliveryTime: e.target.value })} />
                            </div>
                        </div>

                        <div className="pt-4">
                            <h2 className="text-xl font-bold border-b pb-2 mb-4">Payment Method</h2>
                            <div className="space-y-3">
                                <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition">
                                    <input type="radio" name="paymentMethod" value="CASH" checked={formData.paymentMethod === 'CASH'} onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })} className="w-5 h-5 text-black border-gray-300 focus:ring-black" />
                                    <span className="ml-3 font-medium">Cash on Delivery</span>
                                </label>
                                <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition">
                                    <input type="radio" name="paymentMethod" value="SQUARE_ONLINE" checked={formData.paymentMethod === 'SQUARE_ONLINE'} onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })} className="w-5 h-5 text-black border-gray-300 focus:ring-black" />
                                    <span className="ml-3 font-medium">Pay Online</span>
                                </label>
                            </div>
                        </div>

                        {formData.paymentMethod !== 'SQUARE_ONLINE' && (
                            <button disabled={isSubmitting} type="submit" className="w-full py-4 mt-8 bg-black text-white rounded-xl font-bold text-lg hover:bg-gray-900 transition flex justify-center items-center disabled:opacity-50">
                                {isSubmitting ? <span className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></span> : 'Place Order'}
                            </button>
                        )}
                    </form>
                    
                    {formData.paymentMethod === 'SQUARE_ONLINE' && (
                        <div className="mt-8 bg-white p-8 rounded-2xl shadow-sm border border-gray-100 relative">
                            <h2 className="text-xl font-bold border-b pb-2 mb-6">Enter Card Details</h2>
                            {isSubmitting ? (
                                <div className="w-full py-4 bg-gray-100 rounded-xl flex justify-center items-center">
                                    <span className="animate-spin rounded-full h-6 w-6 border-b-2 border-black"></span>
                                    <span className="ml-2 font-medium">Processing Payment...</span>
                                </div>
                            ) : (
                                <div className="min-h-[150px]">
                                    {process.env.NEXT_PUBLIC_SQUARE_APP_ID && process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID ? (
                                        <div className="square-payment-container">
                                            <PaymentForm
                                                applicationId={process.env.NEXT_PUBLIC_SQUARE_APP_ID}
                                                locationId={process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID}
                                                cardTokenizeResponseReceived={async (token, verifiedBuyer) => {
                                                    if (token.status === 'OK' && token.token) {
                                                        await processOrder(token.token);
                                                    } else {
                                                        alert('Payment could not be validated. Please check your details.');
                                                    }
                                                }}
                                            >
                                                <CreditCard 
                                                    includePostalCode={false}
                                                    buttonProps={{
                                                        css: {
                                                            backgroundColor: '#000000',
                                                            color: '#ffffff',
                                                            fontSize: '1.125rem',
                                                            lineHeight: '1.75rem',
                                                            fontWeight: '700',
                                                            padding: '1rem',
                                                            width: '100%',
                                                            borderRadius: '0.75rem',
                                                            marginTop: '1.5rem',
                                                            cursor: 'pointer',
                                                            transition: 'background-color 0.2s',
                                                            '&:hover': {
                                                                backgroundColor: '#111827',
                                                            },
                                                        }
                                                    }}
                                                />
                                            </PaymentForm>
                                            <div className="flex items-center justify-center mt-4 text-gray-400 text-xs gap-1">
                                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z"/></svg>
                                                <span>Payments secured and processed by Square</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-red-500 p-4 bg-red-50 rounded-lg border border-red-100">
                                            Square API keys are missing in the environment configuration.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="w-full lg:w-96 flex-shrink-0">
                    <div className="bg-gray-50 p-6 rounded-2xl sticky top-24">
                        <h2 className="text-xl font-bold mb-4">Order Summary</h2>
                        <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                            {items.map(item => (
                                <div key={item.id} className="flex gap-4">
                                    <div className="w-16 h-16 bg-white rounded-md overflow-hidden relative flex-shrink-0 border">
                                        {item.imageUrl && <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-sm line-clamp-2">{item.name}</p>
                                        {item.variantName && <p className="text-emerald-600 font-bold text-xs">{item.variantName}</p>}
                                        <p className="text-gray-500 text-sm mt-1">Qty: {item.quantity}</p>
                                    </div>
                                    <div className="font-bold">£{(item.price * item.quantity).toFixed(2)}</div>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-gray-200 pt-4 space-y-2">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>£{getTotalPrice().toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Delivery</span>
                                <span>{getTotalPrice() >= 50 ? 'Free' : '£6.99'}</span>
                            </div>
                            <div className="flex justify-between text-2xl font-bold mt-4 pt-4 border-t">
                                <span>Total</span>
                                <span>£{(getTotalPrice() + (getTotalPrice() >= 50 ? 0 : 6.99)).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
