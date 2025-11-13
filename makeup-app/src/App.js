import React, { useState, useEffect } from 'react';
import { Search, Sparkles, ShoppingBag, Star, AlertTriangle, CheckCircle, XCircle, TrendingUp, Loader } from 'lucide-react';

const API_BASE_URL ='http://127.0.0.1:5000/api';


export default function GreenMakeupAnalyzer() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const result = await window.storage.get('makeup-ml-history');
      if (result) {
        setHistory(JSON.parse(result.value));
      }
    } catch (error) {
      setHistory([]);
    }
  };

  const saveHistory = async (newHistory) => {
    try {
      await window.storage.set('makeup-ml-history', JSON.stringify(newHistory));
      setHistory(newHistory);
    } catch (error) {
      console.error('Failed to save:', error);
    }
  };

  const searchProducts = async () => {
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    setSearchResults([]);
    
    try {
      const response = await fetch(`${API_BASE_URL}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery })
      });
      
      const data = await response.json();
      setSearchResults(data.products || []);
    } catch (error) {
      console.error('Search error:', error);
      alert('Failed to search products. Make sure the backend server is running on port 5000.');
    } finally {
      setSearching(false);
    }
  };

  const analyzeProduct = async (productId, productName) => {
    setAnalyzing(true);
    setSearchResults([]);
    setAnalysis(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId })
      });
      
      const data = await response.json();
      setAnalysis(data);
      setSearchQuery(productName);
    } catch (error) {
      console.error('Analysis error:', error);
      alert('Failed to analyze product. Make sure the backend server is running.');
    } finally {
      setAnalyzing(false);
    }
  };

  const markPurchase = async (purchased) => {
    if (!analysis) return;
    
    const entry = {
      productId: analysis.productId,
      productName: analysis.productName,
      brand: analysis.brand,
      price: analysis.price,
      category: analysis.category,
      purchased,
      rating: null,
      isGreen: analysis.isGreen,
      harmfulCount: analysis.harmfulCount,
      safetyScore: analysis.safetyScore,
      timestamp: Date.now()
    };
    
    const newHistory = [entry, ...history.filter(h => h.productId !== entry.productId)];
    await saveHistory(newHistory);
    
    if (purchased) {
      generateRecommendations(newHistory);
    }
  };

  const rateProduct = async (productId, rating) => {
    const newHistory = history.map(h => 
      h.productId === productId ? { ...h, rating } : h
    );
    await saveHistory(newHistory);
  };

  const generateRecommendations = async (userHistory) => {
    setLoadingRecs(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history: userHistory })
      });
      
      const data = await response.json();
      
      // Display user preferences
      if (data.preferences) {
        alert(`Your Preferences:
- Average Price: $${data.preferences.avgPrice.toFixed(2)}
- Average Safety Score: ${data.preferences.avgSafety.toFixed(0)}
- Prefers Green Products: ${data.preferences.prefersGreen ? 'Yes' : 'No'}
- Preferred Categories: ${data.preferences.preferredCategories.join(', ')}

Use these preferences to search for new products!`);
      }
      
      setRecommendations(data.recommendations || []);
    } catch (error) {
      console.error('Recommendation error:', error);
    } finally {
      setLoadingRecs(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-gray-800 mb-3 flex items-center justify-center gap-3">
            <Sparkles className="text-purple-500" size={40} />
            Green Makeup Analyzer
          </h1>
          <p className="text-gray-600 mb-2">Real-time Sephora data + ML-powered recommendations</p>
          <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <TrendingUp size={14} />
              Live Sephora API
            </span>
            <span>•</span>
            <span>California Safe Cosmetics Data</span>
            <span>•</span>
            <span>ML Collaborative Filtering</span>
          </div>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-4 text-gray-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchProducts()}
                placeholder="Search Sephora products... (e.g., 'Fenty foundation', 'NARS concealer')"
                className="w-full pl-12 pr-4 py-3 border-2 border-purple-200 rounded-xl focus:border-purple-400 focus:outline-none text-lg"
              />
            </div>
            <button
              onClick={searchProducts}
              disabled={searching || !searchQuery.trim()}
              className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-bold hover:from-purple-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg"
            >
              {searching ? <Loader className="animate-spin" size={20} /> : <Search size={20} />}
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="font-semibold text-gray-700 mb-2">Search Results:</h3>
              {searchResults.map((product, i) => (
                <button
                  key={i}
                  onClick={() => analyzeProduct(product.productId, product.displayName)}
                  className="w-full p-4 bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 rounded-lg text-left transition-all border-2 border-transparent hover:border-purple-300"
                >
                  <div className="font-bold text-gray-800">{product.displayName}</div>
                  <div className="text-sm text-gray-600">{product.brandName}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loading Analysis */}
        {analyzing && (
          <div className="bg-white rounded-2xl shadow-xl p-12 mb-6 text-center">
            <Loader className="animate-spin mx-auto mb-4 text-purple-500" size={48} />
            <p className="text-gray-600 text-lg">Analyzing ingredients from Sephora...</p>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && !analyzing && (
          <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-gray-800 mb-2">{analysis.productName}</h2>
                <p className="text-gray-600 text-lg">{analysis.brand} • ${analysis.price}</p>
                <p className="text-sm text-gray-500 mt-1">{analysis.category}</p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <div className={`flex items-center gap-2 px-5 py-3 rounded-full ${analysis.isGreen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {analysis.isGreen ? <CheckCircle size={24} /> : <XCircle size={24} />}
                  <span className="font-bold text-lg">{analysis.isGreen ? 'GREEN' : 'NOT GREEN'}</span>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold text-purple-600">{analysis.safetyScore}</div>
                  <div className="text-sm text-gray-500">Safety Score</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gradient-to-br from-red-50 to-orange-50 p-5 rounded-xl border border-red-200">
                <div className="text-sm text-gray-600 mb-1">Harmful Ingredients</div>
                <div className="text-4xl font-bold text-red-600">{analysis.harmfulCount}</div>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-yellow-50 p-5 rounded-xl border border-orange-200">
                <div className="text-sm text-gray-600 mb-1">Total Severity</div>
                <div className="text-4xl font-bold text-orange-600">{analysis.totalSeverity}</div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-5 rounded-xl border border-purple-200">
                <div className="text-sm text-gray-600 mb-1">Health Concerns</div>
                <div className="text-4xl font-bold text-purple-600">{analysis.concerns.length}</div>
              </div>
            </div>

            {analysis.harmfulFound.length > 0 && (
              <div className="mb-6 p-5 bg-red-50 rounded-xl border-2 border-red-200">
                <h3 className="font-bold text-red-800 mb-4 flex items-center gap-2 text-lg">
                  <AlertTriangle size={22} />
                  Harmful Ingredients Detected
                </h3>
                <div className="space-y-3">
                  {analysis.harmfulFound.map((ing, i) => (
                    <div key={i} className="flex items-center justify-between bg-white p-4 rounded-lg shadow-sm">
                      <span className="font-bold text-gray-800 capitalize text-lg">{ing.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">{ing.concern}</span>
                        <span className={`px-4 py-1 rounded-full text-sm font-bold ${
                          ing.severity === 5 ? 'bg-red-200 text-red-800' :
                          ing.severity === 4 ? 'bg-orange-200 text-orange-800' :
                          'bg-yellow-200 text-yellow-800'
                        }`}>
                          Severity: {ing.severity}/5
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis.concerns.length > 0 && (
              <div className="mb-6 p-4 bg-orange-50 rounded-xl border border-orange-200">
                <h3 className="font-semibold text-orange-800 mb-2">Health Concerns:</h3>
                <div className="flex flex-wrap gap-2">
                  {analysis.concerns.map((concern, i) => (
                    <span key={i} className="px-3 py-1 bg-orange-200 text-orange-800 rounded-full text-sm font-semibold">
                      {concern}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-4">
              <button
                onClick={() => markPurchase(true)}
                className="flex-1 px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-600 flex items-center justify-center gap-2 shadow-lg text-lg"
              >
                <ShoppingBag size={22} />
                I Bought This
              </button>
              <button
                onClick={() => markPurchase(false)}
                className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-300 flex items-center justify-center gap-2 text-lg"
              >
                Didn't Buy
              </button>
            </div>
          </div>
        )}

        {/* Purchase History */}
        {history.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Your Purchase History</h2>
            
            <div className="space-y-3">
              {history.map((item, i) => (
                <div key={i} className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border-2 border-purple-100">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-800 text-lg">{item.productName}</h3>
                      <p className="text-sm text-gray-600">{item.brand} • ${item.price}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${item.isGreen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {item.isGreen ? 'Green' : `${item.harmfulCount} harmful`}
                      </span>
                      {item.purchased && (
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">Purchased</span>
                      )}
                      <span className="text-xs text-gray-500">Safety: {item.safetyScore}</span>
                    </div>
                  </div>
                  
                  {item.purchased && (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-purple-200">
                      <span className="text-sm text-gray-600 font-semibold">Rate:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(rating => (
                          <button
                            key={rating}
                            onClick={() => rateProduct(item.productId, rating)}
                            className="hover:scale-125 transition-transform"
                          >
                            <Star
                              size={20}
                              className={rating <= (item.rating || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                            />
                          </button>
                        ))}
                      </div>
                      {item.rating && (
                        <span className="text-sm text-gray-600 ml-2">({item.rating}/5)</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            {history.some(h => h.purchased) && (
              <button
                onClick={() => generateRecommendations(history)}
                disabled={loadingRecs}
                className="w-full mt-4 px-6 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-bold hover:from-purple-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-300 flex items-center justify-center gap-2 shadow-lg text-lg"
              >
                {loadingRecs ? <Loader className="animate-spin" size={22} /> : <Sparkles size={22} />}
                {loadingRecs ? 'Analyzing Preferences...' : 'Get ML Recommendations'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}