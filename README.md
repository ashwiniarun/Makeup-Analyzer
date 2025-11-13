# Green Makeup Analyzer - Full Stack ML Application

## 🎯 Features

- **Real-time Sephora Integration**: Live product search and ingredient data via RapidAPI
- **California Safe Cosmetics Database**: Loads actual CSV dataset with thousands of product entries
- **ML-Powered Recommendations**: Collaborative filtering based on purchase history
- **Safety Scoring**: Algorithmic safety score calculation (0-100)
- **Purchase Tracking**: Rate products and build personalized preferences
- **Persistent Storage**: Browser-based storage for user history

## 📋 Prerequisites

- Python 3.8+
- Your RapidAPI key for Sephora API
- California Safe Cosmetics Program CSV dataset
- Modern web browser

## 🚀 Installation & Setup

### 1. Download the Dataset

Save the California Safe Cosmetics Program dataset as `chemicals.csv` in the same directory as `app.py`.

The CSV should have these columns:
- `ChemicalName`: Name of the chemical
- `ProductName`: Product containing the chemical
- `BrandName`: Brand name
- `PrimaryCategory`: Category (e.g., "Makeup Products")
- `CasNumber`: Chemical identifier

### 2. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure API Key

Open `app.py` and update the RapidAPI key (line 157):

```python
RAPIDAPI_KEY = "YOUR_RAPIDAPI_KEY_HERE"
```

### 4. Start the Backend Server

```bash
python app.py
```

You should see:
```
==================================================
🧪 Green Makeup Analyzer API Server
==================================================
📊 Loaded 156 harmful chemicals
🌐 Server starting on http://localhost:5000
==================================================
```

### 5. Open the Frontend

In a seperate terminal, cd into makeup-app and then run npm start. 

## 🏗️ Architecture

### Backend (Flask Python)
- **`/api/search`**: Search Sephora products by query
- **`/api/analyze`**: Analyze product ingredients for harmful substances
- **`/api/recommend`**: Generate ML recommendations based on purchase history
- **`/api/dataset-info`**: Get information about loaded dataset
- **`/api/health`**: Health check endpoint

### Frontend (React)
- Product search interface
- Real-time ingredient analysis
- Purchase tracking and rating system
- ML-powered recommendation engine
- Persistent storage using browser storage API

## 📊 Dataset Processing

The backend automatically processes the California Safe Cosmetics Program CSV:

1. **Loads CSV**: Reads `chemicals.csv` using pandas
2. **Groups by Chemical**: Aggregates all products containing each chemical
3. **Assigns Severity**: Uses scientific classification to assign severity (1-5)
4. **Categorizes Concerns**: Labels chemicals as carcinogens, neurotoxins, etc.
5. **Creates Database**: Builds in-memory database for fast lookups

### Severity Classification

The algorithm assigns severity based on chemical properties:

- **Severity 5** (Extreme): Known carcinogens, heavy metals (formaldehyde, lead, mercury, chromium)
- **Severity 4** (High): Endocrine disruptors, reproductive toxins (parabens, phthalates, triclosan)
- **Severity 3** (Moderate): Allergens, irritants (fragrance, sulfates, retinol)
- **Severity 2** (Low): Possible concerns (titanium dioxide nano)

### Health Concerns

Extracted from scientific literature:
- Carcinogen
- Neurotoxin
- Endocrine disruptor
- Reproductive toxin
- Developmental toxin
- Allergen
- Skin irritant

## 🤖 Machine Learning Algorithm

### Collaborative Filtering
The app uses a content-based collaborative filtering approach:

1. **Feature Extraction**:
   - Average price preference
   - Average safety score preference  
   - Green vs. non-green preference
   - Category preferences
   - Brand avoidance patterns

2. **Similarity Scoring**:
   - Price similarity (15% weight)
   - Safety match (35% weight)
   - Category match (25% weight)
   - Brand preference (25% weight)

3. **Recommendation Generation**:
   - Scores all products against user preferences
   - Filters out previously purchased items
   - Ranks by ML similarity score

