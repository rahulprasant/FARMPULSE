"""
Strict Agriculture Chatbot with Intent Detection
Prevents hallucinations and intent switching
"""

from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
from datetime import datetime, timezone
import os
from typing import List, Dict

chatbot_bp = Blueprint('chatbot', __name__, url_prefix='/api/chatbot')

# Try to import LLM libraries
try:
    import openai
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

conversation_history = {}

REGIONAL_CROPS = {
    "tamil": ["tomato", "onion", "carrot", "spinach", "cabbage", "brinjal", "chilli"],
    "karnataka": ["coffee", "coconut", "sugarcane", "cotton", "groundnut"],
    "maharashtra": ["sugarcane", "cotton", "onion", "wheat", "jowar"],
    "punjab": ["wheat", "rice", "cotton", "maize"],
    "rajasthan": ["groundnut", "mustard", "wheat"],
    "uttar": ["rice", "wheat", "maize", "potato"],
    "bihar": ["rice", "wheat", "maize", "vegetables"],
}

LOCATION_WEATHER = {
    "tamil": {"rainfall": "seasonal", "irrigation": "essential"},
    "karnataka": {"rainfall": "moderate", "irrigation": "required"},
    "maharashtra": {"rainfall": "variable", "irrigation": "very essential"},
    "punjab": {"rainfall": "low", "irrigation": "very essential"},
    "rajasthan": {"rainfall": "very low", "irrigation": "critical"},
}


def get_user_profile():
    """Fetch current user's profile"""
    try:
        return {
            "name": current_user.name if hasattr(current_user, 'name') else "Farmer",
            "location": current_user.location if hasattr(current_user, 'location') else "Not specified",
            "farm_size": getattr(current_user, 'farm_size', None) or (getattr(current_user, 'farmSize', None) or "Not specified"),
            "water_availability": getattr(current_user, 'water_availability', None) or getattr(current_user, 'irrigation', None) or "Not specified",
        }
    except:
        return {
            "name": "Farmer",
            "location": "Not specified",
            "farm_size": "Not specified",
            "water_availability": "Not specified",
        }


def get_location_prefix(location: str) -> str:
    """Get location prefix"""
    location_lower = location.lower()
    prefixes = {
        "tamil": ["tamil", "tamilnadu", "tn"],
        "karnataka": ["karnataka"],
        "maharashtra": ["maharashtra"],
        "punjab": ["punjab"],
        "rajasthan": ["rajasthan"],
        "uttar": ["uttar", "pradesh"],
        "bihar": ["bihar"],
    }
    
    for prefix, keywords in prefixes.items():
        if any(kw in location_lower for kw in keywords):
            return prefix
    return "tamil"


def get_system_data(user_profile: dict) -> dict:
    """Derive system data like season and water availability from location"""
    location = user_profile.get("location", "")
    location_prefix = get_location_prefix(location) if location else "tamil"
    
    # Determine current season based on month
    month = datetime.now().month
    if month in [6, 7, 8, 9]:
        season = "Kharif (Monsoon)"
    elif month in [10, 11, 12, 1, 2]:
        season = "Rabi (Winter)"
    else:
        season = "Zaid (Summer)"
    
    # Get water availability from location weather data
    weather_data = LOCATION_WEATHER.get(location_prefix, {})
    water_availability = user_profile.get("water_availability", "Not specified")
    if water_availability == "Not specified":
        irrigation = weather_data.get("irrigation", "moderate")
        water_availability = f"Irrigation {irrigation}"
    
    return {
        "season": season,
        "water_availability": water_availability
    }


def is_agriculture_question(message: str, user_role: str = "farmer") -> bool:
    """Check if question is agriculture/agri-business related or general question"""
    # Now accepts all questions - returns True for everything
    # Specialized responses for agriculture/distributor, general responses for others
    return True


def detect_intent(message: str, user_role: str = "farmer") -> str:
    """Detect user intent based on message and user role"""
    message_lower = message.lower()
    
    # Distributor-specific intents (check in priority order)
    if user_role == "distributor":
        # Profit optimization - check first for specific "profit" and "margin" keywords
        if any(phrase in message_lower for phrase in ["profit margin", "maximize profit", "increase profit",
                                                       "profit optimization", "margin calculation"]):
            return "distributor_profit"
        
        # Buying from farmers - highest priority (more flexible patterns)
        if any(phrase in message_lower for phrase in ["buy from farmer", "purchase from farmer", "farmer products", 
                                                       "sourcing from farmer", "buy crops", "farmer inventory",
                                                       "where to buy", "how to buy", "buying from", "purchase products",
                                                       "how can i buy", "buy product", "buy the product", "purchase product",
                                                       "how do i buy", "buying product", "source product", "get product"]):
            return "distributor_buying"
        
        # Selling strategies
        if any(phrase in message_lower for phrase in ["selling strategy", "selling strategies", "how to sell", 
                                                       "sales strategy", "market strategy", "increase sales", 
                                                       "selling tips", "retail strategy", "consumer sales",
                                                       "best selling"]):
            return "distributor_selling"
        
        # Inventory management
        if any(phrase in message_lower for phrase in ["inventory", "stock management", "warehouse", 
                                                       "storage", "stock level", "manage inventory",
                                                       "manage my inventory", "manage stock"]):
            return "distributor_inventory"
        
        # General pricing/profit (lower priority)
        if any(phrase in message_lower for phrase in ["pricing strategy", "markup", "best price"]):
            return "distributor_profit"
    
    # Check for future price questions
    future_keywords = ["next week", "next month", "will increase", "will rise", "will go up", 
                      "going to increase", "future price", "tomorrow", "coming week", "expected price"]
    price_keywords = ["price", "rate", "mandi", "market", "high", "low"]
    
    if any(future in message_lower for future in future_keywords) and any(price in message_lower for price in price_keywords):
        return "price_forecast"
    
    if any(phrase in message_lower for phrase in ["how to grow", "how to cultivate", "cultivation", "growing", "planting"]):
        return "crop_growth"
    elif any(phrase in message_lower for phrase in ["what crops", "which crops", "best crops", "suitable crops"]):
        return "crop_recommendation"
    elif any(phrase in message_lower for phrase in ["market price", "mandi price", "selling", "buyer", "demand", "rate", 
                                                     "price for", "price of", "how much", "cost of", "what is the price"]):
        return "market_advice"
    else:
        return "general_question"


