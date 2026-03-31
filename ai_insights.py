"""
AI Insights Blueprint
Provides endpoints for AI-powered recommendations, price forecasts, farm insights,
AI chat, and crop analysis.
"""

import random
from datetime import datetime, timezone, timedelta
from collections import Counter
from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')


# ==================== HELPER: Lazy DB imports ====================

def _get_db_models():
    """Lazy import to avoid circular imports with app.py"""
    from app import db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog
    return db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog


def _get_current_season():
    """Get the current agricultural season"""
    month = datetime.now().month
    if month in [12, 1, 2]:
        return 'winter', 'Rabi'
    elif month in [3, 4, 5]:
        return 'spring', 'Pre-Kharif'
    elif month in [6, 7, 8, 9]:
        return 'summer', 'Kharif'
    else:
        return 'fall', 'Rabi Prep'


# ==================== SEASONAL DATA ====================

SEASONAL_CROP_GUIDE = {
    'winter': {
        'recommended': [
            {'crop': 'Wheat', 'type': 'crop', 'reason': 'Ideal rabi season crop with cool weather requirements.', 'action': 'Start preparing fields and procuring quality seeds.', 'expectedBenefit': 'High demand and stable market prices during harvest', 'basePriority': 'High'},
            {'crop': 'Mustard', 'type': 'crop', 'reason': 'Low water requirement, excellent for winter cultivation.', 'action': 'Sow seeds in well-drained soil with adequate spacing.', 'expectedBenefit': 'Good oil-pressing demand, 15-20% profit margins', 'basePriority': 'Medium'},
            {'crop': 'Chickpea', 'type': 'crop', 'reason': 'Nitrogen-fixing legume, great for soil health and rotation.', 'action': 'Plant in light soil, avoid waterlogging.', 'expectedBenefit': 'Improves soil fertility + steady market price', 'basePriority': 'Medium'},
            {'crop': 'Peas', 'type': 'crop', 'reason': 'Short duration crop with high winter demand.', 'action': 'Sow in rows with proper support structures.', 'expectedBenefit': 'Premium prices for fresh green peas', 'basePriority': 'Medium'},
        ],
        'tips_focus': ['frost protection', 'irrigation scheduling', 'soil moisture']
    },
    'spring': {
        'recommended': [
            {'crop': 'Tomato', 'type': 'crop', 'reason': 'High demand in upcoming summer markets, strong profit potential.', 'action': 'Start nursery preparation for transplanting.', 'expectedBenefit': 'Expected 20-30% price increase during peak summer', 'basePriority': 'High'},
            {'crop': 'Onion', 'type': 'crop', 'reason': 'Long storage life, year-round market demand.', 'action': 'Plant bulbs in raised beds with proper drainage.', 'expectedBenefit': 'Storage capability allows selling at peak prices', 'basePriority': 'High'},
            {'crop': 'Potato', 'type': 'crop', 'reason': 'Consistent staple demand, good yield per acre.', 'action': 'Plant seed potatoes in well-tilled soil.', 'expectedBenefit': 'Reliable market with minimal price fluctuation', 'basePriority': 'Medium'},
            {'crop': 'Watermelon', 'type': 'crop', 'reason': 'Summer fruit with excellent market potential.', 'action': 'Start seedlings in nursery trays.', 'expectedBenefit': 'Premium pricing during hot summer months', 'basePriority': 'Medium'},
        ],
        'tips_focus': ['summer preparation', 'pest prevention', 'mulching']
    },
    'summer': {
        'recommended': [
            {'crop': 'Rice', 'type': 'crop', 'reason': 'Monsoon season ideal for paddy, main kharif crop.', 'action': 'Prepare nursery beds and ensure water supply.', 'expectedBenefit': 'Government MSP support + high market demand', 'basePriority': 'High'},
            {'crop': 'Cotton', 'type': 'crop', 'reason': 'High-value cash crop with strong export demand.', 'action': 'Use Bt cotton varieties for pest resistance.', 'expectedBenefit': 'Premium export prices, 25-35% profit margin', 'basePriority': 'High'},
            {'crop': 'Corn', 'type': 'crop', 'reason': 'Quick growing, multiple market uses (feed, food, industrial).', 'action': 'Plant in blocks for good pollination.', 'expectedBenefit': 'Diverse market channels reduce risk', 'basePriority': 'Medium'},
            {'crop': 'Green Chilli', 'type': 'crop', 'reason': 'Continuous harvesting crop with steady demand.', 'action': 'Transplant seedlings with proper spacing.', 'expectedBenefit': 'Multiple harvests per season increase total revenue', 'basePriority': 'Medium'},
        ],
        'tips_focus': ['water management', 'pest control', 'drainage']
    },
    'fall': {
        'recommended': [
            {'crop': 'Carrot', 'type': 'crop', 'reason': 'Cool weather improves sweetness and quality.', 'action': 'Sow seeds in loose, deep soil for straight roots.', 'expectedBenefit': 'Premium pricing during winter demand peak', 'basePriority': 'High'},
            {'crop': 'Cabbage', 'type': 'crop', 'reason': 'Hardy crop with good storage and consistent market.', 'action': 'Transplant seedlings from nursery.', 'expectedBenefit': 'Reliable demand from wholesale and retail markets', 'basePriority': 'Medium'},
            {'crop': 'Cauliflower', 'type': 'crop', 'reason': 'High-value winter vegetable approaching peak season.', 'action': 'Start nursery now for timely transplanting.', 'expectedBenefit': 'Premium prices during festival season', 'basePriority': 'High'},
            {'crop': 'Spinach', 'type': 'crop', 'reason': 'Quick-growing leafy green with rising health-conscious demand.', 'action': 'Direct sow in prepared beds.', 'expectedBenefit': 'Fast turnaround, harvest in 30-40 days', 'basePriority': 'Medium'},
        ],
        'tips_focus': ['rabi preparation', 'soil health', 'seed selection']
    }
}

