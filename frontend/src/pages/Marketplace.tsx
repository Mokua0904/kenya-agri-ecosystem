import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Filter, MapPin, Star, CheckCircle2, Users,
  ChevronDown, Leaf, Package, Globe,
  TrendingUp, ArrowRight, Loader2, ChevronLeft, ChevronRight,
  RotateCcw
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Marketplace() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('price-low');
  const [minScore, setMinScore] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  
  // Advanced Filter states
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | number>('All');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [farmingMethod, setFarmingMethod] = useState<string>('All');
  const [exportOnly, setExportOnly] = useState<boolean>(false); 

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 9;

  // Fetch active categories on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/v1/products/categories');
        if (response.ok) {
          const data = await response.json();
          setCategories(data);
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Reset pagination to first page when search or any filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedCategory, sortBy, minScore, selectedCategoryId, minPrice, maxPrice, farmingMethod, exportOnly]);

  // Fetch products from database
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const skip = (page - 1) * limit;
        
        const params = new URLSearchParams({
          skip: skip.toString(),
          limit: limit.toString(),
          sort_by: sortBy === 'price-low' ? 'price_asc' : sortBy === 'price-high' ? 'price_desc' : sortBy === 'score' ? 'score' : 'newest'
        });

        let qParam = searchQuery;
        if (selectedCategory !== 'All') {
          qParam = qParam ? `${qParam} ${selectedCategory}` : selectedCategory;
        }
        if (qParam) params.append('q', qParam);

        if (selectedCategoryId !== 'All') {
          params.append('category_id', selectedCategoryId.toString());
        }
        if (minPrice) params.append('min_price', minPrice);
        if (maxPrice) params.append('max_price', maxPrice);
        if (farmingMethod !== 'All') params.append('farming_method', farmingMethod);
        if (exportOnly) params.append('export_ready', 'true');
        if (minScore > 0) params.append('min_rating', minScore.toString());

        const response = await fetch(`http://localhost:8000/api/v1/products/?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch products');
        
        const data = await response.json();
        setProducts(data.items);
        setTotalPages(data.pages);
        setTotalItems(data.total);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, selectedCategory, sortBy, minScore, selectedCategoryId, minPrice, maxPrice, farmingMethod, exportOnly, page]);

  const getImageUrl = (product: any) => {
    if (product.image_url) {
      if (product.image_url.startsWith('http')) return product.image_url;
      return `http://localhost:8000${product.image_url}`;
    }
    const name = product.name.toLowerCase();
    if (name.includes('maize') || name.includes('corn')) return 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600&q=80';
    if (name.includes('tea')) return 'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=600&q=80';
    if (name.includes('coffee')) return 'https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=600&q=80';
    if (name.includes('avocado')) return 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600&q=80';
    return 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=600&q=80';
  };

  const isAnyFilterActive = 
    selectedCategory !== 'All' || selectedCategoryId !== 'All' ||
    minPrice !== '' || maxPrice !== '' || farmingMethod !== 'All' ||
    minScore !== 0 || exportOnly === true;

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSelectedCategoryId('All');
    setMinPrice('');
    setMaxPrice('');
    setFarmingMethod('All');
    setMinScore(0);
    setSortBy('price-low');
    setExportOnly(false);
  };

  return (
    <div className="min-h-screen bg-offwhite pt-20 pb-12">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          {/* UPDATED KENYAN HERO IMAGE */}
          <img src="https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=1920&q=80" alt="Kenyan Farm" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-black/50" />
        </div>
        <div className="relative max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 py-16 md:py-20">
          {/* UPDATED TITLE TEXT */}
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-white mb-3">
            MkulimaTrade Marketplace
          </h1>
          <p className="text-white/60 text-lg mb-6 max-w-xl">
            Browse verified Kenyan farm listings. Source organic produce, connect with farmers directly, and secure export-ready lots.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
              <input 
                type="text" 
                placeholder="Search crops, counties..." 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                className="w-full pl-12 pr-4 py-4 rounded-xl text-sm bg-white shadow-lg focus:ring-2 focus:ring-terracotta/30 outline-none text-black" 
              />
            </div>
            <button onClick={() => setShowFilters(!showFilters)} className="px-5 py-4 bg-white/15 text-white rounded-xl font-medium hover:bg-white/25 transition-colors flex items-center gap-2 backdrop-blur-sm border border-white/15">
              <Filter className="w-5 h-5" /> Filters
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 py-8">
        {/* Filter Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-border p-6 mb-8 transition-all duration-300">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            
            {/* Quick Crop Shortcuts */}
            <div className="flex gap-2 flex-wrap items-center">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider mr-1 hidden lg:inline">
                Quick Crops:
              </span>
              {['All', 'Maize', 'Tea', 'Coffee', 'Avocado', 'Potatoes'].map((cat) => (
                <button 
                  key={cat} 
                  onClick={() => setSelectedCategory(cat)} 
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    selectedCategory === cat 
                      ? 'bg-terracotta text-white shadow-sm scale-102 font-semibold' 
                      : 'bg-light text-dark hover:bg-border/60 hover:scale-102'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3 ml-auto flex-wrap sm:flex-nowrap">
              <div className="relative min-w-[160px]">
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)} 
                  className="w-full appearance-none bg-light rounded-xl px-4 py-2.5 pr-10 text-sm text-dark cursor-pointer focus:ring-2 focus:ring-terracotta/20 outline-none border border-border transition-all"
                >
                  <option value="price-low">Price: Low → High</option>
                  <option value="price-high">Price: High → Low</option>
                  <option value="score">Farmer Rating</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
              </div>

              <button 
                onClick={() => setShowFilters(!showFilters)} 
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 border ${
                  showFilters || isAnyFilterActive
                    ? 'bg-sage/10 text-sage border-sage/30 shadow-xs' 
                    : 'bg-white text-dark border-border hover:bg-light'
                }`}
              >
                <Filter className={`w-4 h-4 transition-transform duration-300 ${showFilters ? 'rotate-90 text-sage' : ''}`} />
                <span>Filters</span>
                {isAnyFilterActive && (
                  <span className="w-2 h-2 bg-sage rounded-full animate-pulse" />
                )}
              </button>

              {isAnyFilterActive && (
                <button 
                  onClick={handleClearFilters}
                  className="p-2.5 rounded-xl border border-danger/20 text-danger bg-danger/5 hover:bg-danger/10 hover:border-danger/30 transition-all flex items-center justify-center"
                  title="Reset Filters"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <div className="h-8 w-px bg-border hidden sm:block" />
              <div className="text-sm font-medium text-muted">
                {totalItems} <span className="text-xs text-muted/80">listings</span>
              </div>
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-fadeIn">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted uppercase tracking-wider">Category</label>
                <div className="relative">
                  <select 
                    value={selectedCategoryId} 
                    onChange={(e) => setSelectedCategoryId(e.target.value === 'All' ? 'All' : Number(e.target.value))}
                    className="w-full appearance-none bg-light rounded-xl px-4 py-2.5 pr-10 text-sm text-dark cursor-pointer focus:ring-2 focus:ring-terracotta/20 outline-none border border-border"
                  >
                    <option value="All">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted uppercase tracking-wider">Price Range (KSh)</label>
                <div className="flex gap-2 items-center">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted font-medium">KSh</span>
                    <input 
                      type="number" 
                      placeholder="Min" 
                      value={minPrice} 
                      onChange={(e) => setMinPrice(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 rounded-xl text-sm bg-light border border-border outline-none focus:ring-2 focus:ring-terracotta/20 transition-all"
                    />
                  </div>
                  <span className="text-muted text-xs font-semibold">-</span>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted font-medium">KSh</span>
                    <input 
                      type="number" 
                      placeholder="Max" 
                      value={maxPrice} 
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 rounded-xl text-sm bg-light border border-border outline-none focus:ring-2 focus:ring-terracotta/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted uppercase tracking-wider">Farming Method</label>
                <div className="flex bg-light p-1 rounded-xl border border-border h-[38px] items-center">
                  {['All', 'organic', 'traditional'].map((method) => (
                    <button
                      key={method}
                      onClick={() => setFarmingMethod(method)}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all capitalize ${
                        farmingMethod === method
                          ? 'bg-white text-sage shadow-xs border border-border/40 font-bold'
                          : 'text-muted hover:text-dark'
                      }`}
                    >
                      {method === 'All' ? 'Any' : method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted uppercase tracking-wider">Export Ready</label>
                <label className="flex items-center gap-2 cursor-pointer h-[38px] bg-light px-4 rounded-xl border border-border">
                  <input 
                    type="checkbox" 
                    checked={exportOnly} 
                    onChange={(e) => setExportOnly(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span className="text-sm text-dark font-medium flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600" /> Export Only
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
             <Loader2 className="w-10 h-10 animate-spin text-terracotta" />
          </div>
        ) : error ? (
           <div className="text-center py-20">
             <p className="text-red-500">{error}</p>
           </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-16 h-16 text-muted mx-auto mb-4" />
            <h3 className="font-heading text-xl font-semibold text-black mb-2">No listings found</h3>
            <p className="text-muted">Adjust your filters or search query.</p>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
              {products.map((product) => (
                <Link to={`/listing/${product.product_id}`} key={product.product_id} className="bg-white rounded-2xl shadow-xs border border-border overflow-hidden card-hover group flex flex-col">
                  <div className="relative h-40 overflow-hidden shrink-0">
                    <img src={getImageUrl(product)} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    
                    <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
                      {product.is_organic && (
                        <span className="px-2 py-1 bg-sage/80 rounded-lg flex items-center justify-center backdrop-blur-md text-[10px] text-white font-bold">
                          <Leaf className="w-3.5 h-3.5 mr-1" /> Organic
                        </span>
                      )}
                      {product.export_ready && (
                        <span className="px-2 py-1 bg-blue-600/80 rounded-lg flex items-center justify-center backdrop-blur-md text-[10px] text-white font-bold">
                          <Globe className="w-3.5 h-3.5 mr-1" /> Export
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-4">
                      <span className="text-xs text-white/70 uppercase tracking-wider">{product.type || 'PRODUCE'}</span>
                      <h3 className="font-heading text-lg font-bold text-white leading-tight">{product.name}</h3>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-baseline justify-between mb-4">
                      <p className="font-heading text-2xl font-bold text-black">
                        KSh {parseFloat(product.price_per_unit).toLocaleString()}
                        <span className="text-sm font-normal text-muted">/{product.unit_of_measure}</span>
                      </p>
                      <span className="text-sm font-semibold text-sage">{product.stock_quantity} {product.unit_of_measure}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <div className="bg-offwhite rounded-lg p-2.5">
                        <p className="text-[10px] text-muted uppercase tracking-wider">MOQ (B2B)</p>
                        <p className="text-sm font-semibold text-black">{product.min_order_quantity || '1'} {product.unit_of_measure}</p>
                      </div>
                      <div className="bg-offwhite rounded-lg p-2.5">
                        <p className="text-[10px] text-muted uppercase tracking-wider">Shelf Life</p>
                        <p className="text-sm font-semibold text-black">{product.shelf_life_days || '-'} days</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-light mt-auto">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-sage/10 rounded-full flex items-center justify-center">
                          <Users className="w-4 h-4 text-sage" />
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted">
                          <Star className="w-3 h-3 text-amber fill-amber" />
                          <span className="font-semibold text-dark">{product.average_rating || 0}</span>
                          <span>·</span>
                          <MapPin className="w-3 h-3" />
                          <span>County</span>
                        </div>
                      </div>
                      <div className="w-8 h-8 bg-light rounded-lg flex items-center justify-center group-hover:bg-terracotta transition-colors">
                        <ArrowRight className="w-4 h-4 text-dark group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-xl bg-white border border-border text-dark hover:bg-light disabled:opacity-50 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-sm font-medium text-dark px-4 py-2 bg-white border border-border rounded-xl">
                  Page {page} of {totalPages}
                </span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-xl bg-white border border-border text-dark hover:bg-light disabled:opacity-50 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}

        {/* Market Insights */}
        <div className="mt-12 bg-white rounded-2xl p-6 shadow-xs border border-border">
          <h3 className="font-heading text-lg font-semibold text-black mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-terracotta" /> Kenyan Market Insights (Weekly)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { crop: 'Maize (90kg)', avg: 'KSh 3,200', trend: '↑ 4.2%', positive: true },
              { crop: 'Avocado (kg)', avg: 'KSh 120', trend: '↑ 8.5%', positive: true },
              { crop: 'Tea (kg)', avg: 'KSh 250', trend: '↓ 1.2%', positive: false },
              { crop: 'Coffee (kg)', avg: 'KSh 680', trend: '↑ 5.1%', positive: true },
            ].map((insight, i) => (
              <div key={i} className="bg-offwhite border border-border rounded-xl p-4 text-center">
                <p className="text-xs text-muted">{insight.crop}</p>
                <p className="font-heading text-xl font-bold text-black mt-1">{insight.avg}</p>
                <p className={`text-xs font-medium mt-1 ${insight.positive ? 'text-sage' : 'text-danger'}`}>{insight.trend}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}