def extract_crop_from_message(message: str) -> str:
    """Extract crop name from message"""
    crops = ["tomato", "onion", "carrot", "spinach", "cabbage", "brinjal", "chilli", "sugarcane", 
             "rice", "wheat", "cotton", "maize", "potato", "groundnut", "coffee"]
    message_lower = message.lower()
    for crop in crops:
        if crop in message_lower:
            return crop
    return ""


def get_price_forecast_data() -> dict:
    """Fetch price trend data from the price trends API"""
    try:
        from flask import current_app
        # Import here to avoid circular dependency
        from price_trend_service import get_price_trend_analyzer
        
        with current_app.app_context():
            analyzer = get_price_trend_analyzer()
            top_rising = analyzer.get_top_rising_crops(limit=3)
            all_trends = analyzer.analyze_all_crops()
            
            return {
                'success': True,
                'top_rising': top_rising,
                'all_trends': all_trends
            }
    except Exception as e:
        print(f"[Chatbot] Error fetching price forecast: {e}")
        return {'success': False, 'error': str(e)}


def get_market_price_data(crop_name: str, location: str = None) -> dict:
    """Fetch current market price for a crop"""
    try:
        from flask import current_app
        from app import Product, PriceHistory, db
        from datetime import datetime, timedelta
        
        with current_app.app_context():
            # Find product by name (case-insensitive)
            product = Product.query.filter(
                db.func.lower(Product.name).like(f'%{crop_name.lower()}%')
            ).first()
            
            if not product:
                return {'success': False, 'error': 'crop_not_found'}
            
            # Get recent price history (last 7 days)
            week_ago = datetime.now() - timedelta(days=7)
            recent_prices = PriceHistory.query.filter(
                PriceHistory.product_id == product.id,
                PriceHistory.recorded_at >= week_ago
            ).order_by(PriceHistory.recorded_at.desc()).limit(10).all()
            
            if not recent_prices:
                # Fallback to current price if available
                if product.current_price:
                    return {
                        'success': True,
                        'crop': product.name,
                        'current_price': float(product.current_price),
                        'unit': product.unit or 'kg',
                        'data_source': 'FarmPulse database',
                        'last_updated': 'Not recently updated',
                        'trend': 'stable',
                        'location': location or 'General'
                    }
                return {'success': False, 'error': 'no_price_data'}
            
            # Calculate average price and trend
            prices = [float(p.price) for p in recent_prices]
            avg_price = sum(prices) / len(prices)
            
            # Determine trend
            if len(prices) >= 2:
                recent_avg = sum(prices[:3]) / min(3, len(prices))
                older_avg = sum(prices[3:]) / max(1, len(prices[3:]))
                
                if recent_avg > older_avg * 1.05:
                    trend = 'rising'
                elif recent_avg < older_avg * 0.95:
                    trend = 'falling'
                else:
                    trend = 'stable'
            else:
                trend = 'stable'
            
            # Get price range
            min_price = min(prices)
            max_price = max(prices)
            
            return {
                'success': True,
                'crop': product.name,
                'current_price': round(avg_price, 2),
                'min_price': round(min_price, 2),
                'max_price': round(max_price, 2),
                'unit': product.unit or 'kg',
                'trend': trend,
                'data_source': 'FarmPulse mandi data',
                'last_updated': recent_prices[0].recorded_at.strftime('%d %b %Y'),
                'data_points': len(recent_prices),
                'location': location or 'Regional average'
            }
            
    except Exception as e:
        print(f"[Chatbot] Error fetching market price: {e}")
        return {'success': False, 'error': str(e)}


