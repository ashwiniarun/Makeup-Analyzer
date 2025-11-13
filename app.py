from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import requests
from sklearn.preprocessing import StandardScaler
from sklearn.metrics.pairwise import cosine_similarity
import json
import os

app = Flask(__name__)
CORS(app)

# Load California Safe Cosmetics Program Dataset
def load_cosmetics_dataset():
    """Load and process the California Safe Cosmetics Program CSV dataset"""
    try:
        # Try to load from local file
        df = pd.read_csv('chemicals.csv')
        
        # Extract unique harmful chemicals with their properties
        harmful_ingredients = {}
        
        # Group by chemical to analyze severity patterns
        chemical_groups = df.groupby('ChemicalName')
        
        for chemical_name, group in chemical_groups:
            chemical_lower = chemical_name.lower().strip()
            
            # Determine severity based on product categories and frequency
            product_count = len(group)
            categories = group['PrimaryCategory'].unique()
            
            # Assign severity based on known dangerous chemicals
            # Using scientific classification
            severity = 3  # Default moderate
            concern = 'Potential health concern'
            
            # High severity chemicals (known carcinogens, neurotoxins)
            high_severity_keywords = [
                'formaldehyde', 'coal tar', 'benzene', 'lead', 'mercury', 
                'chromium', 'hexavalent', 'arsenic', 'cadmium', 'hydroquinone'
            ]
            
            # Medium-high severity (endocrine disruptors, reproductive toxins)
            medium_high_keywords = [
                'paraben', 'phthalate', 'triclosan', 'oxybenzone', 'bha', 'bht',
                'butylated hydroxyanisole', 'dibutyl', 'diethyl', 'toluene',
                'diethanolamine', 'estragole', 'retinol', 'vitamin a palmitate'
            ]
            
            # Check chemical name for keywords
            name_lower = chemical_lower
            
            if any(keyword in name_lower for keyword in high_severity_keywords):
                severity = 5
                if 'formaldehyde' in name_lower or 'coal tar' in name_lower:
                    concern = 'Carcinogen'
                elif 'lead' in name_lower or 'mercury' in name_lower:
                    concern = 'Neurotoxin'
                elif 'chromium' in name_lower:
                    concern = 'Carcinogen'
                elif 'hydroquinone' in name_lower:
                    concern = 'Carcinogen, skin irritant'
                else:
                    concern = 'Severe health hazard'
                    
            elif any(keyword in name_lower for keyword in medium_high_keywords):
                severity = 4
                if 'paraben' in name_lower:
                    concern = 'Endocrine disruptor'
                elif 'phthalate' in name_lower:
                    concern = 'Reproductive toxin'
                elif 'triclosan' in name_lower or 'oxybenzone' in name_lower:
                    concern = 'Endocrine disruptor'
                elif 'bha' in name_lower or 'bht' in name_lower:
                    concern = 'Endocrine disruptor, allergen'
                elif 'toluene' in name_lower:
                    concern = 'Neurotoxin'
                elif 'diethanolamine' in name_lower or 'cocamide' in name_lower:
                    concern = 'Carcinogen'
                elif 'retinol' in name_lower or 'vitamin a' in name_lower:
                    concern = 'Developmental toxin in high doses'
                else:
                    concern = 'Endocrine disruptor or reproductive toxin'
            
            # Lower severity for common ingredients
            elif 'titanium dioxide' in name_lower:
                severity = 2
                concern = 'Possible carcinogen (nano form)'
            elif 'fragrance' in name_lower or 'parfum' in name_lower:
                severity = 3
                concern = 'Allergen, undisclosed chemicals'
            elif 'sulfate' in name_lower:
                severity = 3
                concern = 'Skin irritant'
            
            harmful_ingredients[chemical_lower] = {
                'severity': severity,
                'concern': concern,
                'product_count': product_count,
                'categories': list(categories)
            }
        
        print(f"✅ Loaded {len(harmful_ingredients)} harmful chemicals from dataset")
        return harmful_ingredients
        
    except FileNotFoundError:
        print("⚠️  chemicals.csv not found. Using fallback database.")
        return get_fallback_database()
    except Exception as e:
        print(f"⚠️  Error loading dataset: {e}. Using fallback database.")
        return get_fallback_database()