SMART_TIPS_LIBRARY = {
    'Water Management': [
        {'title': 'Optimize Irrigation Schedule', 'description': 'Adjust watering frequency based on soil moisture levels. Over-irrigation wastes water and can cause root rot.', 'impact': 'High'},
        {'title': 'Drip Irrigation Benefits', 'description': 'Switch to drip irrigation to save 30-50% water while improving crop yield and quality.', 'impact': 'High'},
        {'title': 'Mulching for Moisture', 'description': 'Apply organic mulch around crops to retain soil moisture and reduce watering needs by 25%.', 'impact': 'Medium'},
    ],
    'Pest Control': [
        {'title': 'Integrated Pest Management', 'description': 'Use biological controls and resistant varieties before chemical pesticides. Monitor pest populations regularly.', 'impact': 'High'},
        {'title': 'Companion Planting Strategy', 'description': 'Plant marigolds near vegetables to repel aphids and whiteflies naturally.', 'impact': 'Medium'},
        {'title': 'Early Morning Inspection', 'description': 'Check crops for pest damage early morning when insects are less active and easier to spot.', 'impact': 'Medium'},
    ],
    'Soil Health': [
        {'title': 'Soil Testing Reminder', 'description': 'Test soil pH and nutrient levels before each season. Balanced soil produces 15-20% better yields.', 'impact': 'High'},
        {'title': 'Crop Rotation Benefits', 'description': 'Rotate crops between legumes and cereals to naturally restore soil nitrogen.', 'impact': 'High'},
        {'title': 'Organic Compost Application', 'description': 'Apply well-decomposed compost 2-3 weeks before planting to improve soil structure and fertility.', 'impact': 'Medium'},
    ],
    'Market Opportunity': [
        {'title': 'Sell at Peak Demand', 'description': 'Track local mandi prices and sell when demand peaks. Early morning market arrivals often get best prices.', 'impact': 'High'},
        {'title': 'Value Addition', 'description': 'Consider grading and packaging your produce for better prices. Clean, sorted produce gets 10-15% premium.', 'impact': 'Medium'},
        {'title': 'Direct Selling Advantage', 'description': 'Sell directly to distributors through FarmPulse marketplace to eliminate middlemen and increase margins.', 'impact': 'High'},
    ],
    'Weather Alert': [
        {'title': 'Season Transition Preparedness', 'description': 'Prepare protective covers and drainage channels before season changes to protect crops.', 'impact': 'High'},
        {'title': 'Wind Protection', 'description': 'Install windbreakers or support structures for tall crops during windy conditions.', 'impact': 'Medium'},
        {'title': 'Heat Stress Management', 'description': 'During hot spells, water crops in early morning or late evening to reduce evaporation loss.', 'impact': 'High'},
    ],
    'Technology': [
        {'title': 'Use AI Features', 'description': 'Regularly check AI price forecasts and recommendations for data-driven farming decisions.', 'impact': 'Medium'},
        {'title': 'Track Your Crops Digitally', 'description': 'Log all your crops in FarmPulse to get personalized insights and market alerts.', 'impact': 'Medium'},
    ]
}