def format_market_price_response(price_data: dict, crop_name: str, location: str = None) -> str:
    """Format market price data into a readable response"""
    
    if not price_data.get('success'):
        error = price_data.get('error', '')
        
        if error == 'crop_not_found':
            return f"""I couldn't find market data for '{crop_name}'.

Please check the spelling or try:
• Tomato
• Onion  
• Potato
• Rice
• Wheat

Or visit the FarmPulse marketplace to browse available crops."""
        
        elif error == 'no_price_data':
            return f"""Market price data for {crop_name} is not currently available.

**What you can do:**
• Check the FarmPulse marketplace for seller listings
• Contact your local mandi for current rates
• Try again later for updated prices

We're working to update our price data regularly."""
        
        else:
            return """Market data is temporarily unavailable.

Please try:
• Check the FarmPulse marketplace
• Contact local mandi directly
• Try again in a few moments"""
    
    # Format successful response
    crop = price_data['crop']
    current_price = price_data['current_price']
    unit = price_data['unit']
    trend = price_data['trend']
    data_source = price_data['data_source']
    last_updated = price_data['last_updated']
    loc = price_data.get('location', 'Regional')
    
    # Trend indicator
    trend_emoji = {
        'rising': '📈 Rising',
        'falling': '📉 Falling',
        'stable': '➡️ Stable'
    }.get(trend, '➡️ Stable')
    
    response = f"""**Market Price for {crop}**

📍 **Location:** {loc}
💰 **Current Price:** ₹{current_price}/{unit}
📊 **Trend:** {trend_emoji}
"""
    
    # Add price range if available
    if 'min_price' in price_data and 'max_price' in price_data:
        min_p = price_data['min_price']
        max_p = price_data['max_price']
        if min_p != max_p:
            response += f"📉 **Recent Range:** ₹{min_p} - ₹{max_p}/{unit}\n"
    
    response += f"""
🕒 **Last Updated:** {last_updated}
📊 **Data Source:** {data_source}

"""
    
    # Add contextual advice based on trend
    if trend == 'rising':
        response += """💡 **Insight:** Prices are trending upward. Good time for sellers."""
    elif trend == 'falling':
        response += """💡 **Insight:** Prices are declining. Consider buying or waiting."""
    else:
        response += """💡 **Insight:** Prices are stable. Normal market conditions."""
    
    response += "\n\n*Note: Prices vary by region and quality. Check local mandi for exact rates.*"
    
    return response


def format_price_forecast_response(forecast_data: dict, user_message: str) -> str:
    """Format price forecast data into a readable chatbot response"""
    if not forecast_data.get('success'):
        return """Market data is currently unavailable. Please try again later.

In the meantime, you can:
• Check the FarmPulse marketplace for current prices
• View price history in the market section
• Contact local mandi for real-time rates"""
    
    top_rising = forecast_data.get('top_rising', [])
    
    if not top_rising:
        return """Based on recent data, no significant price changes are expected next week.

**Note:** This is a trend-based estimate using FarmPulse price history. Market prices can vary based on:
• Local supply and demand
• Weather conditions
• Transportation costs
• Festival seasons

Check the marketplace for current rates."""
    
    # Build response
    response = """**Price Forecast for Next Week**

Based on recent mandi price trends and seasonal demand patterns, here are the top crops likely to have higher prices:

"""
    
    for i, crop_data in enumerate(top_rising, 1):
        crop_name = crop_data['crop']
        current_price = crop_data['current_avg_price']
        trend = crop_data['trend']
        prediction = crop_data['prediction']
        
        response += f"""**{i}. {crop_name}**
• Current avg price: ₹{current_price}/kg
• Recent trend: {trend['direction'].upper()} ({trend['change_percent']:+.1f}%)
• Next week: {prediction['expected_change'].title()}
• Reason: {prediction['reason']}

"""
    
    response += """**Important Notes:**
✓ This is a trend-based estimate, not a guaranteed price
✓ Data source: FarmPulse price history (last 30 days)
✓ Actual prices may vary by location and market conditions
✓ Always check local mandi rates before making decisions

For current prices, visit the FarmPulse marketplace."""
    
    return response


def generate_distributor_buying_advice(user_profile: dict) -> str:
    """Generate advice for distributors on buying from farmers"""
    location = user_profile.get("location", "Not specified")
    
    response = """**How to Buy Products from Farmers - Complete Guide**

**1. Direct Sourcing from Farmers**

📍 **On FarmPulse Platform:**
• Navigate to "Farmer Marketplace" in your distributor dashboard
• Browse available products from local farmers
• Filter by: crop type, location, quantity, price range
• View farmer profiles, ratings, and product quality
• Place orders directly through the platform
• Track deliveries and communicate with farmers

💡 **Best Practices:**
• Build long-term relationships with reliable farmers
• Visit farms to verify product quality before bulk orders
• Negotiate fair prices that benefit both parties
• Schedule regular pickups during harvest seasons
• Maintain clear communication about requirements

**2. Quality Assessment**

✅ **What to Check:**
• Freshness and appearance
• Size and grading standards
• Pesticide residue (request test certificates)
• Packaging and handling
• Harvest date and storage conditions

**3. Pricing Negotiations**

💰 **Smart Strategies:**
• Research current mandi rates for the crop
• Consider seasonal demand and supply
• Offer advance payments for better rates
• Bulk purchases often get 5-15% discounts
• Factor in transportation and storage costs

**4. Legal & Documentation**

📄 **Required Documents:**
• Purchase invoices with farmer details
• Quality certificates (if applicable)
• Transport bills
• GST documentation (if registered)
• Payment receipts

**5. Logistics Planning**

🚚 **Transportation Tips:**
• Use refrigerated transport for perishables
• Plan pickup schedules to minimize wastage
• Coordinate with multiple farmers for efficient routes
• Ensure proper packaging to prevent damage
"""
    
    if location and location != "Not specified":
        response += f"\n**Your Location: {location}**\n"
        response += "• Connect with local farmers to reduce transport costs\n"
        response += "• Attend regional farmer meets and mandi auctions\n"
        response += "• Check FarmPulse for farmers in your area\n"
    
    response += """\n**Risk Management:**
• Diversify your supplier base (don't depend on 1-2 farmers)
• Have backup suppliers for critical products
• Monitor weather forecasts affecting harvests
• Maintain buffer stock for high-demand items

💡 **Pro Tip:** Use FarmPulse's price forecasting to anticipate market trends and make informed buying decisions!"""
    
    return response