def get_fallback_database():
    """Fallback database if CSV is not available"""
    return {
        'formaldehyde': {'severity': 5, 'concern': 'Carcinogen', 'product_count': 0, 'categories': []},
        'coal tar': {'severity': 5, 'concern': 'Carcinogen', 'product_count': 0, 'categories': []},
        'benzene': {'severity': 5, 'concern': 'Carcinogen', 'product_count': 0, 'categories': []},
        'lead acetate': {'severity': 5, 'concern': 'Neurotoxin', 'product_count': 0, 'categories': []},
        'mercury': {'severity': 5, 'concern': 'Neurotoxin', 'product_count': 0, 'categories': []},
        'chromium': {'severity': 5, 'concern': 'Carcinogen', 'product_count': 0, 'categories': []},
        'parabens': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'methylparaben': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'propylparaben': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'butylparaben': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'phthalates': {'severity': 4, 'concern': 'Reproductive toxin', 'product_count': 0, 'categories': []},
        'dibutyl phthalate': {'severity': 5, 'concern': 'Reproductive toxin', 'product_count': 0, 'categories': []},
        'triclosan': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'oxybenzone': {'severity': 4, 'concern': 'Endocrine disruptor', 'product_count': 0, 'categories': []},
        'toluene': {'severity': 4, 'concern': 'Neurotoxin', 'product_count': 0, 'categories': []},
        'hydroquinone': {'severity': 5, 'concern': 'Carcinogen', 'product_count': 0, 'categories': []},
        'retinol': {'severity': 3, 'concern': 'Developmental toxin', 'product_count': 0, 'categories': []},
        'titanium dioxide': {'severity': 2, 'concern': 'Possible carcinogen (nano)', 'product_count': 0, 'categories': []},
        'fragrance': {'severity': 3, 'concern': 'Allergen', 'product_count': 0, 'categories': []},
        'parfum': {'severity': 3, 'concern': 'Allergen', 'product_count': 0, 'categories': []},
    }

# Load the harmful ingredients database on startup
HARMFUL_INGREDIENTS = load_cosmetics_dataset()

# RapidAPI Configuration
RAPIDAPI_KEY = "c322d212f0msh5161d83f99d3a75p1a152ajsn9c45a5b21535"
RAPIDAPI_HOST = "sephora.p.rapidapi.com"

def search_sephora_product(product_name):
    """Search for product on Sephora via RapidAPI"""
    url = "https://sephora.p.rapidapi.com/us/products/v2/search"
    
    headers = {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST
    }
    
    querystring = {"q": product_name, "pageSize": "5"}
    
    try:
        response = requests.get(url, headers=headers, params=querystring, timeout=10)
        data = response.json()
        
        if 'products' in data and len(data['products']) > 0:
            products = []
            for product in data['products'][:5]:
                products.append({
                    'productId': product.get('productId'),
                    'displayName': product.get('displayName'),
                    'brandName': product.get('brandName'),
                    'currentSku': product.get('currentSku', {})
                })
            return products
        return None
    except Exception as e:
        print(f"Error searching Sephora: {e}")
        return None

def get_product_details(product_id):
    """Get detailed product information including ingredients"""
    url = f"https://sephora.p.rapidapi.com/us/products/v2/detail"
    
    headers = {
        "x-rapidapi-key": RAPIDAPI_KEY,
        "x-rapidapi-host": RAPIDAPI_HOST
    }
    
    querystring = {"productId": product_id, "preferedSku": product_id}
    
    try:
        response = requests.get(url, headers=headers, params=querystring, timeout=10)
        data = response.json()
        return data
    except Exception as e:
        print(f"Error getting product details: {e}")
        return None

def analyze_ingredients(ingredients_text):
    """Analyze ingredients for harmful substances using loaded dataset"""
    if not ingredients_text:
        return [], 0, []
    
    ingredients_lower = ingredients_text.lower()
    harmful_found = []
    total_severity = 0
    concerns = set()
    
    for ingredient, details in HARMFUL_INGREDIENTS.items():
        if ingredient in ingredients_lower:
            harmful_found.append({
                'name': ingredient,
                'severity': details['severity'],
                'concern': details['concern']
            })
            total_severity += details['severity']
            concerns.add(details['concern'])
    
    return harmful_found, total_severity, list(concerns)

def calculate_safety_score(harmful_count, total_severity):
    """Calculate safety score (0-100)"""
    severity_penalty = total_severity * 8
    count_penalty = harmful_count * 5
    return max(0, 100 - severity_penalty - count_penalty)

@app.route('/api/search', methods=['POST'])
def search_product():
    """Search for products on Sephora"""
    data = request.json
    query = data.get('query', '')
    
    if not query:
        return jsonify({'error': 'Query is required'}), 400
    
    results = search_sephora_product(query)
    
    if results:
        return jsonify({'products': results})
    else:
        return jsonify({'products': [], 'message': 'No products found'})

