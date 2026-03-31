# FarmPulse Chatbot Price Forecast Feature

## Overview
The FarmPulse chatbot now provides **data-driven price forecasts** for crops instead of refusing to answer future price questions. The system analyzes historical price data and seasonal trends to predict which crops are likely to have higher prices in the coming week.

## Features Implemented

### 1. Price Trend Analysis Service (`price_trend_service.py`)
A comprehensive service that:
- Fetches last 30 days of price history from the database
- Calculates price trends (up/down/stable) with confidence levels
- Incorporates seasonal demand patterns for major crops
- Predicts next-week price movements based on:
  - Recent price trends (70% weight)
  - Seasonal demand changes (30% weight)

**Key Methods:**
- `analyze_all_crops()` - Analyzes all crops in the database
- `get_top_rising_crops(limit=3)` - Returns crops most likely to increase in price
- `calculate_trend(prices)` - Computes trend direction and change percentage
- `predict_next_week_trend(crop, trend_data)` - Forecasts next week's price movement

### 2. API Endpoint: `/api/ai/price-trends`
**Method:** GET  
**Authentication:** None (public endpoint)

**Query Parameters:**
- `limit` (optional, default=5): Number of crops to return
- `crop` (optional): Filter by specific crop name

**Response Format:**
```json
{
  "status": "success",
  "data": {
    "top_rising_crops": [
      {
        "crop": "Wheat",
        "current_avg_price": 35.57,
        "trend": {
          "direction": "up",
          "change_percent": 12.6,
          "confidence": "high"
        },
        "prediction": {
          "expected_direction": "up",
          "expected_change": "likely to increase",
          "reason": "recent price increase",
          "confidence": "high"
        }
      }
    ],
    "metadata": {
      "generated_at": "2026-01-05T...",
      "data_source": "FarmPulse price history",
      "disclaimer": "This is a trend-based estimate..."
    }
  }
}
```

### 3. Chatbot Integration
The chatbot now:

**Detects price forecast questions:**
- "Which crop price is high next week?"
- "What crops will increase in price?"
- "Future price trends"
- "Expected price for next week"

**Responds with:**
- Top 3 crops likely to have higher prices
- Current average price for each crop
- Recent trend direction and change percentage
- Prediction for next week with reasoning
- Data source attribution
- Clear disclaimer about estimates

**Example Response:**
```
**Price Forecast for Next Week**

Based on recent mandi price trends and seasonal demand patterns:

1. Wheat
   • Current avg price: ₹35.57/kg
   • Recent trend: UP (+12.6%)
   • Next week: Likely to increase
   • Reason: recent price increase

2. Potato
   • Current avg price: ₹20.13/kg
   • Recent trend: UP (+7.7%)
   • Next week: Likely to increase
   • Reason: recent price increase, seasonal demand decreasing

**Important Notes:**
✓ This is a trend-based estimate, not a guaranteed price
✓ Data source: FarmPulse price history (last 30 days)
✓ Actual prices may vary by location
```

### 4. Error Handling
When data is unavailable:
```
Market data is currently unavailable. Please try again later.

In the meantime, you can:
• Check the FarmPulse marketplace for current prices
• View price history in the market section
• Contact local mandi for real-time rates
```

## Data Sources
1. **Internal Database:** `price_history` table with 30 days of data
2. **Seasonal Patterns:** Pre-defined demand multipliers by month
3. **Trend Analysis:** Statistical analysis of recent price movements

## Testing

### Setup Test Data
```bash
python create_sample_prices.py
```
This creates 30 days of sample price history for 5 crops with various trends.

### Test the API
```bash
# Get top rising crops
curl http://localhost:5000/api/ai/price-trends?limit=3

# Filter by crop
curl http://localhost:5000/api/ai/price-trends?crop=tomato
```

### Test Chatbot
```bash
python test_chatbot_forecast.py
```

## Usage in Frontend

The chatbot automatically handles price forecast questions. Users can simply ask:
- "Which crop price is high next week?"
- "What should I sell next week?"
- "Future crop prices?"

The chatbot will:
1. Detect the intent as `price_forecast`
2. Fetch data from the price trend analyzer
3. Format a comprehensive, data-driven response
4. Include disclaimers and data sources

## Configuration

### Adjust Analysis Parameters
In `price_trend_service.py`:
```python
self.trend_window_days = 14  # Period for trend analysis
self.history_window_days = 30  # Total history to fetch
```

### Update Seasonal Patterns
Add more crops or modify seasonal demand in:
```python
SEASONAL_DEMAND = {
    "tomato": {1: 1.2, 2: 1.1, ...},
    "new_crop": {1: 1.0, ...}
}
```

## Key Benefits
✅ **No more refusals** - Chatbot provides helpful forecasts instead of "I cannot help"  
✅ **Data-driven** - Uses real price history from the database  
✅ **Transparent** - Always mentions data sources and disclaimers  
✅ **Actionable** - Gives specific crop recommendations with reasoning  
✅ **Error-safe** - Graceful fallback when data unavailable  

## Files Modified/Created
1. ✨ `price_trend_service.py` - New price analysis service
2. ✨ `create_sample_prices.py` - Test data generator
3. ✨ `test_chatbot_forecast.py` - Integration tests
4. 📝 `chatbot.py` - Added price forecast intent and response formatting
5. 📝 `app.py` - Added `/api/ai/price-trends` endpoint

## Future Enhancements
- [ ] Integration with external mandi price APIs
- [ ] Machine learning model for better predictions
- [ ] Regional price variations
- [ ] Weather data integration
- [ ] Historical accuracy tracking