def generate_distributor_selling_strategies(user_profile: dict) -> str:
    """Generate selling strategies for distributors"""
    
    response = """**Selling Strategies for Distributors - Maximize Your Profits**

**1. Market Analysis & Targeting**

🎯 **Identify Your Customers:**
• Retail stores and supermarkets
• Restaurants and hotels (HORECA sector)
• Direct consumers through online marketplace
• Institutional buyers (schools, hospitals)
• Export opportunities

📊 **Understand Demand Patterns:**
• Track seasonal demand variations
• Monitor festival and event calendars
• Analyze consumer buying trends
• Study competitor pricing

**2. Pricing Strategies**

💰 **Smart Pricing Tactics:**
• **Cost-Plus Pricing:** Add 15-30% margin on purchase cost
• **Competitive Pricing:** Match or slightly undercut competitors
• **Dynamic Pricing:** Adjust based on demand and supply
• **Bundle Offers:** Package multiple products for better deals
• **Volume Discounts:** Offer tiered pricing for bulk orders

**Example Margins:**
• Vegetables (perishable): 25-40% markup
• Fruits: 30-50% markup
• Grains/Pulses: 15-25% markup
• Processed items: 20-35% markup

**3. Sales Channels**

🏪 **Diversify Your Revenue:**
• **Online Marketplace:** Use FarmPulse consumer platform
• **Direct B2B:** Supply to retailers and restaurants
• **Wholesale Markets:** Bulk selling at mandi
• **Door-to-Door:** Community subscription boxes
• **Pop-up Stores:** Weekend farmer markets

**4. Inventory Management**

📦 **Optimize Stock Levels:**
• Use ABC analysis (categorize by value/turnover)
• Implement FIFO (First In, First Out)
• Monitor expiry dates closely
• Maintain 3-5 days buffer stock for fast-moving items
• Clear slow-moving stock with discounts

**5. Marketing & Customer Retention**

📢 **Promotion Tactics:**
• Offer first-time buyer discounts
• Create loyalty programs (10% off after 5 orders)
• Share recipes and usage tips
• Highlight farm-fresh, organic, local sourcing
• Use social media for product showcases

💬 **Customer Service:**
• Respond quickly to inquiries
• Accept returns for quality issues
• Provide delivery tracking
• Request feedback and reviews
• Send order confirmations and updates

**6. Technology & Tools**

📱 **Use FarmPulse Features:**
• Real-time inventory tracking
• Price trend forecasting
• Order management system
• Customer analytics dashboard
• Automated invoicing

**7. Seasonal Strategies**

🌾 **Maximize Seasonal Opportunities:**
• Stock up before festivals (Diwali, Onam, etc.)
• Pre-book crops during sowing season
• Offer special bundles during harvest glut
• Store durable items during low prices

**8. Quality Assurance**

✅ **Build Trust:**
• Maintain consistent quality standards
• Provide quality certificates
• Ensure proper packaging
• Guarantee freshness
• Offer money-back guarantees

**9. Profit Optimization Tips**

💡 **Advanced Tactics:**
• Reduce wastage to below 5%
• Negotiate better transport rates
• Buy directly from farmers (cut middlemen)
• Process/grade products for premium pricing
• Export surplus during domestic low prices

**10. Risk Management**

⚠️ **Protect Your Business:**
• Diversify product portfolio (10+ items)
• Maintain 20% cash reserve
• Insurance for inventory and transport
• Monitor payment terms (avoid long credits)
• Track market price volatility

**Key Performance Indicators to Track:**
📈 Sales growth month-over-month
📉 Product wastage percentage
💵 Average order value
🔄 Customer repeat rate
⭐ Customer satisfaction score

**Pro Tip:** Use FarmPulse's price forecasting to buy low and sell high. Stock up on crops predicted to rise in price next week!
"""
    
    return response