@app.route('/api/analyze', methods=['POST'])
def analyze_product():
    """Analyze a specific product for harmful ingredients"""
    data = request.json
    product_id = data.get('productId')
    
    if not product_id:
        return jsonify({'error': 'Product ID is required'}), 400
    
    # Get product details from Sephora
    product_data = get_product_details(product_id)
    
    if not product_data:
        return jsonify({'error': 'Could not fetch product details'}), 404
    
    # Extract ingredients
    ingredients = product_data.get('currentSku', {}).get('ingredientDesc', '')
    product_name = product_data.get('displayName', 'Unknown Product')
    brand = product_data.get('brandName', 'Unknown Brand')
    price = product_data.get('currentSku', {}).get('listPrice', 0)
    category = product_data.get('productDetails', {}).get('category', 'Unknown')
    
    # Analyze ingredients using the loaded dataset
    harmful_found, total_severity, concerns = analyze_ingredients(ingredients)
    harmful_count = len(harmful_found)
    safety_score = calculate_safety_score(harmful_count, total_severity)
    is_green = harmful_count <= 2 and total_severity <= 6
    
    result = {
        'productId': product_id,
        'productName': product_name,
        'brand': brand,
        'price': price,
        'category': category,
        'ingredients': ingredients,
        'harmfulFound': harmful_found,
        'harmfulCount': harmful_count,
        'totalSeverity': total_severity,
        'safetyScore': safety_score,
        'isGreen': is_green,
        'concerns': concerns
    }
    
    return jsonify(result)

@app.route('/api/recommend', methods=['POST'])
def get_recommendations():
    """Generate ML-powered recommendations based on purchase history"""
    data = request.json
    history = data.get('history', [])
    
    if not history:
        return jsonify({'recommendations': []})
    
    # Filter purchased items
    purchased = [h for h in history if h.get('purchased')]
    
    if not purchased:
        return jsonify({'recommendations': []})
    
    # Calculate user preferences
    liked = [p for p in purchased if not p.get('rating') or p.get('rating') >= 4]
    disliked = [p for p in purchased if p.get('rating') and p.get('rating') <= 2]
    
    # Create preference vector
    avg_price = np.mean([p['price'] for p in liked])
    avg_safety = np.mean([p['safetyScore'] for p in liked])
    prefers_green = sum([1 for p in liked if p['isGreen']]) / len(liked) > 0.5
    preferred_categories = list(set([p['category'] for p in liked]))
    avoided_brands = list(set([p['brand'] for p in disliked]))
    
    recommendation_data = {
        'preferences': {
            'avgPrice': float(avg_price),
            'avgSafety': float(avg_safety),
            'prefersGreen': prefers_green,
            'preferredCategories': preferred_categories,
            'avoidedBrands': avoided_brands
        },
        'recommendations': [],
        'message': f'Based on {len(liked)} liked products. Search Sephora for {", ".join(preferred_categories)} products to get personalized recommendations!'
    }
    
    return jsonify(recommendation_data)

@app.route('/api/dataset-info', methods=['GET'])
def dataset_info():
    """Get information about the loaded dataset"""
    return jsonify({
        'total_chemicals': len(HARMFUL_INGREDIENTS),
        'dataset_source': 'California Safe Cosmetics Program',
        'severity_distribution': {
            'severity_5': len([c for c in HARMFUL_INGREDIENTS.values() if c['severity'] == 5]),
            'severity_4': len([c for c in HARMFUL_INGREDIENTS.values() if c['severity'] == 4]),
            'severity_3': len([c for c in HARMFUL_INGREDIENTS.values() if c['severity'] == 3]),
            'severity_2': len([c for c in HARMFUL_INGREDIENTS.values() if c['severity'] == 2]),
        },
        'sample_chemicals': list(HARMFUL_INGREDIENTS.keys())[:10]
    })

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy', 
        'service': 'Green Makeup Analyzer API',
        'dataset_loaded': len(HARMFUL_INGREDIENTS) > 0,
        'chemicals_count': len(HARMFUL_INGREDIENTS)
    })

if __name__ == '__main__':
    print("\n" + "="*50)
    print("🧪 Green Makeup Analyzer API Server")
    print("="*50)
    print(f"📊 Loaded {len(HARMFUL_INGREDIENTS)} harmful chemicals")
    print("🌐 Server starting on http://localhost:5000")
    print("="*50 + "\n")
    app.run(debug=True, port=5000)