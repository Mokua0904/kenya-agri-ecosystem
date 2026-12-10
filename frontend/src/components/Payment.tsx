import React, { useState } from 'react';
import { capturePayment } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { Smartphone, CreditCard, Building2, Banknote, ShieldCheck, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';

interface PaymentProcessorProps {
  orderId: number;
  amount: number;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ElementType;
  description: string;
}

const PaymentProcessor: React.FC<PaymentProcessorProps> = ({
  orderId,
  amount,
  onSuccess,
  onError,
}) => {
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [error, setError] = useState<string>('');
  const navigate = useNavigate();

  // Updated for Kenyan and International B2B payments
  const paymentMethods: PaymentMethod[] = [
    {
      id: 'mpesa',
      name: 'M-Pesa',
      icon: Smartphone,
      description: 'Pay via Safaricom M-Pesa STK Push',
    },
    {
      id: 'card',
      name: 'Credit/Debit Card',
      icon: CreditCard,
      description: 'Visa, Mastercard (International)',
    },
    {
      id: 'bank_transfer',
      name: 'Bank Transfer (SWIFT)',
      icon: Building2,
      description: 'For large B2B export transactions',
    },
    {
      id: 'cod',
      name: 'Cash on Delivery',
      icon: Banknote,
      description: 'Pay upon local collection/delivery',
    },
  ];

  const handlePayment = async () => {
    if (!selectedMethod) {
      setError('Please select a payment method');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Generate a mock transaction ID (In production, this comes from Stripe/M-Pesa)
      const transactionId = `TXN${Date.now()}${Math.random()
        .toString(36)
        .substring(2, 9)
        .toUpperCase()}`;

      // Simulate payment gateway processing (e.g., M-Pesa prompt, Stripe 3D Secure)
      await simulatePaymentGateway(selectedMethod);

      // Capture payment on backend
      const response = await capturePayment({
        order_id: orderId,
        transaction_id: transactionId,
        payment_method: selectedMethod,
      });

      console.log('Payment captured successfully:', response);

      // Show success message
      if (onSuccess) {
        onSuccess();
      }

      // Redirect to order tracking page
      setTimeout(() => {
        navigate(`/orders/${orderId}`, {
          state: { paymentSuccess: true, transactionId },
        });
      }, 1000);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Payment failed. Please try again.';
      console.error('Payment error:', error);
      setError(errorMessage);

      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const simulatePaymentGateway = async (method: string): Promise<void> => {
    // Simulate payment processing delay
    const delay = method === 'cod' ? 500 : 2000;
    await new Promise((resolve) => setTimeout(resolve, delay));

    // Simulate random failure for testing (10% chance)
    if (Math.random() < 0.1 && method !== 'cod') {
      throw new Error('Payment gateway timeout. Please try again.');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-border p-6 md:p-8">
      <div className="mb-6">
        <h2 className="font-heading text-2xl font-bold text-black mb-1">Complete Payment</h2>
        <p className="text-muted text-sm">Order ID: #{orderId}</p>
      </div>

      {/* Amount Display */}
      <div className="mb-8 p-6 bg-sage/5 rounded-2xl border border-sage/20 text-center">
        <p className="text-sm text-muted mb-1 uppercase tracking-wider font-semibold">Total Amount Due</p>
        <p className="text-4xl font-heading font-bold text-sage">
          KSh {amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
        </p>
      </div>

      {/* Payment Methods */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-black mb-3 uppercase tracking-wider">
          Select Payment Method
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {paymentMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => {
                setSelectedMethod(method.id);
                setError('');
              }}
              disabled={loading}
              className={`p-4 border-2 rounded-xl flex items-start gap-3 transition-all text-left relative ${
                selectedMethod === method.id
                  ? 'border-terracotta bg-terracotta/5 shadow-sm'
                  : 'border-border hover:border-terracotta/30 hover:bg-offwhite'
              } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                selectedMethod === method.id ? 'bg-terracotta text-white' : 'bg-offwhite text-muted'
              }`}>
                <method.icon className="w-5 h-5" />
              </div>
              <div className="flex-1 pr-6">
                <p className={`font-semibold ${selectedMethod === method.id ? 'text-terracotta' : 'text-black'}`}>
                  {method.name}
                </p>
                <p className="text-xs text-muted mt-0.5 leading-tight">{method.description}</p>
              </div>
              {selectedMethod === method.id && (
                <CheckCircle2 className="w-5 h-5 text-terracotta absolute top-4 right-4" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-danger/5 border border-danger/20 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <p className="text-danger text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Payment Button */}
      <button
        onClick={handlePayment}
        disabled={loading || !selectedMethod}
        className={`w-full py-4 px-6 rounded-xl font-heading font-semibold text-white text-lg transition-all flex items-center justify-center gap-2 ${
          loading || !selectedMethod
            ? 'bg-border text-muted cursor-not-allowed shadow-none'
            : 'bg-terracotta hover:bg-terracotta-dark active:scale-[0.98] shadow-md hover:shadow-lg'
        }`}
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing Payment...
          </>
        ) : (
          `Pay KSh ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`
        )}
      </button>

      {/* Security Info */}
      <div className="mt-8 pt-6 border-t border-light">
        <div className="flex items-center justify-center gap-2 text-sm text-muted">
          <ShieldCheck className="w-5 h-5 text-sage" />
          <p className="font-medium">Secure 256-bit encrypted payment gateway</p>
        </div>
      </div>
    </div>
  );
};

export default PaymentProcessor;