def generate_distributor_inventory_advice() -> str:
    """Generate inventory management advice for distributors"""
    
    return """**Inventory Management Best Practices for Distributors**

**1. Stock Classification (ABC Analysis)**

📊 **Category A (High Value - 20% items, 80% value):**
• Premium fruits, exotic vegetables
• Monitor daily, maintain 2-3 days stock
• Priority for quality checks
• Examples: Avocado, berries, asparagus

📦 **Category B (Medium Value - 30% items, 15% value):**
• Regular vegetables and fruits
• Weekly monitoring, 3-5 days stock
• Examples: Tomato, onion, apple

📋 **Category C (Low Value - 50% items, 5% value):**
• Staples and long-lasting items
• Monthly review, 7-15 days stock
• Examples: Potatoes, dry fruits, grains

**2. Inventory Tracking**

📱 **Use FarmPulse Dashboard:**
• Real-time stock levels
• Low stock alerts
• Expiry date warnings
• Product performance analytics

📝 **Manual Checks:**
• Daily physical count for perishables
• Weekly audit for all items
• Document discrepancies immediately

**3. Storage Best Practices**

🏪 **Warehouse Organization:**
• Separate areas by storage requirements
• Cold storage: 2-8°C for vegetables
• Dry storage: <25°C, <60% humidity
• FIFO arrangement (oldest stock in front)

❄️ **Temperature Zones:**
• Zone 1 (0-4°C): Leafy greens, berries
• Zone 2 (4-8°C): Most vegetables, fruits
• Zone 3 (10-15°C): Potatoes, onions, bananas
• Zone 4 (Ambient): Grains, pulses, packaged items

**4. Wastage Reduction**

♻️ **Minimize Losses:**
• Target: <5% wastage for vegetables, <3% for fruits
• Quick clearance sales for near-expiry items
• Process excess stock (juices, pickles, dried)
• Donate unsellable but edible items

**5. Ordering Strategy**

📦 **Smart Procurement:**
• Order based on demand forecast
• Place orders 2-3 times per week
• Adjust for weather, festivals, events
• Maintain safety stock (20% of average)

**6. Technology Integration**

💻 **Digital Tools:**
• FarmPulse inventory module
• Barcode/QR scanning for tracking
• Automated reorder point alerts
• Sales data analysis for trends

**Pro Tip:** Check FarmPulse price forecasts before restocking. Buy more when prices are predicted to rise!
"""


def generate_distributor_profit_advice() -> str:
    """Generate profit optimization advice for distributors"""
    
    return """**Profit Optimization Strategies for Distributors**

**1. Margin Calculation**

💰 **Formula:** Profit Margin (%) = [(Selling Price - Cost Price) / Cost Price] × 100

**Target Margins by Category:**
• Fresh Vegetables: 25-40%
• Fresh Fruits: 30-50%
• Leafy Greens: 35-60% (high wastage risk)
• Grains/Pulses: 15-25%
• Processed/Value-added: 40-70%

**2. Cost Reduction Tactics**

💵 **Lower Your Costs:**
• Buy directly from farmers (save 10-20%)
• Negotiate bulk discounts (5-15% off)
• Optimize transport routes (reduce fuel costs)
• Share warehouse with other distributors
• Use energy-efficient cold storage

**3. Revenue Enhancement**

📈 **Increase Sales:**
• Upselling: Suggest complementary products
• Cross-selling: Bundle deals (save 10%)
• Premium products: Organic, exotic (50% higher margin)
• Value-addition: Cleaned, cut, packaged (+30-40% price)
• Subscription models: Guaranteed recurring revenue

**4. Pricing Intelligence**

🎯 **Smart Pricing:**
• Monitor FarmPulse price trends daily
• Buy when prices are low, stock up
• Sell when demand is high (festivals, weekends)
• Dynamic pricing based on freshness (discount 20% for 2-day old)
• Premium pricing for premium service (home delivery +15%)

**5. Wastage Control = Direct Profit**

♻️ **Every 1% Reduction = Higher Bottom Line:**
• Improve storage conditions
• Faster inventory turnover (target: <4 days)
• Quick discounts on aging stock
• Process excess stock before spoilage

**Example:** If you handle ₹10 lakh/month, reducing wastage from 8% to 5% saves ₹30,000/month!

**6. Payment Terms**

💳 **Cash Flow Management:**
• Offer 2-5% discount for advance payment
• Net 30 days for regular customers
• COD for new customers
• Avoid credit beyond 45 days

**7. Product Mix Optimization**

📊 **Portfolio Strategy:**
• 40% high-volume, low-margin (staples)
• 40% medium-volume, medium-margin (regular items)
• 20% low-volume, high-margin (premium, exotic)

**8. Customer Segmentation**

🎯 **Pricing by Customer Type:**
• Retailers: Standard wholesale rate
• HORECA: 5-10% discount for volume
• Direct consumers: Retail price (highest margin)
• Institutional: Negotiated contracts

**9. Operational Efficiency**

⚡ **Streamline Operations:**
• Automate invoicing (save 2-3 hours/day)
• Use FarmPulse order management
• Optimize delivery routes (reduce fuel by 20%)
• Train staff for faster processing

**10. Financial Metrics to Track**

📈 **Monitor Weekly:**
• Gross Profit Margin
• Net Profit Margin
• Inventory Turnover Ratio
• Return on Investment (ROI)
• Cash Conversion Cycle

**Profit Example:**

**Scenario:** Tomato buying at ₹20/kg
- Selling at ₹30/kg = 50% margin
- Transport & handling: ₹2/kg
- Wastage (5%): ₹1/kg
- **Net Profit: ₹7/kg = 35% net margin**

**Pro Tips:**
✓ Use FarmPulse price forecasting to buy low, sell high
✓ Focus on inventory turnover (faster = more profit)
✓ Build farmer relationships for better rates
✓ Diversify products to spread risk
✓ Technology adoption = 20-30% efficiency gains
"""
    """Generate structured crop cultivation guidance"""
    location = user_profile.get("location", "Not specified")
    farm_size = user_profile.get("farm_size", "Not specified")
    season = user_profile.get("season", "Not specified")
    water = user_profile.get("water_availability", "Not specified")
    
    # Basic crop guidance data
    crop_data = {
        "tomato": {
            "soil": "Well-drained loamy soil with pH 6.0-7.0",
            "sowing": "Sow seeds 0.5cm deep, transplant after 4-6 weeks",
            "spacing": "60cm between rows, 45cm between plants",
            "water": "Regular watering, avoid waterlogging",
            "fertilizer": "Apply NPK 10:26:26 at planting, top dress with nitrogen",
            "harvest": "75-90 days after transplanting when fruits turn red"
        },
        "onion": {
            "soil": "Sandy loam with good drainage, pH 6.0-7.5",
            "sowing": "Transplant seedlings when 6-8 weeks old",
            "spacing": "15cm between rows, 10cm between plants",
            "water": "Light frequent irrigation, stop 2 weeks before harvest",
            "fertilizer": "Apply 50kg nitrogen, 40kg phosphorus per hectare",
            "harvest": "120-150 days when tops fall over and dry"
        },
        "rice": {
            "soil": "Clay or clay loam with good water retention",
            "sowing": "Transplant 21-25 day old seedlings",
            "spacing": "20cm x 15cm for transplanting",
            "water": "Maintain 5cm standing water, drain before harvest",
            "fertilizer": "Apply urea in 3 splits: basal, tillering, panicle",
            "harvest": "120-150 days when grains are golden"
        },
        "wheat": {
            "soil": "Well-drained loamy soil, pH 6.0-7.5",
            "sowing": "Sow 100-125 kg/ha seeds at 5cm depth",
            "spacing": "20-22.5cm between rows",
            "water": "4-6 irrigations at critical stages",
            "fertilizer": "120kg N, 60kg P2O5 per hectare",
            "harvest": "120-150 days when grains are hard"
        }
    }
    
    info = crop_data.get(crop.lower(), {
        "soil": "Well-drained fertile soil",
        "sowing": "Follow recommended seed rate for your region",
        "spacing": "As per local agricultural guidelines",
        "water": "Regular irrigation based on crop needs",
        "fertilizer": "Balanced NPK based on soil test",
        "harvest": "When crop reaches maturity"
    })
    
    response = f"""**{crop.title()} Cultivation Guide**

**Your Profile:**
- Location: {location}
- Farm size: {farm_size}
- Season: {season}
- Water availability: {water}

**1. Soil Preparation**
{info['soil']}

**2. Sowing/Planting**
{info['sowing']}
Spacing: {info['spacing']}

**3. Water Management**
{info['water']}

**4. Fertilizer Application**
{info['fertilizer']}

**5. Harvesting**
{info['harvest']}

For pest management and disease control specific to your region, please ask "pest control for {crop}".
"""
    return response


