import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import ReviewSection from '../components/ReviewSection';
import {
  Star, MapPin, CheckCircle2, Users, Leaf, Bug, Microscope,
  Droplets, Shield, CreditCard, Truck, Globe,
  ArrowLeft, MessageSquare, Calendar, Package, TrendingUp,
  ChevronRight, Download, Phone, Loader2, ShoppingCart, Plus, Minus, FileCheck
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem, adding, isInCart } = useCart();
  const { isAuthenticated, role } = useAuth();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [activeTab, setActiveTab] = useState<'details' | 'quality' | 'farmer'>('details');
  const [showOffer, setShowOffer] = useState(false);
  const [offerPrice, setOfferPrice] = useState('0');
  const [offerSubmitted, setOfferSubmitted] = useState(false);
  const [selectedQty, setSelectedQty] = useState(1);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartSuccess, setCartSuccess] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`http://localhost:8000/api/v1/products/${id}`);
        if (!response.ok) throw new Error('Product not found');
        const data = await response.json();
        setProduct(data);
        
        // Set dynamic offer price to 95% of listing price
        const priceVal = parseFloat(data.price_per_unit) || 0;
        setOfferPrice(Math.round(priceVal * 0.95).toString());
        
        // Enforce Minimum Order Quantity for B2B
        const moq = parseFloat(data.min_order_quantity) || 1;
        const stockVal = parseFloat(data.stock_quantity) || 0;
        
        if (stockVal <= 0) {
          setSelectedQty(0);
        } else {
          setSelectedQty(Math.min(stockVal, moq));
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load product details');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const getImageUrl = (p: any) => {
    if (p.image_url) {
      if (p.image_url.startsWith('http')) return p.image_url;
      return `http://localhost:8000${p.image_url}`;
    }
    const name = p.name.toLowerCase();
    if (name.includes('maize') || name.includes('corn')) return 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=1200&q=80';
    if (name.includes('tea')) return 'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1200&q=80';
    if (name.includes('coffee')) return 'https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=1200&q=80';
    if (name.includes('avocado')) return 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=1200&q=80';
    return 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1200&q=80';
  };

  const formatHarvestDate = (dateStr?: string) => {
    if (!dateStr) return 'Ready to Ship';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-offwhite pt-32 flex justify-center items-center">
        <Loader2 className="w-10 h-10 animate-spin text-terracotta" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-offwhite pt-32 text-center">
        <p className="text-red-500 mb-4">{error || 'Product not found'}</p>
        <Link to="/marketplace" className="text-terracotta hover:underline font-semibold">Back to Marketplace</Link>
      </div>
    );
  }

  const price = parseFloat(product.price_per_unit) || 0;
  const stock = parseFloat(product.stock_quantity) || 0;
  const moq = parseFloat(product.min_order_quantity) || 1;
  const totalValue = price * selectedQty;
  
  // B2B Logistics Estimate (e.g., 4.5% of total value or a base KSh 15,000 for bulk transport)
  const estTransport = Math.round(totalValue * 0.045) || 15000; 
  const netTotal = totalValue + estTransport;

  const isMoqMet = selectedQty >= moq;

  const handleAddToCart = async () => {
    setCartError(null);
    setCartSuccess(false);
    
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    
    // Importers, Buyers, and Farmers can buy
    if (role !== 'buyer' && role !== 'farmer' && role !== 'importer') {
      setCartError('Please log in as a Buyer or Importer to purchase.');
      return;
    }
    
    if (!isMoqMet) {
      setCartError(`Minimum order quantity is ${moq} ${product.unit_of_measure}.`);
      return;
    }
    
    try {
      await addItem(product.product_id, selectedQty);
      setCartSuccess(true);
      setTimeout(() => setCartSuccess(false), 3000);
    } catch (err: any) {
      setCartError(err.message || 'Failed to add item to cart.');
    }
  };

  const handleBuyNow = async () => {
    setCartError(null);
    
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    
    if (role !== 'buyer' && role !== 'farmer' && role !== 'importer') {
      setCartError('Please log in as a Buyer or Importer to purchase.');
      return;
    }

    if (!isMoqMet) {
      setCartError(`Minimum order quantity is ${moq} ${product.unit_of_measure}.`);
      return;
    }
    
    try {
      await addItem(product.product_id, selectedQty);
      navigate('/cart');
    } catch (err: any) {
      setCartError(err.message || 'Failed to purchase. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-offwhite pt-24 pb-12">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 text-sm">
          <Link to="/marketplace" className="text-terracotta hover:text-terracotta-dark flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Marketplace
          </Link>
          <ChevronRight className="w-4 h-4 text-muted" />
          <span className="text-muted capitalize">{product.type?.toLowerCase().replace('_', ' ')}</span>
          <ChevronRight className="w-4 h-4 text-muted" />
          <span className="text-dark font-medium">{product.name}</span>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl shadow-xs border border-border overflow-hidden mb-6">
              {/* Image header */}
              <div className="relative h-56 md:h-72 overflow-hidden">
                <img src={getImageUrl(product)} alt={product.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                <div className="absolute top-4 right-4 flex gap-2 flex-wrap justify-end">
                  {product.is_organic && (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-sage text-xs text-white rounded-full font-semibold shadow-sm">
                      <Leaf className="w-3.5 h-3.5" /> Organic Certified
                    </span>
                  )}
                  {product.export_ready && (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-xs text-white rounded-full font-semibold shadow-sm">
                      <Globe className="w-3.5 h-3.5" /> Export Ready
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-white/20 rounded-full text-xs text-white backdrop-blur-sm">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
                <div className="absolute bottom-4 left-6">
                  <p className="text-sm text-white/70 tracking-wider capitalize">{product.type?.toLowerCase().replace('_', ' ')}</p>
                  <h1 className="font-heading text-2xl md:text-3xl font-bold text-white">{product.name}</h1>
                </div>
              </div>

              {/* Quick Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-light">
                {[
                  { label: 'Available Stock', value: `${stock} ${product.unit_of_measure || 'Units'}`, icon: Package },
                  { label: 'Price', value: `KSh ${price.toLocaleString('en-KE')}/${product.unit_of_measure ? (product.unit_of_measure.toLowerCase().startsWith('q') ? 'q' : product.unit_of_measure.toLowerCase()) : 'unit'}`, icon: TrendingUp },
                  { label: 'Min. Order (MOQ)', value: `${moq} ${product.unit_of_measure}`, icon: FileCheck },
                  { label: 'Harvest', value: formatHarvestDate(product.harvest_date), icon: Calendar },
                ].map((item, i) => (
                  <div key={i} className="p-4 text-center">
                    <item.icon className="w-5 h-5 text-terracotta mx-auto mb-1" />
                    <p className="text-xs text-muted">{item.label}</p>
                    <p className="font-heading text-lg font-bold text-black">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-4 overflow-x-auto">
              {[
                { key: 'details' as const, label: 'Product Details' },
                { key: 'quality' as const, label: 'Quality Data' },
                { key: 'farmer' as const, label: 'Farmer Profile' },
              ].map((tab) => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all border whitespace-nowrap ${activeTab === tab.key ? 'bg-terracotta text-white shadow-md border-terracotta' : 'bg-white text-dark hover:bg-light shadow-xs border-border'}`}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-2xl shadow-xs border border-border p-6 animate-fade-in">
              {activeTab === 'details' && (
                <div>
                  <h3 className="font-heading text-lg font-semibold text-black mb-4">Farm & Crop Details</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { label: 'Variety / Product Name', value: product.name },
                      { label: 'Farming Method', value: product.is_organic ? 'Organic' : (product.farming_method || 'Traditional') },
                      { label: 'Certifications', value: product.certifications || 'None listed' },
                      { label: 'Expected/Harvest Date', value: product.harvest_date ? new Date(product.harvest_date).toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Ready for dispatch' },
                      { label: 'Shelf Life', value: product.shelf_life_days ? `${product.shelf_life_days} Days` : 'N/A' },
                      { label: 'Description', value: product.description || 'Verified high-quality yield harvested under expert supervision.' },
                    ].map((item, i) => (
                      <div key={i} className="bg-offwhite rounded-xl p-4 border border-light">
                        <p className="text-xs text-muted mb-1">{item.label}</p>
                        <p className="text-sm font-semibold text-black break-words">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'quality' && (
                <div>
                  <h3 className="font-heading text-lg font-semibold text-black mb-4 flex items-center gap-2">
                    <Leaf className="w-5 h-5 text-sage" /> Soil Health History
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-sage/10">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-dark uppercase">Parameter</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-dark uppercase">Value</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-dark uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light">
                        {[
                          { param: 'pH Level', value: '6.8', status: 'Optimal' },
                          { param: 'Nitrogen', value: '280 kg/ha', status: 'Good' },
                          { param: 'Phosphorus', value: '22 kg/ha', status: 'Low' },
                          { param: 'Potassium', value: '185 kg/ha', status: 'Optimal' },
                          { param: 'Moisture', value: '42%', status: 'Good' },
                        ].map((row, i) => (
                          <tr key={i}>
                            <td className="px-4 py-3 text-sm font-medium text-black">{row.param}</td>
                            <td className="px-4 py-3 text-sm text-dark">{row.value}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${row.status === 'Optimal' ? 'bg-sage/10 text-sage' : row.status === 'Good' ? 'bg-info/10 text-info' : 'bg-terracotta/10 text-terracotta'}`}>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'farmer' && (
                <div>
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-16 h-16 bg-sage/10 rounded-2xl flex items-center justify-center">
                      <Users className="w-8 h-8 text-sage" />
                    </div>
                    <div>
                      <h3 className="font-heading text-xl font-semibold text-black">Verified Farmer #{product.seller_id}</h3>
                      <p className="text-muted text-sm flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> Kiambu, Kenya
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="flex items-center gap-1 text-sm">
                          <Star className="w-4 h-4 text-amber fill-amber" />
                          <span className="font-semibold text-black">{product.average_rating ? product.average_rating.toFixed(1) : '4.5'}</span>
                        </span>
                        <span className="text-muted text-sm">({product.review_count || 0} reviews)</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-sage/5 border border-sage/20 rounded-xl p-4 flex items-center gap-3">
                    <Shield className="w-6 h-6 text-sage shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-black">Verified Seller Partner</p>
                      <p className="text-xs text-dark">KYC verified · Active member of the MkulimaTrade network</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Review Section */}
            <ReviewSection productId={Number(id) || 1} />
          </div>

          {/* Right — Actions */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 space-y-6">
              {/* Price Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-border p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted">Total Value</p>
                    <p className="font-heading text-3xl font-bold text-black">KSh {totalValue.toLocaleString('en-KE')}</p>
                    <p className="text-xs text-dark">{selectedQty} {product.unit_of_measure || 'Units'} × KSh {price.toLocaleString('en-KE')}</p>
                  </div>
                  <div className="flex items-center gap-1 px-3 py-1.5 bg-amber/10 text-amber text-sm font-semibold rounded-full">
                    <Star className="w-4 h-4 fill-amber" /> {product.average_rating ? product.average_rating.toFixed(1) : '4.5'}
                  </div>
                </div>

                <div className="space-y-2.5 mb-6">
                  {[
                    { label: 'Price per unit', value: `KSh ${price.toLocaleString('en-KE')} / ${product.unit_of_measure || 'unit'}` },
                    { label: 'Quantity Selected', value: `${selectedQty} ${product.unit_of_measure || 'Units'}` },
                    { label: 'Est. Logistics & Transport', value: `KSh ${estTransport.toLocaleString('en-KE')}` },
                  ].map((row, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted">{row.label}</span>
                      <span className="font-semibold text-black">{row.value}</span>
                    </div>
                  ))}
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="font-semibold text-black text-sm">Net Total</span>
                    <span className="font-heading text-xl font-bold text-sage">KSh {netTotal.toLocaleString('en-KE')}</span>
                  </div>
                </div>

                {/* Quantity Selector Counter (B2B MOQ enforced) */}
                <div className={`rounded-xl p-4 border mb-4 flex items-center justify-between ${!isMoqMet ? 'bg-red-50 border-red-200' : 'bg-offwhite border-light'}`}>
                  <div>
                    <p className="text-xs font-semibold text-dark mb-1">Purchase Quantity</p>
                    <p className={`text-[10px] ${!isMoqMet ? 'text-red-500 font-semibold' : 'text-muted'}`}>
                      Min: {moq} | Available: {stock}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 bg-white border border-border rounded-xl px-2 py-1 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setSelectedQty(prev => Math.max(moq, prev - 1))}
                      disabled={selectedQty <= moq || stock <= 0}
                      className="p-1 text-muted hover:text-dark hover:bg-light rounded-lg transition-colors disabled:opacity-30"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={moq}
                      max={stock}
                      value={stock <= 0 ? 0 : selectedQty}
                      disabled={stock <= 0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || moq;
                        setSelectedQty(Math.min(stock, Math.max(moq, val)));
                      }}
                      className="w-16 text-center font-heading font-bold text-black border-none bg-transparent focus:ring-0 outline-none p-0 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedQty(prev => Math.min(stock, prev + 1))}
                      disabled={selectedQty >= stock || stock <= 0}
                      className="p-1 text-muted hover:text-dark hover:bg-light rounded-lg transition-colors disabled:opacity-30"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {offerSubmitted ? (
                  <div className="bg-sage/10 border border-sage/20 rounded-xl p-6 text-center">
                    <CheckCircle2 className="w-10 h-10 text-sage mx-auto mb-3" />
                    <p className="font-heading text-lg font-semibold text-black">Offer Submitted!</p>
                    <p className="text-sm text-dark mt-1">Sent offer of KSh {parseFloat(offerPrice).toLocaleString('en-KE')} / {product.unit_of_measure || 'unit'}. The farmer will respond within 24 hours.</p>
                  </div>
                ) : (
                  <>
                    {cartError && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-semibold">
                        ⚠️ {cartError}
                      </div>
                    )}
                    
                    {cartSuccess && (
                      <div className="mb-4 p-3.5 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                        <div>
                          <p className="font-semibold">Successfully added to Cart!</p>
                          <p className="text-muted text-[10px]">Go to <Link to="/cart" className="underline font-bold text-green-800">Your Cart</Link> to check out.</p>
                        </div>
                      </div>
                    )}

                    {isAuthenticated && role === 'seller' ? (
                      <div className="mb-4 p-4 bg-amber/5 border border-amber/20 rounded-xl text-center shadow-2xs">
                        <p className="text-sm font-semibold text-amber-800">
                          Logged in as Seller/Vendor
                        </p>
                        <p className="text-xs text-muted mt-1">
                          Only Buyers and Importers can purchase products. Please log in with a Buyer account.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        {stock <= 0 ? (
                          <button
                            disabled
                            className="col-span-2 py-4 bg-medium/10 text-medium/60 border border-border/50 font-heading font-semibold rounded-xl text-sm text-center flex items-center justify-center gap-2 cursor-not-allowed"
                          >
                            Out of Stock
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={handleBuyNow}
                              disabled={adding === product.product_id || !isMoqMet}
                              className="py-4 bg-terracotta text-white font-heading font-semibold rounded-xl hover:bg-terracotta-dark transition-all shadow-md text-sm text-center flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              Buy Now
                            </button>
                            <button
                              onClick={handleAddToCart}
                              disabled={adding === product.product_id || !isMoqMet}
                              className="py-4 border-2 border-terracotta text-terracotta font-heading font-semibold rounded-xl hover:bg-terracotta/5 transition-all text-sm text-center flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              {adding === product.product_id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <ShoppingCart className="w-4 h-4" />
                              )}
                              {isInCart(product.product_id) ? 'Added to Cart' : 'Add to Cart'}
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {!showOffer ? (
                      <button onClick={() => setShowOffer(true)} className="w-full py-4 border border-border text-dark hover:bg-light font-heading font-semibold rounded-xl transition-all text-sm text-center">
                        Make a Bulk Offer
                      </button>
                    ) : (
                      <div className="border-2 border-terracotta/30 rounded-xl p-4 animate-fade-in">
                        <p className="text-sm font-semibold text-black mb-2">Your Offer (KSh/{product.unit_of_measure || 'unit'})</p>
                        <div className="flex gap-2">
                          <div className="flex-1 relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dark font-semibold">KSh</span>
                            <input type="number" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-offwhite rounded-lg text-sm font-semibold outline-none focus:ring-2 focus:ring-terracotta/20 border border-border" />
                          </div>
                          <button onClick={() => setOfferSubmitted(true)} className="px-6 py-3 bg-terracotta text-white font-semibold rounded-lg hover:bg-terracotta-dark transition-colors">
                            Send
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Trust & Security (Kenyan Context) */}
              <div className="bg-white rounded-2xl shadow-xs border border-border p-6">
                <h4 className="font-heading text-base font-semibold text-black mb-4">Trust & Security</h4>
                <div className="space-y-3">
                  {[
                    { icon: Shield, text: 'Escrow-protected payment', desc: 'Funds held until quality verified' },
                    { icon: CreditCard, text: 'Instant M-Pesa payout', desc: 'Farmer paid upon delivery confirmation' },
                    { icon: Truck, text: 'Logistics support', desc: 'Pickup scheduling & tracking across counties' },
                    { icon: MessageSquare, text: 'Dispute resolution', desc: '24-hour mediation guarantee' },
                  ].map((badge, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-offwhite rounded-xl border border-light">
                      <badge.icon className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-black">{badge.text}</p>
                        <p className="text-xs text-muted">{badge.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}