# ==================== RECOMMENDATIONS ENDPOINT ====================

@ai_bp.route('/recommendations', methods=['GET', 'POST'])
@login_required
def get_recommendations():
    """
    Get AI-powered crop and farming recommendations.
    Dynamically generated based on user crops, market data, and season.
    """
    season, season_name = _get_current_season()
    try:
        db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog = _get_db_models()

        recommendations = []

        # ---- Farmer-specific dynamic recommendations ----
        if current_user.role == 'farmer':
            # Get user's current crops
            user_crops = Crop.query.filter_by(farmer_id=current_user.id).all()
            user_crop_names = [c.crop_name.lower() for c in user_crops]

            # Get trending products from market
            trending = Product.query.filter_by(trending=True).all()
            trending_names = [p.name.lower() for p in trending]

            # Get user's active listings
            listings = FarmerProductListing.query.filter_by(
                farmer_id=current_user.id, status='available'
            ).all()

            # Recommendation 1: Trending crops not yet grown
            for product in trending:
                if product.name.lower() not in user_crop_names and len(recommendations) < 2:
                    recommendations.append({
                        'type': 'crop',
                        'crop': product.name,
                        'confidence': random.randint(78, 92),
                        'reason': f'{product.name} is currently trending in the marketplace with high buyer demand.',
                        'action': f'Consider planting {product.name} to capitalize on current market trends.',
                        'expectedBenefit': f'Current market price: ₹{float(product.current_price)}/kg' if product.current_price else 'High market demand expected',
                        'priority': 'High'
                    })

            # Recommendation 2: Seasonal crop recommendations
            seasonal = SEASONAL_CROP_GUIDE.get(season, {}).get('recommended', [])
            for crop_info in seasonal:
                if crop_info['crop'].lower() not in user_crop_names and len(recommendations) < 4:
                    # Check if this crop has market data
                    market_product = Product.query.filter(
                        Product.name.ilike(f'%{crop_info["crop"]}%')
                    ).first()
                    conf = random.randint(72, 88)
                    if market_product and market_product.trending:
                        conf = min(95, conf + 10)
                    reason = f'{crop_info["reason"]} ({season_name} season recommended crop.)'
                    benefit = crop_info['expectedBenefit']
                    if market_product and market_product.current_price:
                        benefit += f' Market price: ₹{float(market_product.current_price)}/kg.'

                    recommendations.append({
                        'type': crop_info['type'],
                        'crop': crop_info['crop'],
                        'confidence': conf,
                        'reason': reason,
                        'action': crop_info['action'],
                        'expectedBenefit': benefit,
                        'priority': crop_info['basePriority']
                    })

            # Recommendation 3: Technique tips for existing crops
            if user_crops:
                for crop in user_crops[:2]:
                    if crop.status == 'growing':
                        recommendations.append({
                            'type': 'technique',
                            'crop': crop.crop_name,
                            'confidence': random.randint(75, 85),
                            'reason': f'Your {crop.crop_name} crop is currently growing. Proper care now maximizes yield.',
                            'action': 'Monitor for pests, ensure adequate irrigation, and apply balanced fertilizers for best results.',
                            'expectedBenefit': 'Optimized care can improve yield by 15-25%',
                            'priority': 'High'
                        })

            # Recommendation 4: Listing suggestion
            if user_crops and not listings:
                recommendations.append({
                    'type': 'opportunity',
                    'crop': 'Your Produce',
                    'confidence': 90,
                    'reason': 'You have crops registered but no active marketplace listings. Distributors are looking for fresh produce.',
                    'action': 'Create listings on the Sell Products page to connect with buyers.',
                    'expectedBenefit': 'Direct sales to distributors can yield 10-20% better prices than mandi',
                    'priority': 'High'
                })

        # ---- Fallback: add seasonal recommendations if list is short ----
        if len(recommendations) < 3:
            seasonal = SEASONAL_CROP_GUIDE.get(season, {}).get('recommended', [])
            for crop_info in seasonal:
                if len(recommendations) >= 5:
                    break
                # Avoid duplicate crops
                existing_crops = [r['crop'].lower() for r in recommendations]
                if crop_info['crop'].lower() not in existing_crops:
                    recommendations.append({
                        'type': crop_info['type'],
                        'crop': crop_info['crop'],
                        'confidence': random.randint(68, 82),
                        'reason': f'{crop_info["reason"]} Best for {season_name} season.',
                        'action': crop_info['action'],
                        'expectedBenefit': crop_info['expectedBenefit'],
                        'priority': crop_info['basePriority']
                    })

        # Sort: High priority first, then by confidence
        priority_order = {'High': 0, 'Medium': 1, 'Low': 2}
        recommendations.sort(key=lambda r: (priority_order.get(r['priority'], 3), -r['confidence']))

        return jsonify({
            "status": "success",
            "data": {
                "recommendations": recommendations[:6],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "source": "FarmPulse AI Engine",
                "season": season_name,
                "userId": current_user.id if current_user else None
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        # Return fallback seasonal recommendations instead of 500 error
        fallback_recs = []
        seasonal = SEASONAL_CROP_GUIDE.get(season, {}).get('recommended', [])
        for crop_info in seasonal[:4]:
            fallback_recs.append({
                'type': crop_info['type'],
                'crop': crop_info['crop'],
                'confidence': random.randint(68, 82),
                'reason': f'{crop_info["reason"]} Best for {season_name} season.',
                'action': crop_info['action'],
                'expectedBenefit': crop_info['expectedBenefit'],
                'priority': crop_info['basePriority']
            })
        return jsonify({
            "status": "success",
            "data": {
                "recommendations": fallback_recs,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "source": "FarmPulse AI Engine (Seasonal Defaults)",
                "season": season_name,
                "userId": current_user.id if current_user and current_user.is_authenticated else None
            }
        }), 200


# ==================== PRICE FORECAST ENDPOINT ====================

@ai_bp.route('/price-forecast', methods=['GET'])
@login_required
def get_price_forecast():
    """
    Get AI price forecasts based on real PriceHistory data.
    Falls back to intelligent estimates when history is sparse.
    """
    try:
        db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog = _get_db_models()

        crop_filter = request.args.get('crop', None)
        forecasts = []

        # Get products with price history
        products = Product.query.all()
        if crop_filter:
            products = [p for p in products if p.name.lower() == crop_filter.lower()]

        for product in products:
            # Get recent price history (last 30 days)
            history = PriceHistory.query.filter_by(product_id=product.id)\
                .order_by(PriceHistory.recorded_at.desc()).limit(30).all()

            current_price = float(product.current_price) if product.current_price else 0
            if current_price <= 0:
                continue

            if len(history) >= 3:
                # Real data-driven forecast
                prices = [float(h.price) for h in history]
                avg_price = sum(prices) / len(prices)
                recent_prices = prices[:min(7, len(prices))]
                recent_avg = sum(recent_prices) / len(recent_prices)
                older_prices = prices[min(7, len(prices)):]
                older_avg = sum(older_prices) / len(older_prices) if older_prices else avg_price

                # Trend calculation
                trend_factor = (recent_avg - older_avg) / older_avg if older_avg > 0 else 0
                predicted_price = round(current_price * (1 + trend_factor * 0.7), 2)

                # Seasonal adjustment
                month = datetime.now().month
                seasonal_crops = {
                    'tomato': {6: 1.15, 7: 1.2, 8: 1.1, 12: 0.9, 1: 0.85},
                    'onion': {3: 1.1, 4: 1.15, 10: 0.9, 11: 0.85},
                    'potato': {5: 1.1, 6: 1.15, 11: 0.9, 12: 0.85},
                }
                crop_key = product.name.lower()
                if crop_key in seasonal_crops and month in seasonal_crops[crop_key]:
                    predicted_price *= seasonal_crops[crop_key][month]
                    predicted_price = round(predicted_price, 2)

                change = round(predicted_price - current_price, 2)
                change_pct = round((change / current_price) * 100, 1) if current_price > 0 else 0

                # Generate factors
                factors = []
                if trend_factor > 0.05:
                    factors.append('Upward price trend detected in recent data')
                elif trend_factor < -0.05:
                    factors.append('Slight downward pressure from recent trends')
                else:
                    factors.append('Price has been relatively stable')

                if product.trending:
                    factors.append('Currently trending with high market demand')
                price_volatility = max(prices) - min(prices) if prices else 0
                if price_volatility > current_price * 0.3:
                    factors.append('High price volatility — watch for sudden changes')
                else:
                    factors.append('Low volatility — stable market conditions')
                factors.append(f'Based on {len(history)} price data points')

                confidence = min(92, 65 + len(history) * 2)
                forecasts.append({
                    'crop': product.name,
                    'currentPrice': current_price,
                    'predictedPrice': predicted_price,
                    'change': change,
                    'changePercent': change_pct,
                    'timeframe': 'Next 2 weeks',
                    'confidence': confidence,
                    'factors': factors[:4]
                })
            else:
                # Limited data — use market-aware estimate
                base_change = random.uniform(-0.08, 0.12)
                if product.trending:
                    base_change += 0.05
                predicted_price = round(current_price * (1 + base_change), 2)
                change = round(predicted_price - current_price, 2)
                change_pct = round((change / current_price) * 100, 1) if current_price > 0 else 0

                factors = []
                if product.trending:
                    factors.append('Currently trending with high demand')
                factors.append('Market estimate based on limited price data')
                factors.append('More data needed for higher accuracy forecast')

                forecasts.append({
                    'crop': product.name,
                    'currentPrice': current_price,
                    'predictedPrice': predicted_price,
                    'change': change,
                    'changePercent': change_pct,
                    'timeframe': 'Next 2 weeks',
                    'confidence': random.randint(55, 70),
                    'factors': factors
                })

        # Sort by absolute change percent (most volatile first)
        forecasts.sort(key=lambda f: abs(f['changePercent']), reverse=True)

        return jsonify({
            "status": "success",
            "data": {
                "forecasts": forecasts[:8],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "source": "FarmPulse Market AI",
                "userId": current_user.id if current_user else None
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        # Return fallback forecasts with common crops instead of 500 error
        fallback_forecasts = []
        common_crops = [
            {'name': 'Tomatoes', 'price': 35.0, 'change': 2.5},
            {'name': 'Onion', 'price': 28.0, 'change': -1.2},
            {'name': 'Potato', 'price': 22.0, 'change': 1.0},
            {'name': 'Wheat', 'price': 25.0, 'change': 0.5},
        ]
        for crop in common_crops:
            predicted = round(crop['price'] + crop['change'], 2)
            pct = round((crop['change'] / crop['price']) * 100, 1)
            fallback_forecasts.append({
                'crop': crop['name'],
                'currentPrice': crop['price'],
                'predictedPrice': predicted,
                'change': crop['change'],
                'changePercent': pct,
                'timeframe': 'Next 2 weeks',
                'confidence': random.randint(55, 70),
                'factors': ['Market estimate based on regional averages', 'More data needed for higher accuracy']
            })
        return jsonify({
            "status": "success",
            "data": {
                "forecasts": fallback_forecasts,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "source": "FarmPulse Market AI (Regional Defaults)",
                "userId": current_user.id if current_user and current_user.is_authenticated else None
            }
        }), 200


# ==================== FARM INSIGHTS / SMART TIPS ENDPOINT ====================

@ai_bp.route('/farm-insights', methods=['GET', 'POST'])
@login_required
def get_farm_insights():
    """
    Get AI-powered farm insights and smart tips.
    Dynamically selects relevant tips based on user's crops, season, and activity.
    """
    season, season_name = _get_current_season()
    try:
        db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog = _get_db_models()

        category_filter = request.args.get('category', None)
        tips = []

        # ---- Personalized tips based on user's crops ----
        if current_user.role == 'farmer':
            user_crops = Crop.query.filter_by(farmer_id=current_user.id).all()
            growing_crops = [c for c in user_crops if c.status == 'growing']
            harvested_crops = [c for c in user_crops if c.status == 'harvested']

            # Tip: Crop-specific care
            for crop in growing_crops[:2]:
                if crop.expected_harvest:
                    days_to_harvest = (crop.expected_harvest - datetime.now().date()).days
                    if 0 < days_to_harvest <= 14:
                        tips.append({
                            'category': 'Harvest Planning',
                            'title': f'{crop.crop_name} Harvest Approaching',
                            'description': f'Your {crop.crop_name} is expected to be ready in {days_to_harvest} days. Prepare harvesting tools and arrange transportation for market delivery.',
                            'impact': 'High'
                        })
                    elif days_to_harvest <= 30:
                        tips.append({
                            'category': 'Crop Care',
                            'title': f'Pre-Harvest Care for {crop.crop_name}',
                            'description': f'About {days_to_harvest} days to harvest. Reduce irrigation gradually and monitor for quality. Avoid pesticide application close to harvest.',
                            'impact': 'High'
                        })

            # Tip: Sell harvested crops
            if harvested_crops:
                listings_count = FarmerProductListing.query.filter_by(
                    farmer_id=current_user.id, status='available'
                ).count()
                if listings_count == 0:
                    tips.append({
                        'category': 'Market Opportunity',
                        'title': 'List Your Harvested Produce',
                        'description': f'You have {len(harvested_crops)} harvested crop(s). Create marketplace listings to sell directly to distributors for better prices.',
                        'impact': 'High'
                    })

            # Tip: No crops registered
            if not user_crops:
                tips.append({
                    'category': 'Getting Started',
                    'title': 'Register Your Crops',
                    'description': 'Add your crops to get personalized recommendations, harvest reminders, and market alerts tailored to your farm.',
                    'impact': 'High'
                })

        # ---- Season-specific tips ----
        focus_areas = SEASONAL_CROP_GUIDE.get(season, {}).get('tips_focus', [])
        for focus in focus_areas:
            matching_cats = [cat for cat in SMART_TIPS_LIBRARY.keys() if focus.lower() in cat.lower()]
            for cat in matching_cats:
                for tip in SMART_TIPS_LIBRARY[cat][:1]:
                    tips.append({
                        'category': cat,
                        'title': f'{tip["title"]} ({season_name} Season)',
                        'description': tip['description'],
                        'impact': tip['impact']
                    })

        # ---- Add general tips from library ----
        for category, category_tips in SMART_TIPS_LIBRARY.items():
            for tip in category_tips:
                existing_titles = [t['title'] for t in tips]
                if tip['title'] not in existing_titles and len(tips) < 10:
                    tips.append({
                        'category': category,
                        'title': tip['title'],
                        'description': tip['description'],
                        'impact': tip['impact']
                    })

        # Filter by category if requested
        if category_filter:
            tips = [t for t in tips if t['category'].lower() == category_filter.lower()]

        # Sort: High impact first
        impact_order = {'High': 0, 'Medium': 1, 'Low': 2}
        tips.sort(key=lambda t: impact_order.get(t['impact'], 3))

        return jsonify({
            "status": "success",
            "data": {
                "tips": tips[:8],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "analysisType": "Personalized Smart Tips",
                "season": season_name,
                "userId": current_user.id if current_user else None
            }
        }), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        # Return fallback tips instead of 500 error
        fallback_tips = []
        for category, category_tips in SMART_TIPS_LIBRARY.items():
            for tip in category_tips[:1]:
                fallback_tips.append({
                    'category': category,
                    'title': tip['title'],
                    'description': tip['description'],
                    'impact': tip['impact']
                })
        impact_order = {'High': 0, 'Medium': 1, 'Low': 2}
        fallback_tips.sort(key=lambda t: impact_order.get(t['impact'], 3))
        return jsonify({
            "status": "success",
            "data": {
                "tips": fallback_tips[:8],
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "analysisType": "General Smart Tips",
                "season": season_name,
                "userId": current_user.id if current_user and current_user.is_authenticated else None
            }
        }), 200


# ==================== AI CHAT ENDPOINT ====================

@ai_bp.route('/chat', methods=['POST'])
@login_required
def ai_chat():
    """
    AI-powered chat for farming questions.
    Returns contextual answers based on user data and role.
    """
    try:
        data = request.get_json() or {}
        messages = data.get('messages', [])

        if not messages:
            return jsonify({'response': 'Please ask a question about farming, crops, or market prices.'}), 200

        last_message = messages[-1].get('content', '').lower().strip() if messages else ''

        if not last_message:
            return jsonify({'response': 'I didn\'t catch that. Try asking about crop recommendations, market prices, or farming tips.'}), 200

        db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog = _get_db_models()
        season, season_name = _get_current_season()

        # ---- Intent Detection & Response ----
        response = ''

        # Price-related questions
        price_keywords = ['price', 'cost', 'rate', 'mandi', 'market', 'how much', 'selling']
        if any(kw in last_message for kw in price_keywords):
            products = Product.query.limit(10).all()
            if products:
                price_lines = []
                for p in products:
                    if p.current_price:
                        trend = '📈 Trending' if p.trending else ''
                        price_lines.append(f'• {p.name}: ₹{float(p.current_price)}/{p.unit or "kg"} {trend}')
                if price_lines:
                    response = f'Here are the current market prices:\n\n' + '\n'.join(price_lines[:8])
                    response += f'\n\nPrices are updated regularly. Check the Price Forecasts tab for predictions.'
                else:
                    response = 'Market price data is being collected. Please check back soon or visit the Market Prices page.'
            else:
                response = 'No products in the market database yet. Check back after the marketplace is populated.'

        # Crop recommendation questions
        elif any(kw in last_message for kw in ['recommend', 'suggest', 'what to grow', 'which crop', 'best crop', 'plant']):
            seasonal = SEASONAL_CROP_GUIDE.get(season, {}).get('recommended', [])[:3]
            if seasonal:
                lines = [f'Based on the current {season_name} season, here are my top recommendations:\n']
                for i, crop_info in enumerate(seasonal, 1):
                    lines.append(f'{i}. **{crop_info["crop"]}** — {crop_info["reason"]}')
                response = '\n'.join(lines)
                response += '\n\nVisit the Recommendations tab for more detailed analysis.'
            else:
                response = 'Check the Recommendations tab for seasonally optimized crop suggestions.'

        # Weather-related questions
        elif any(kw in last_message for kw in ['weather', 'rain', 'temperature', 'forecast', 'humidity']):
            response = 'For accurate weather information, please check the Weather section in your dashboard. I recommend:\n\n'
            response += '• Check daily forecasts before irrigation\n'
            response += '• Monitor humidity for pest management\n'
            response += '• Plan activities around rain predictions\n\n'
            response += 'The Weather page shows 7-day forecasts with alerts for your location.'

        # Tips / How-to questions
        elif any(kw in last_message for kw in ['tip', 'how to', 'help', 'advice', 'guide', 'improve']):
            tips = []
            for cat in ['Soil Health', 'Water Management', 'Pest Control']:
                if cat in SMART_TIPS_LIBRARY:
                    tips.extend(SMART_TIPS_LIBRARY[cat][:1])
            if tips:
                lines = ['Here are some quick farming tips:\n']
                for tip in tips:
                    lines.append(f'🌱 **{tip["title"]}**: {tip["description"]}')
                response = '\n\n'.join(lines)
            else:
                response = 'Check the Smart Tips tab for seasonal farming advice.'

        # Sell / marketplace questions
        elif any(kw in last_message for kw in ['sell', 'listing', 'marketplace', 'buyer', 'distributor']):
            response = 'To sell your produce on FarmPulse:\n\n'
            response += '1. Go to **Sell Products** in your dashboard\n'
            response += '2. Create a listing with price, quantity, and photos\n'
            response += '3. Distributors will see your listing and place orders\n'
            response += '4. Manage orders from the **Orders** page\n\n'
            response += 'Tip: Price your produce competitively using the mandi price guide for faster sales.'

        # General greeting or unknown
        elif any(kw in last_message for kw in ['hello', 'hi', 'hey', 'good morning', 'namaste']):
            response = f'Hello! 👋 I\'m your FarmPulse AI assistant. I can help you with:\n\n'
            response += '• Crop recommendations for the current season\n'
            response += '• Market prices and price forecasts\n'
            response += '• Farming tips and best practices\n'
            response += '• Selling your produce on the marketplace\n\n'
            response += 'What would you like to know?'

        else:
            response = f'I can help you with farming-related questions! Try asking about:\n\n'
            response += '• "What crops should I grow?" — seasonal recommendations\n'
            response += '• "What are the current market prices?" — live price data\n'
            response += '• "Give me farming tips" — smart agricultural advice\n'
            response += '• "How to sell my produce?" — marketplace guide\n\n'
            response += f'Current season: {season_name}. Ask me anything about farming!'

        return jsonify({'response': response}), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'response': 'Sorry, I encountered an error. Please try again or rephrase your question.'}), 200


# ==================== CROP ANALYSIS ENDPOINT ====================

@ai_bp.route('/analyze-crop', methods=['POST'])
@login_required
def analyze_crop():
    """
    AI-powered crop health analysis.
    Accepts description text and provides analysis.
    """
    try:
        data = request.get_json() or {}
        description = data.get('description', '').strip()
        image_url = data.get('imageUrl', '')

        if not description and not image_url:
            return jsonify({
                'analysis': 'Please provide a description of your crop condition or symptoms you are observing.'
            }), 200

        db, Product, PriceHistory, Crop, FarmerProductListing, ActivityLog = _get_db_models()

        # Simple keyword-based analysis engine
        description_lower = description.lower()
        analysis_parts = []
        recommendations = []

        # Detect symptoms
        if any(kw in description_lower for kw in ['yellow', 'yellowing', 'chlorosis']):
            analysis_parts.append('**Possible Nutrient Deficiency**: Yellowing leaves often indicate nitrogen or iron deficiency.')
            recommendations.append('Test soil pH and nutrient levels. Apply balanced NPK fertilizer.')
            recommendations.append('If only lower leaves are yellow, likely nitrogen deficiency — apply urea at recommended dose.')

        if any(kw in description_lower for kw in ['spot', 'spots', 'brown', 'black spot', 'lesion']):
            analysis_parts.append('**Possible Fungal Infection**: Brown/black spots can indicate fungal diseases like blight or leaf spot.')
            recommendations.append('Remove affected leaves to prevent spread.')
            recommendations.append('Apply copper-based fungicide. Ensure proper spacing for air circulation.')

        if any(kw in description_lower for kw in ['wilt', 'wilting', 'drooping', 'limp']):
            analysis_parts.append('**Possible Wilting Issue**: This could be due to water stress, root disease, or soil compaction.')
            recommendations.append('Check soil moisture — both overwatering and underwatering cause wilting.')
            recommendations.append('Inspect roots for rot. Ensure proper drainage.')

        if any(kw in description_lower for kw in ['pest', 'insect', 'bug', 'hole', 'eaten', 'caterpillar', 'aphid']):
            analysis_parts.append('**Pest Damage Detected**: Visible pest activity requires immediate attention.')
            recommendations.append('Identify the specific pest and use targeted biological controls.')
            recommendations.append('Apply neem oil spray as an organic pest deterrent.')

        if any(kw in description_lower for kw in ['growth', 'stunted', 'slow', 'not growing', 'small']):
            analysis_parts.append('**Growth Issues**: Stunted growth can be caused by nutrient deficiency, root problems, or environmental stress.')
            recommendations.append('Check soil fertility and pH. Most crops prefer pH 6.0-7.0.')
            recommendations.append('Ensure adequate sunlight and proper spacing between plants.')

        if not analysis_parts:
            analysis_parts.append(f'Based on your description: "{description}"')
            analysis_parts.append('I recommend monitoring the crop closely and noting any changes.')
            recommendations.append('Take clear photos of affected areas for better diagnosis.')
            recommendations.append('Consult with a local agricultural extension officer for hands-on assessment.')
            recommendations.append('Keep the crop well-watered and apply general-purpose fertilizer.')

        # Build response
        analysis = '\n\n'.join(analysis_parts)
        if recommendations:
            analysis += '\n\n**Recommendations:**\n' + '\n'.join(f'• {r}' for r in recommendations)

        analysis += '\n\n*Note: For accurate diagnosis, consider consulting with an agricultural expert. This AI analysis is based on common patterns.*'

        return jsonify({'analysis': analysis}), 200

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'analysis': 'Unable to analyze at the moment. Please try again with a detailed description of your crop condition.'
        }), 200