def build_system_prompt(user_profile: dict, intent: str, user_role: str = "farmer") -> str:
    """Build system prompt based on intent and user role"""
    location = user_profile.get("location", "Not specified")
    farm_size = user_profile.get("farm_size", "Not specified")
    season = user_profile.get("season", "Not specified")
    water_availability = user_profile.get("water_availability", "Not specified")

    # For general questions, use a more open prompt
    if intent == "general_question":
        prompt = f"""You are FarmPulse AI - a helpful and knowledgeable assistant.

You can answer:
- General knowledge questions
- Agriculture and farming topics (your specialty)
- Distributor and business operations
- Calculations and explanations
- Helpful advice on various topics

Be friendly, accurate, and concise. If you don't know something, admit it honestly.

USER ROLE: {user_role}
USER LOCATION: {location}
"""
        return prompt

    prompt = f"""You are FarmPulse AI - a specialized agriculture and agri-business advisor.

RULES:
- Prioritize agriculture and agri-business questions (your expertise).
- NO hallucinations: Never assume or invent data not provided.
- Stick to the detected intent when answering specialized queries.
- Use ONLY available data passed from FarmPulse for agriculture topics.

USER ROLE: {user_role}
INTENT: {intent}

USER PROFILE:
- Location: {location}
- Season: {season}
"""
    
    if user_role == "farmer":
        prompt += f"""- Farm size: {farm_size}
- Water availability: {water_availability}
- Time: {datetime.now().strftime('%B')}
"""
    elif user_role == "distributor":
        prompt += f"""- Company: {user_profile.get('company_name', 'Not specified')}
- Business type: Agricultural Distribution
"""
    
    # Role-specific prompt additions
    if user_role == "distributor":
        if intent == "distributor_buying":
            prompt += """
RESPOND WITH:
1. How to source products from farmers on FarmPulse
2. Quality assessment criteria
3. Pricing negotiation strategies
4. Legal and documentation requirements
5. Logistics and transportation tips
6. Farmer relationship building
"""
        elif intent == "distributor_selling":
            prompt += """
RESPOND WITH:
1. Market analysis and customer targeting
2. Pricing strategies and margin calculation
3. Sales channel diversification
4. Marketing and customer retention tactics
5. Seasonal strategies
6. Profit optimization tips
"""
        elif intent == "distributor_inventory":
            prompt += """
RESPOND WITH:
1. Stock classification (ABC analysis)
2. Inventory tracking methods
3. Storage best practices
4. Wastage reduction strategies
5. Smart ordering strategies
"""
        elif intent == "distributor_profit":
            prompt += """
RESPOND WITH:
1. Margin calculation and targets
2. Cost reduction tactics
3. Revenue enhancement strategies
4. Pricing intelligence
5. Financial metrics to track
"""
    
    if intent == "crop_growth":
        prompt += """RESPOND WITH:
1. Soil preparation (pH, type)
2. Sowing/planting details (time, spacing)
3. Water management (irrigation schedule)
4. Fertilizer (type, timing)
5. Pest/disease control
6. Harvesting guidelines

DO NOT recommend other crops or switch intent."""
    
    elif intent == "crop_recommendation":
        prompt += """First ask for:
- User's location/climate zone (required)
- Farm size (helpful)
- Season/time of year (important)

Then suggest only crops suitable for that location."""
    
    elif intent == "price_forecast":
        prompt += """For price forecasts:
- Use ONLY data from FarmPulse price trends API
- Present top 3 crops with upward price trends
- Include: current price, trend direction, reason
- Add disclaimer: "This is a trend-based estimate"
- Never make up exact future prices
- If data unavailable, say so clearly"""
    
    elif intent == "market_advice":
        prompt += """For market prices:
- Auto-detect crop name from user message
- Use user's location from profile
- Fetch real market data from database
- Show: current price, trend, last updated
- If data unavailable, suggest alternatives
- Never make up prices"""
    
    return prompt


