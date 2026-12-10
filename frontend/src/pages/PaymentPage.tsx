import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PaymentProcessor from '../components/Payment';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ordersApi } from '../utils/api';
import { Loader2, ArrowLeft, AlertCircle } from 'lucide-react';

interface OrderDetails {
  id: number;
  total_amount: number;
  items: Array<{
    id: number;
    name: string;
    quantity: number;
    price: number;
  }>;
  status: string;
  created_at: string;
  farmer_name?: string;
  delivery_address?: string;
}

const PaymentPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { user } = useAuth();
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (!orderId) {
      setError('Invalid order ID');
      setLoading(false);
      return;
    }

    fetchOrderDetails();
  }, [orderId, user]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const data = await ordersApi.get(parseInt(orderId || ''));
      
      const mappedDetails: OrderDetails = {
        id: data.order_id,
        total_amount: parseFloat(data.total_amount as any) || 0,
        status: data.current_status,
        created_at: data.created_at,
        items: data.items.map((item) => ({
          id: item.order_item_id,
          name: item.product.name,
          quantity: parseFloat(item.quantity as any) || 0,
          price: parseFloat(item.price_at_purchase as any) || 0,
        })),
        farmer_name: undefined, 
      };
      setOrderDetails(mappedDetails);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to load order details';
      setError(errorMessage);
      console.error('Error fetching order details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    clearCart();
    // Show success notification
    const notification = document.createElement('div');
    notification.className =
      'fixed top-24 right-4 bg-sage text-white px-6 py-4 rounded-xl shadow-xl z-50 animate-slide-up';
    notification.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="text-2xl">✓</span>
        <div>
          <p class="font-bold font-heading">Payment Successful!</p>
          <p class="text-sm text-white/80">Your order has been placed successfully.</p>
        </div>
      </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
      navigate('/orders'); // Redirect to orders page after success
    }, 3000);
  };

  const handlePaymentError = (errorMsg: string) => {
    setError(errorMsg);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-offwhite flex flex-col items-center justify-center text-muted gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-terracotta" />
        <p className="text-lg font-medium">Loading secure checkout...</p>
      </div>
    );
  }

  if (error || !orderId) {
    return (
      <div className="min-h-screen bg-offwhite flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-border p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-danger" />
          </div>
          <h2 className="font-heading text-2xl font-bold text-black mb-2">Payment Error</h2>
          <p className="text-muted mb-6">{error || 'Invalid order'}</p>
          <button
            onClick={() => navigate('/orders')}
            className="w-full bg-terracotta text-white px-6 py-3 rounded-xl font-semibold hover:bg-terracotta-dark transition-colors"
          >
            Return to Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-offwhite py-12 pt-24">
      <div className="max-w-[1000px] mx-auto px-4 md:px-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 text-muted hover:text-terracotta flex items-center gap-2 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Cart
        </button>

        <div className="grid md:grid-cols-12 gap-6 lg:gap-8">
          {/* Order Summary - Left Column */}
          <div className="md:col-span-5">
            <div className="bg-white rounded-2xl shadow-xs border border-border p-6 sticky top-28">
              <h3 className="font-heading text-lg font-bold text-black mb-5 pb-3 border-b border-light">
                Order Summary
              </h3>

              <div className="space-y-3 mb-5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Order ID:</span>
                  <span className="font-semibold text-black">#{orderId}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-muted">Items:</span>
                  <span className="font-semibold text-black">
                    {orderDetails?.items?.length || 0}
                  </span>
                </div>

                <div className="flex justify-between text-sm items-center">
                  <span className="text-muted">Status:</span>
                  <span className="px-2.5 py-1 bg-amber/10 text-amber rounded-full text-xs font-semibold border border-amber/20 uppercase tracking-wide">
                    {orderDetails?.status || 'PENDING'}
                  </span>
                </div>

                {orderDetails?.farmer_name && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Farmer:</span>
                    <span className="font-semibold text-black">{orderDetails.farmer_name}</span>
                  </div>
                )}
              </div>

              {/* Items List */}
              {orderDetails?.items && orderDetails.items.length > 0 && (
                <div className="border-t border-light pt-4">
                  <h4 className="font-semibold text-xs text-muted uppercase tracking-wider mb-3">Items in Order:</h4>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-2">
                    {orderDetails.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm bg-offwhite p-3 rounded-xl border border-light"
                      >
                        <div className="flex-1 pr-2">
                          <p className="font-semibold text-black leading-tight">{item.name}</p>
                          <p className="text-xs text-muted mt-0.5">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold text-black whitespace-nowrap">
                          KSh {(item.price * item.quantity).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total */}
              <div className="border-t border-light mt-5 pt-5">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black">Total:</span>
                  <span className="text-2xl font-heading font-bold text-sage">
                    KSh {orderDetails?.total_amount?.toLocaleString('en-KE', { minimumFractionDigits: 2 }) || '0.00'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Processor - Right Column */}
          <div className="md:col-span-7">
            {orderDetails && (
              <PaymentProcessor
                orderId={parseInt(orderId)}
                amount={orderDetails.total_amount}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;