## 🧪 How to Use

1. **Search Products**: Enter a product name (e.g., "Fenty foundation")
2. **Select & Analyze**: Click on a search result to analyze ingredients
3. **Review Safety**: See harmful ingredients, severity, and safety score
4. **Mark Purchase**: Indicate if you bought the product
5. **Rate Products**: Rate purchased products 1-5 stars
6. **Get Recommendations**: Click "Get ML Recommendations" to see personalized suggestions

## 🔬 Safety Scoring Algorithm

```python
safety_score = 100 - (total_severity × 8) - (harmful_count × 5)
```

- **Green Products**: ≤2 harmful ingredients AND severity ≤6
- **Not Green**: >2 harmful ingredients OR severity >6

## 📝 Example Dataset Entry

From the California Safe Cosmetics Program:

| Product | Chemical | Severity | Concern |
|---------|----------|----------|---------|
| AVON Ultra Color Rich Lipstick | Titanium dioxide | 2 | Possible carcinogen (nano) |
| Glover's Medicated Shampoo | Coal tar distillates | 5 | Carcinogen |
| Colorstay Makeup Foundation | Parabens | 4 | Endocrine disruptor |

## 🔒 Privacy & Storage

- All data stored locally in browser storage
- No server-side user data storage
- Purchase history never leaves your device
- API calls to Sephora are anonymous

## 🐛 Troubleshooting

**"⚠️ chemicals.csv not found"**
- Place the CSV file in the same directory as `app.py`
- Check the file is named exactly `chemicals.csv`
- Fallback database will be used if CSV is missing

**"Failed to search products"**
- Ensure backend server is running on port 5000
- Check RapidAPI key is valid and has credits
- Verify CORS is enabled in Flask

**"No products found"**
- Try different search terms
- Check Sephora API status on RapidAPI
- Some products may not have full ingredient data

**"Dataset not loading properly"**
- Verify CSV has correct column names
- Check for encoding issues (UTF-8 recommended)
- Look at console output for specific errors

## 📚 API Endpoints

### GET `/api/health`
Health check and dataset status
```json
{
  "status": "healthy",
  "service": "Green Makeup Analyzer API",
  "dataset_loaded": true,
  "chemicals_count": 156
}
```

### GET `/api/dataset-info`
Information about loaded dataset
```json
{
  "total_chemicals": 156,
  "dataset_source": "California Safe Cosmetics Program",
  "severity_distribution": {
    "severity_5": 15,
    "severity_4": 45,
    "severity_3": 78,
    "severity_2": 18
  },
  "sample_chemicals": ["formaldehyde", "parabens", "titanium dioxide", ...]
}
```

### POST `/api/search`
Search Sephora products
```json
{
  "query": "fenty foundation"
}
```

### POST `/api/analyze`
Analyze product ingredients
```json
{
  "productId": "P443355"
}
```

### POST `/api/recommend`
Get ML recommendations
```json
{
  "history": [...]
}
```

## 🎓 Data Science Notes

The system uses **natural language processing** to match ingredient names:
- Converts all text to lowercase
- Performs substring matching (e.g., "methylparaben" matches "paraben")
- Handles chemical name variations
- Aggregates severity scores for multiple matches

## 📄 Dataset Source

California Safe Cosmetics Program (CSCP)
- Managed by California Department of Public Health
- Contains products sold in California with potentially harmful ingredients
- Regularly updated with new product submissions
- Public domain data

## 🚀 Future Enhancements

- [ ] Add EWG Skin Deep database integration
- [ ] Implement neural network for ingredient classification
- [ ] Add more international databases (EU CosIng)
- [ ] Create product recommendation search
- [ ] Add batch CSV analysis
- [ ] Implement caching for faster lookups
- [ ] Add ingredient synonym matching

---

Built with ❤️ using Flask, React, Pandas, and Machine Learning

**Note**: The backend will work with or without the CSV file. If the CSV is not found, it uses a fallback database with 20+ common harmful ingredients.