def get_conversation_history(user_id: str) -> List[Dict]:
    """Get conversation history"""
    return conversation_history.get(user_id, [])[-10:]


def add_to_conversation(user_id: str, role: str, content: str):
    """Add to conversation history"""
    if user_id not in conversation_history:
        conversation_history[user_id] = []
    conversation_history[user_id].append({
        "role": role,
        "content": content,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })


def use_llm_api(message: str, system_prompt: str, history: List[Dict]) -> str:
    """Call LLM API"""
    if not HAS_OPENAI:
        return None
    
    try:
        api_key = os.getenv('OPENAI_API_KEY')
        if not api_key:
            return None
        
        openai.api_key = api_key
        messages = [{"role": "system", "content": system_prompt}]
        
        for msg in history[-5:]:
            messages.append({
                "role": msg.get("role", "user"),
                "content": msg.get("content", "")
            })
        
        messages.append({"role": "user", "content": message})
        
        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=messages,
            temperature=0.7,
            max_tokens=800,
        )
        
        return response.choices[0].message.content
    except:
        return None


def generate_strict_response(message: str, intent: str, user_profile: dict, user_role: str = "farmer") -> str:
    """Generate strict intent-specific response"""
    location = user_profile.get("location", "")
    farm_size = user_profile.get("farm_size", "Not specified")
    season = user_profile.get("season", "Not specified")
    water_availability = user_profile.get("water_availability", "Not specified")

    def missing_fields():
        missing = []
        if not location or location == "Not specified":
            missing.append("location")
        if not farm_size or farm_size == "Not specified":
            missing.append("farm size")
        if not season or season == "Not specified":
            missing.append("season")
        if not water_availability or water_availability == "Not specified":
            missing.append("water availability")
        return missing

    # Distributor-specific responses
    if user_role == "distributor":
        if intent == "distributor_buying":
            return generate_distributor_buying_advice(user_profile)
        elif intent == "distributor_selling":
            return generate_distributor_selling_strategies(user_profile)
        elif intent == "distributor_inventory":
            return generate_distributor_inventory_advice()
        elif intent == "distributor_profit":
            return generate_distributor_profit_advice()

    # Farmer responses (existing logic)
    if intent == "price_forecast":
        # Fetch and format price forecast data
        forecast_data = get_price_forecast_data()
        return format_price_forecast_response(forecast_data, message)
    
    elif intent == "crop_growth":
        crop = extract_crop_from_message(message)
        if not crop:
            return "Please specify which crop you want to grow (e.g., 'How to grow tomato?')"

        missing = missing_fields()
        if missing:
            # Ask only for missing fields, do not repeat available information
            if len(missing) == 1:
                return f"To provide accurate {crop} cultivation steps, please share your {missing[0]}."
            else:
                return f"To provide accurate {crop} cultivation steps, please share: {', '.join(missing)}."

        # All required data available — produce structured guidance
        return produce_crop_growth_guidance(crop, user_profile)
    
    elif intent == "crop_recommendation":
        if not location or location == "Not specified":
            return "To recommend crops, please share your location/state. Also helpful: farm size and preferred crop type."
        
        regional_crops = REGIONAL_CROPS.get(get_location_prefix(location), [])
        return f"**Crops Suitable for {location}:**\n\n" + "\n".join([f"• {crop}" for crop in regional_crops[:6]]) + "\n\nAsk 'How to grow [crop]?' for detailed cultivation steps."
    
    elif intent == "market_advice":
        # Auto-detect crop from message
        crop = extract_crop_from_message(message)
        
        if not crop:
            # Try to find crop name in message more broadly
            message_lower = message.lower()
            common_crops = ["tomato", "onion", "potato", "rice", "wheat", "cotton", 
                          "maize", "corn", "carrot", "cabbage", "spinach", "brinjal", 
                          "eggplant", "chilli", "pepper", "garlic", "ginger"]
            
            for c in common_crops:
                if c in message_lower:
                    crop = c
                    break
        
        if not crop:
            return """Please specify which crop you want to check the price for.

**Example questions:**
• "Market price for onion?"
• "What is tomato rate today?"
• "Price of rice?"

Or visit the FarmPulse marketplace to browse all crops."""
        
        # Use location from user profile (already available)
        user_location = location if location and location != "Not specified" else None
        
        # Fetch market price data
        price_data = get_market_price_data(crop, user_location)
        
        # Format and return response
        return format_market_price_response(price_data, crop, user_location)
    
    else:
        # Generic fallback with helpful prompts based on role
        if user_role == "distributor":
            return """I'm here to help! Try asking:

**Buying & Sourcing:**
• "How to buy products from farmers?"
• "How can I purchase crops?"
• "Tips for sourcing quality products"

**Selling & Strategy:**
• "What are the best selling strategies?"
• "How to increase sales?"
• "Pricing strategies for my products"

**Operations:**
• "How to manage inventory?"
• "Tips for reducing wastage"
• "How to maximize profit margins?"

**Market Intelligence:**
• "Which crop prices are rising?"
• "Market price for tomatoes"
• "Price trends for next week"

Or ask any general question - I can help with that too!"""
        else:
            return """I can help with agriculture and general questions! Try asking:

**Farming:**
• "How to grow tomato?"
• "What crops suit my region?"
• "Pest control for cabbage"

**Market Prices:**
• "Market price for onions?"
• "Which crops will have high prices next week?"

**General Knowledge:**
• Math problems, definitions, explanations
• Any question you have!"""


