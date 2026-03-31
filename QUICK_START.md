# 🚀 Quick Start Guide: Price Forecast Feature

## Installation & Setup (2 minutes)

### Step 1: Restart Server
The Flask server needs to reload to activate the new API endpoint.

**Stop current server:**
- Press `Ctrl+C` in the terminal running `npm run dev`

**Restart server:**
```bash
npm run dev
```

### Step 2: Generate Sample Data (Optional - for testing)
If you want to test with sample data:

```bash
python create_sample_prices.py
```

This creates 30 days of realistic price history for 5 crops.

### Step 3: Verify It's Working

**Option A - Quick Test Script:**
```bash
python test_price_forecast_quick.py
```

**Option B - Test in Browser:**
1. Open your FarmPulse chatbot
2. Ask: "Which crop price is high next week?"
3. You should see a data-driven forecast with top 3 crops!

## ✅ What to Expect

### Before (Old Behavior):
```
User: "Which crop price is high next week?"
Bot: "I can help with agriculture! Please ask about:
      • How to grow [crop]
      • What crops to grow
      • Market prices"
```

### After (New Behavior):
```
User: "Which crop price is high next week?"
Bot: "**Price Forecast for Next Week**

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
✓ Data source: FarmPulse price history (last 30 days)"
```

## 📱 Try These Questions

The chatbot now understands:
- ✅ "Which crop price is high next week?"
- ✅ "What crops will increase in price?"
- ✅ "Future price trends"
- ✅ "Expected price next week"
- ✅ "Which crops should I sell next week?"

## 🔍 Troubleshooting

### Issue: Bot still refuses to answer
**Solution:** Restart the Flask server (Step 1 above)

### Issue: "Market data is currently unavailable"
**Solution:** Generate sample data:
```bash
python create_sample_prices.py
```

### Issue: API returns 404
**Solution:** Server not restarted yet. Stop and start `npm run dev`

### Issue: Want to test without UI
**Solution:** Test API directly:
```bash
curl http://localhost:5000/api/ai/price-trends?limit=3
```

## 📊 Check Logs

When a user asks a price question, you should see in the Flask logs:
```
[Chatbot] Fetching price forecast...
[GET /api/ai/price-trends] 200
```

## 🎯 Success Checklist

- [ ] Server restarted
- [ ] Sample data generated (if testing)
- [ ] Tested a price question in chatbot
- [ ] Received data-driven forecast
- [ ] Saw disclaimer and data source
- [ ] No refusal messages

## 💡 For Production

### Add Real Price Data
The system uses the `price_history` table. Add real mandi prices:

```python
from app import app, db, Product, PriceHistory
from datetime import datetime

with app.app_context():
    # Get product
    tomato = Product.query.filter_by(name="Tomato").first()
    
    # Add price record
    price_record = PriceHistory(
        product_id=tomato.id,
        price=32.50,
        recorded_at=datetime.now()
    )
    db.session.add(price_record)
    db.session.commit()
```

### Scheduled Updates
Set up a daily cron job to fetch and store mandi prices in the `price_history` table.

## 📚 Documentation

- Full docs: [CHATBOT_PRICE_FORECAST.md](CHATBOT_PRICE_FORECAST.md)
- Summary: [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)

---

**Ready in 2 minutes!** Just restart the server and try asking a price question. 🚀