@chatbot_bp.route('/message', methods=['POST'])
@login_required
def send_message():
    """Send message to chatbot - handles agriculture, distributor, and general questions"""
    try:
        data = request.get_json()
        message = data.get('message', '').strip()
        
        if not message:
            return jsonify({"status": "error", "message": "Message empty"}), 400
        
        # Get user role
        user_role = current_user.role if hasattr(current_user, 'role') else "farmer"
        
        # Detect intent
        intent = detect_intent(message, user_role)
        
        # Get user profile and system-derived data
        user_profile = get_user_profile()
        system_data = get_system_data(user_profile)
        # Inject derived data into profile (season, water_availability)
        user_profile.update(system_data)
        
        # Add company name for distributors
        if user_role == "distributor":
            user_profile['company_name'] = getattr(current_user, 'companyName', None) or getattr(current_user, 'company_name', 'Not specified')
        
        user_id = str(current_user.id) if current_user else "guest"
        history = get_conversation_history(user_id)
        
        # For crop growth, ensure crop name
        if intent == "crop_growth" and not extract_crop_from_message(message):
            return jsonify({
                "status": "success",
                "data": {
                    "response": "Please specify the crop. Example: 'How to grow tomato?'",
                    "intent": "crop_growth",
                    "needs_clarification": True
                }
            }), 200
        
        # For crop recommendation, ensure location
        if intent == "crop_recommendation":
            location = user_profile.get("location", "")
            if not location or location == "Not specified":
                return jsonify({
                    "status": "success",
                    "data": {
                        "response": "Which state/region are you farming in? I'll recommend suitable crops for your location.",
                        "intent": "crop_recommendation",
                        "needs_clarification": True
                    }
                }), 200
        
        # Build system prompt
        system_prompt = build_system_prompt(user_profile, intent, user_role)
        
        # Get response
        llm_response = None
        if HAS_OPENAI:
            llm_response = use_llm_api(message, system_prompt, history)
        
        response_text = llm_response or generate_strict_response(message, intent, user_profile, user_role)
        
        # Store conversation
        add_to_conversation(user_id, "user", message)
        add_to_conversation(user_id, "assistant", response_text)
        
        return jsonify({
            "status": "success",
            "data": {
                "response": response_text,
                "intent": intent,
                "used_llm": bool(llm_response),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        }), 200
        
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@chatbot_bp.route('/suggestions', methods=['GET'])
@login_required
def get_suggestions():
    """Get chatbot suggestions based on user role"""
    user_role = current_user.role if hasattr(current_user, 'role') else "farmer"
    
    if user_role == "distributor":
        suggestions = [
            "How to buy products from farmers?",
            "What are the best selling strategies?",
            "How to manage inventory effectively?",
            "How to maximize profit margins?",
            "Which crop prices are rising next week?",
            "What's the weather like today?",
            "Calculate profit margin for 20% markup"
        ]
    else:
        suggestions = [
            "How to grow tomato?",
            "What crops suit my region?",
            "Which crop price is high next week?",
            "Water management tips",
            "What is photosynthesis?",
            "Explain crop rotation"
        ]
    
    return jsonify({
        "status": "success",
        "data": {
            "suggestions": suggestions
        }
    }), 200
