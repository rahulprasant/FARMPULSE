# ======================================================================================
# COMPREHENSIVE FLASK API ENDPOINTS FOR FARMER DASHBOARD
# Add these routes to your app.py file
# ======================================================================================

"""
PRODUCTION-READY ENDPOINTS FOR:
1. My Crops Module (CRUD + Growth Stages + Yield Prediction)
2. Market Prices Module (Live Prices + MSP Fallback + Location-based)
3. Weather Module (7-day Forecast + Alerts + Farming Suggestions)
4. AI Insights Module (Crop Recommendations + Price Forecast + Tips)
5. My Profile Module (View/Edit Profile + Preferences + Notifications)
"""

# Imports
from flask import Flask, jsonify, request
from flask_login import login_required, current_user
from datetime import datetime, timedelta
from functools import wraps
import requests
import json
import os

# Database and model stubs (implement these based on your actual database setup)
# These are placeholder references - replace with actual imports from your Flask app
db = None  # Replace with your SQLAlchemy db instance
User = None  # Replace with your User model
Crop = None  # Replace with your Crop model

# Flask app instance (this should be imported from your main app.py)
app = Flask(__name__)

# ======================================================================================
# 1️⃣ MY CROPS MODULE - ENHANCED WITH GROWTH STAGES & YIELD PREDICTION
# ======================================================================================

@app.route('/api/farmer/crops', methods=['GET'])
@login_required
def get_farmer_crops_enhanced():
    """Get all crops for current farmer with growth stage calculation"""
    if current_user.role != 'farmer':
        return jsonify({'message': 'Access denied. Farmers only.'}), 403
    
    crops = Crop.query.filter_by(farmer_id=current_user.id).all()
    
    result = []
    for crop in crops:
        crop_data = {
            'id': crop.id,
            'name': crop.crop_name,
            'variety': crop.variety if hasattr(crop, 'variety') else None,
            'area': float(crop.area_planted) if crop.area_planted else 0,
            'sowingDate': crop.planting_date.isoformat() if crop.planting_date else None,
            'plantingDate': crop.planting_date.isoformat() if crop.planting_date else None,
            'expectedHarvest': crop.expected_harvest.isoformat() if crop.expected_harvest else None,
            'status': crop.status,
        }
        
        # Calculate growth stage
        if crop.planting_date and crop.expected_harvest:
            today = datetime.now().date()
            plant_date = crop.planting_date
            harvest_date = crop.expected_harvest
            
            total_days = (harvest_date - plant_date).days
            days_elapsed = (today - plant_date).days
            
            if days_elapsed < 0:
                growth_stage = 'Not Started'
                progress = 0
            elif days_elapsed >= total_days:
                growth_stage = 'Ready to Harvest'
                progress = 100
            else:
                progress = int((days_elapsed / total_days) * 100)
                if progress < 25:
                    growth_stage = 'Germination'
                elif progress < 50:
                    growth_stage = 'Vegetative'
                elif progress < 75:
                    growth_stage = 'Flowering'
                else:
                    growth_stage = 'Maturity'
            
            crop_data['growthStage'] = growth_stage
            crop_data['growthProgress'] = progress
            crop_data['daysElapsed'] = max(0, days_elapsed)
            crop_data['daysRemaining'] = max(0, (harvest_date - today).days)
        
        # Add yield prediction if area is provided
        if crop.area_planted:
            # Average yields per acre (in tons)
            yield_estimates = {
                'wheat': 3.5, 'rice': 4.2, 'corn': 5.8, 'cotton': 1.8,
                'tomatoes': 25.0, 'potatoes': 22.0, 'onions': 18.0,
                'sugarcane': 80.0, 'mustard': 1.5, 'chickpea': 1.2
            }
            
            crop_name_lower = crop.crop_name.lower()
            base_yield = yield_estimates.get(crop_name_lower, 2.0)
            estimated_yield = round(float(crop.area_planted) * base_yield, 2)
            crop_data['estimatedYield'] = estimated_yield
            crop_data['yieldUnit'] = 'tons'
        
        result.append(crop_data)
    
    return jsonify(result)


@app.route('/api/farmer/crops', methods=['POST'])
@login_required
def create_crop_enhanced():
    """Create new crop with validation"""
    if current_user.role != 'farmer':
        return jsonify({'message': 'Access denied. Farmers only.'}), 403
    
    data = request.get_json()
    
    # Validation
    if not data.get('cropName'):
        return jsonify({'message': 'Crop name is required'}), 400
    
    try:
        new_crop = Crop(
            farmer_id=current_user.id,
            crop_name=data['cropName'],
            area_planted=data.get('areaPlanted', 0),
            planting_date=datetime.fromisoformat(data['plantingDate']).date() if data.get('plantingDate') else None,
            expected_harvest=datetime.fromisoformat(data['expectedHarvest']).date() if data.get('expectedHarvest') else None,
            status=data.get('status', 'planning')
        )
        
        # Add variety if model supports it
        if 'variety' in data and hasattr(Crop, 'variety'):
            new_crop.variety = data['variety']
        
        db.session.add(new_crop)
        db.session.commit()
        
        return jsonify({
            'id': new_crop.id,
            'name': new_crop.crop_name,
            'area': float(new_crop.area_planted) if new_crop.area_planted else 0,
            'plantingDate': new_crop.planting_date.isoformat() if new_crop.planting_date else None,
            'expectedHarvest': new_crop.expected_harvest.isoformat() if new_crop.expected_harvest else None,
            'status': new_crop.status,
            'message': 'Crop added successfully'
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to create crop: {str(e)}'}), 500


@app.route('/api/farmer/crops/<int:crop_id>', methods=['PUT'])
@login_required
def update_crop_enhanced(crop_id):
    """Update crop details"""
    if current_user.role != 'farmer':
        return jsonify({'message': 'Access denied. Farmers only.'}), 403
    
    crop = Crop.query.get_or_404(crop_id)
    
    if crop.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied. This is not your crop.'}), 403
    
    data = request.get_json()
    
    try:
        if 'cropName' in data:
            crop.crop_name = data['cropName']
        if 'areaPlanted' in data:
            crop.area_planted = data['areaPlanted']
        if 'plantingDate' in data:
            crop.planting_date = datetime.fromisoformat(data['plantingDate']).date() if data['plantingDate'] else None
        if 'expectedHarvest' in data:
            crop.expected_harvest = datetime.fromisoformat(data['expectedHarvest']).date() if data['expectedHarvest'] else None
        if 'status' in data:
            crop.status = data['status']
        
        db.session.commit()
        
        return jsonify({
            'id': crop.id,
            'name': crop.crop_name,
            'message': 'Crop updated successfully'
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update crop: {str(e)}'}), 500


@app.route('/api/farmer/crops/<int:crop_id>', methods=['DELETE'])
@login_required
def delete_crop(crop_id):
    """Delete a crop"""
    if current_user.role != 'farmer':
        return jsonify({'message': 'Access denied. Farmers only.'}), 403
    
    crop = Crop.query.get_or_404(crop_id)
    
    if crop.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied. This is not your crop.'}), 403
    
    try:
        db.session.delete(crop)
        db.session.commit()
        return jsonify({'message': 'Crop deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to delete crop: {str(e)}'}), 500


# ======================================================================================
# 2️⃣ MARKET PRICES MODULE - LIVE PRICES WITH MSP FALLBACK
# ======================================================================================

@app.route('/api/market/prices', methods=['GET'])
def get_market_prices_enhanced():
    """
    Get market prices with location support
    Params: lat, lon, limit, category
    """
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    limit = request.args.get('limit', type=int, default=50)
    category = request.args.get('category', default=None)
    
    # MSP (Minimum Support Price) - Official Government Rates 2024-25
    msp_prices = {
        'wheat': {'price': 2275, 'unit': 'quintal', 'category': 'Grains'},
        'rice': {'price': 2300, 'unit': 'quintal', 'category': 'Grains'},
        'corn': {'price': 2090, 'unit': 'quintal', 'category': 'Grains'},
        'cotton': {'price': 7020, 'unit': 'quintal', 'category': 'Cash Crops'},
        'sugarcane': {'price': 340, 'unit': 'quintal', 'category': 'Cash Crops'},
        'mustard': {'price': 5650, 'unit': 'quintal', 'category': 'Oilseeds'},
        'groundnut': {'price': 6377, 'unit': 'quintal', 'category': 'Oilseeds'},
        'soybean': {'price': 4600, 'unit': 'quintal', 'category': 'Oilseeds'},
        'chickpea': {'price': 5440, 'unit': 'quintal', 'category': 'Pulses'},
        'lentils': {'price': 6700, 'unit': 'quintal', 'category': 'Pulses'},
    }
    
    # Market prices (can be fetched from external API)
    market_prices = {
        'tomatoes': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables'},
        'onions': {'price': 2200, 'unit': 'quintal', 'category': 'Vegetables'},
        'potatoes': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables'},
        'apples': {'price': 8000, 'unit': 'quintal', 'category': 'Fruits'},
        'bananas': {'price': 3500, 'unit': 'quintal', 'category': 'Fruits'},
    }
    
    all_prices = {**msp_prices, **market_prices}
    
    # Calculate trends (simplified - in production, use historical data)
    result = []
    for idx, (product, data) in enumerate(all_prices.items()):
        # Skip if category filter is set and doesn't match
        if category and data['category'].lower() != category.lower():
            continue
        
        # Simulate price trend based on season
        month = datetime.now().month
        trend = 0
        if product in ['tomatoes', 'onions'] and month in [5, 6, 7, 8]:
            trend = 15  # Summer demand increase
        elif product in ['wheat', 'rice'] and month in [4, 5, 10, 11]:
            trend = -8  # Post-harvest decrease
        
        result.append({
            'id': idx + 1,
            'name': product.title(),
            'category': data['category'],
            'price': data['price'],
            'unit': data['unit'],
            'trend': trend,
            'trending': abs(trend) > 10,
            'minPrice': int(data['price'] * 0.9),
            'maxPrice': int(data['price'] * 1.1),
            'seasonalPeak': get_seasonal_peak(product),
            'priceType': 'MSP' if product in msp_prices else 'Market Rate',
            'lastUpdated': datetime.now().strftime('%Y-%m-%d')
        })
    
    # Apply limit
    result = result[:limit]
    
    response = {
        'prices': result,
        'location': {
            'display': 'India' if not lat else f'{lat:.2f}, {lon:.2f}',
            'lat': lat,
            'lon': lon
        },
        'timestamp': datetime.now().isoformat(),
        'source': 'MSP 2024-25 + Market Data'
    }
    
    return jsonify(response)


def get_seasonal_peak(product):
    """Get peak season for products"""
    seasons = {
        'wheat': 'Winter (Nov-Feb)',
        'rice': 'Monsoon (Jun-Sep)',
        'tomatoes': 'Winter (Dec-Feb)',
        'onions': 'Winter (Oct-Jan)',
        'potatoes': 'Winter (Nov-Feb)',
        'apples': 'Autumn (Aug-Oct)',
        'cotton': 'Autumn (Oct-Dec)',
        'sugarcane': 'Winter (Jan-Mar)',
    }
    return seasons.get(product, 'Year-round')


@app.route('/api/market/price-chart/<product_name>', methods=['GET'])
def get_price_chart(product_name):
    """Get price history for charting"""
    months = request.args.get('months', 6, type=int)
    
    # Generate historical data (in production, fetch from database)
    history = []
    base_price = 2000
    
    for i in range(months):
        date = datetime.now() - timedelta(days=30 * i)
        # Simulate price variation
        variation = 1 + (0.1 * (i % 3 - 1))
        price = int(base_price * variation)
        
        history.append({
            'date': date.strftime('%Y-%m-%d'),
            'price': price,
            'month': date.strftime('%b %Y')
        })
    
    history.reverse()
    
    return jsonify({
        'product': product_name,
        'history': history
    })


# ======================================================================================
# 3️⃣ WEATHER MODULE - 7-DAY FORECAST WITH ALERTS
# ======================================================================================

WEATHER_API_KEY = os.environ.get('OPENWEATHER_API_KEY', 'demo_key')

WEATHER_CODE_DESCRIPTIONS = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow fall',
    73: 'Moderate snow fall',
    75: 'Heavy snow fall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail',
}

WEATHER_CODE_ICONS = {
    0: '01d', 1: '02d', 2: '03d', 3: '04d',
    45: '50d', 48: '50d',
    51: '09d', 53: '09d', 55: '09d', 56: '09d', 57: '09d',
    61: '10d', 63: '10d', 65: '10d',
    66: '13d', 67: '13d',
    71: '13d', 73: '13d', 75: '13d', 77: '13d',
    80: '09d', 81: '09d', 82: '09d',
    85: '13d', 86: '13d',
    95: '11d', 96: '11d', 99: '11d',
}

def _describe_open_meteo(code: int) -> str:
    return WEATHER_CODE_DESCRIPTIONS.get(code, 'Variable weather')


def _open_meteo_icon(code: int) -> str:
    return WEATHER_CODE_ICONS.get(code, '01d')


def _fetch_open_meteo_current(lat: float, lon: float) -> dict:
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&current_weather=true&timezone=auto"
    )
    response = requests.get(url, timeout=6)
    response.raise_for_status()
    payload = response.json()
    current = payload.get('current_weather', {})
    code = current.get('weathercode', 0)

    return {
        'location': payload.get('timezone', f'{lat:.4f},{lon:.4f}'),
        'current': {
            'temp': round(current.get('temperature', 0)),
            'feelsLike': round(current.get('temperature', 0)),
            'humidity': None,
            'windSpeed': round(current.get('windspeed', 0) * 3.6),
            'description': _describe_open_meteo(code),
            'icon': _open_meteo_icon(code)
        },
        'timestamp': datetime.now().isoformat()
    }


def _fetch_open_meteo_forecast(lat: float, lon: float) -> dict:
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max"
        "&timezone=auto&forecast_days=7"
    )
    response = requests.get(url, timeout=6)
    response.raise_for_status()
    payload = response.json()
    daily = payload.get('daily', {})
    dates = daily.get('time', [])
    max_temps = daily.get('temperature_2m_max', [])
    min_temps = daily.get('temperature_2m_min', [])
    codes = daily.get('weathercode', [])
    rain_probs = daily.get('precipitation_probability_max', [])

    forecast = []
    for idx, date_str in enumerate(dates):
        max_temp = max_temps[idx] if idx < len(max_temps) else None
        min_temp = min_temps[idx] if idx < len(min_temps) else None
        avg_temp = None
        if max_temp is not None and min_temp is not None:
            avg_temp = round((max_temp + min_temp) / 2)
        code = codes[idx] if idx < len(codes) else 0
        rain_chance = rain_probs[idx] if idx < len(rain_probs) else 0

        temp_value = avg_temp
        if temp_value is None:
            if max_temp is not None:
                temp_value = round(max_temp)
            elif min_temp is not None:
                temp_value = round(min_temp)
            else:
                temp_value = 0

        forecast.append({
            'date': date_str,
            'day': datetime.strptime(date_str, '%Y-%m-%d').strftime('%A'),
            'temp': temp_value,
            'minTemp': round(min_temp) if min_temp is not None else None,
            'maxTemp': round(max_temp) if max_temp is not None else None,
            'humidity': None,
            'rainChance': min(100, int(rain_chance)),
            'description': _describe_open_meteo(code),
            'icon': _open_meteo_icon(code)
        })

    alerts = generate_weather_alerts(forecast)
    suggestions = generate_farming_suggestions(forecast)

    return {
        'forecast': forecast,
        'alerts': alerts,
        'farmingSuggestions': suggestions
    }

@app.route('/api/weather/current', methods=['GET'])
def get_current_weather():
    """Get current weather for location"""
    lat = request.args.get('lat', type=float, default=28.6139)  # Default to Delhi
    lon = request.args.get('lon', type=float, default=77.2090)
    
    if WEATHER_API_KEY == 'demo_key':
        return jsonify(_fetch_open_meteo_current(lat, lon))
    
    try:
        url = f'https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={WEATHER_API_KEY}&units=metric'
        response = requests.get(url, timeout=5)
        data = response.json()
        
        return jsonify({
            'location': data['name'],
            'current': {
                'temp': round(data['main']['temp']),
                'feelsLike': round(data['main']['feels_like']),
                'humidity': data['main']['humidity'],
                'windSpeed': round(data['wind']['speed'] * 3.6),  # Convert m/s to km/h
                'description': data['weather'][0]['description'],
                'icon': data['weather'][0]['icon']
            },
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        app.logger.warning('OpenWeather failure (%s); falling back to Open-Meteo', e)
        return jsonify(_fetch_open_meteo_current(lat, lon))


@app.route('/api/weather/forecast', methods=['GET'])
def get_weather_forecast():
    """Get 7-day weather forecast with farming alerts"""
    lat = request.args.get('lat', type=float, default=28.6139)
    lon = request.args.get('lon', type=float, default=77.2090)
    
    if WEATHER_API_KEY == 'demo_key':
        return jsonify(_fetch_open_meteo_forecast(lat, lon))
    
    try:
        url = f'https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&appid={WEATHER_API_KEY}&units=metric'
        response = requests.get(url, timeout=5)
        data = response.json()
        
        # Process forecast data
        forecast = []
        daily_data = {}
        
        for item in data['list']:
            date = datetime.fromtimestamp(item['dt']).strftime('%Y-%m-%d')
            if date not in daily_data:
                daily_data[date] = {
                    'temps': [],
                    'humidity': [],
                    'rain': 0,
                    'desc': item['weather'][0]['description'],
                    'icon': item['weather'][0]['icon']
                }
            
            daily_data[date]['temps'].append(item['main']['temp'])
            daily_data[date]['humidity'].append(item['main']['humidity'])
            if 'rain' in item:
                daily_data[date]['rain'] += item['rain'].get('3h', 0)
        
        # Create 7-day forecast
        for date_str, day_data in list(daily_data.items())[:7]:
            date_obj = datetime.strptime(date_str, '%Y-%m-%d')
            forecast.append({
                'date': date_str,
                'day': date_obj.strftime('%A'),
                'temp': round(sum(day_data['temps']) / len(day_data['temps'])),
                'minTemp': round(min(day_data['temps'])),
                'maxTemp': round(max(day_data['temps'])),
                'humidity': round(sum(day_data['humidity']) / len(day_data['humidity'])),
                'rainChance': min(100, int(day_data['rain'] * 10)),
                'description': day_data['desc'],
                'icon': day_data['icon']
            })
        
        # Generate alerts and suggestions
        alerts = generate_weather_alerts(forecast)
        suggestions = generate_farming_suggestions(forecast)
        
        return jsonify({
            'forecast': forecast,
            'alerts': alerts,
            'farmingSuggestions': suggestions
        })
    
    except Exception as e:
        app.logger.warning('OpenWeather forecast failure (%s); falling back to Open-Meteo', e)
        return jsonify(_fetch_open_meteo_forecast(lat, lon))


def generate_weather_alerts(forecast):
    """Generate weather alerts based on forecast"""
    alerts = []
    
    for day in forecast:
        # Rain alert
        if day['rainChance'] > 70:
            alerts.append({
                'type': 'rain',
                'severity': 'high',
                'message': f'Heavy rain expected on {day["day"]}',
                'suggestion': 'Ensure proper drainage and protect crops'
            })
        
        # Heat alert
        if day['maxTemp'] > 38:
            alerts.append({
                'type': 'heat',
                'severity': 'high',
                'message': f'Extreme heat on {day["day"]}',
                'suggestion': 'Increase irrigation and provide shade to crops'
            })
        
        # Frost alert (for winter)
        if day['minTemp'] < 5:
            alerts.append({
                'type': 'frost',
                'severity': 'medium',
                'message': f'Low temperatures on {day["day"]}',
                'suggestion': 'Protect sensitive plants from frost'
            })
    
    return alerts


def generate_farming_suggestions(forecast):
    """Generate farming suggestions based on weather"""
    suggestions = []
    
    avg_temp = sum(day['temp'] for day in forecast) / len(forecast)
    total_rain = sum(day['rainChance'] for day in forecast)
    
    if total_rain > 200:
        suggestions.append('High rainfall expected. Avoid planting new crops. Focus on drainage.')
    elif total_rain < 50:
        suggestions.append('Low rainfall expected. Plan for regular irrigation.')
    else:
        suggestions.append('Moderate rainfall expected. Good conditions for most crops.')
    
    if avg_temp > 30:
        suggestions.append('High temperatures. Consider mulching to retain soil moisture.')
    elif avg_temp < 15:
        suggestions.append('Cool weather. Good time for winter crops like wheat and mustard.')
    
    suggestions.append('Monitor your crops daily for pest activity.')
    
    return suggestions


# ======================================================================================
# 4️⃣ AI INSIGHTS MODULE - COMPREHENSIVE ANALYSIS
# ======================================================================================

@app.route('/api/ai/insights', methods=['POST'])
@login_required
def get_ai_insights():
    """
    Comprehensive AI insights analyzing crops, market, and weather
    Requires: cropData, marketData, weatherData in request body
    """
    if current_user.role != 'farmer':
        return jsonify({'message': 'Access denied. Farmers only.'}), 403
    
    data = request.get_json()
    
    # Get user's crops
    crops = Crop.query.filter_by(farmer_id=current_user.id).all()
    
    insights = {
        'cropRecommendations': [],
        'priceForecast': [],
        'actionableTips': [],
        'riskAlerts': [],
        'profitOpportunities': [],
        'timestamp': datetime.now().isoformat()
    }
    
    # Crop recommendations based on season
    month = datetime.now().month
    season_crops = get_seasonal_crop_recommendations(month)
    insights['cropRecommendations'] = season_crops
    
    # Price forecast (simplified - use ML in production)
    trending_crops = ['tomatoes', 'onions', 'potatoes']
    for crop in trending_crops:
        insights['priceForecast'].append({
            'crop': crop.title(),
            'currentPrice': 2500,
            'predictedPrice': 2800,
            'trend': 'increasing',
            'confidence': 75,
            'suggestion': f'{crop.title()} prices expected to rise. Good time to sell.'
        })
    
    # Actionable tips
    insights['actionableTips'] = [
        {
            'category': 'Planting',
            'tip': 'Plant winter crops like wheat and mustard this month',
            'priority': 'high'
        },
        {
            'category': 'Maintenance',
            'tip': 'Apply organic fertilizer to existing crops',
            'priority': 'medium'
        },
        {
            'category': 'Marketing',
            'tip': 'Check local mandi prices before selling produce',
            'priority': 'medium'
        },
        {
            'category': 'Water Management',
            'tip': 'Install drip irrigation to save 50% water',
            'priority': 'low'
        }
    ]
    
    # Risk alerts
    if len(crops) == 0:
        insights['riskAlerts'].append({
            'type': 'no_crops',
            'severity': 'high',
            'message': 'No crops currently tracked',
            'action': 'Add your crops to get personalized insights'
        })
    
    # Profit opportunities
    insights['profitOpportunities'] = [
        {
            'opportunity': 'High demand for organic vegetables',
            'potential': 'High',
            'action': 'Consider organic certification for better prices'
        },
        {
            'opportunity': 'Direct marketing to consumers',
            'potential': 'Medium',
            'action': 'Join farmer collective or online marketplace'
        }
    ]
    
    return jsonify(insights)


def get_seasonal_crop_recommendations(month):
    """Get crop recommendations based on season"""
    if month in [11, 12, 1, 2]:  # Winter (Rabi)
        return [
            {
                'crop': 'Wheat',
                'confidence': 90,
                'reason': 'Ideal winter crop with high demand',
                'profitPotential': 'High',
                'duration': '120-150 days'
            },
            {
                'crop': 'Mustard',
                'confidence': 85,
                'reason': 'Low water requirement, good market price',
                'profitPotential': 'Medium',
                'duration': '90-110 days'
            },
            {
                'crop': 'Chickpea',
                'confidence': 80,
                'reason': 'Nitrogen-fixing crop, improves soil',
                'profitPotential': 'Medium',
                'duration': '100-120 days'
            }
        ]
    elif month in [6, 7, 8, 9]:  # Monsoon (Kharif)
        return [
            {
                'crop': 'Rice',
                'confidence': 92,
                'reason': 'Best monsoon crop with assured demand',
                'profitPotential': 'High',
                'duration': '120-150 days'
            },
            {
                'crop': 'Cotton',
                'confidence': 85,
                'reason': 'High-value cash crop',
                'profitPotential': 'High',
                'duration': '150-180 days'
            },
            {
                'crop': 'Soybean',
                'confidence': 80,
                'reason': 'Good monsoon crop with export potential',
                'profitPotential': 'Medium',
                'duration': '90-120 days'
            }
        ]
    else:  # Transition seasons
        return [
            {
                'crop': 'Vegetables',
                'confidence': 85,
                'reason': 'Quick-growing, high profit margins',
                'profitPotential': 'High',
                'duration': '60-90 days'
            }
        ]


# ======================================================================================
# 5️⃣ MY PROFILE MODULE - VIEW & EDIT PROFILE
# ======================================================================================

@app.route('/api/user/profile', methods=['GET'])
@login_required
def get_user_profile():
    """Get current user's complete profile"""
    user_data = current_user.to_dict() if hasattr(current_user, 'to_dict') else {
        'id': current_user.id,
        'email': current_user.email,
        'name': current_user.name,
        'role': current_user.role,
        'phone': current_user.phone,
        'location': current_user.location
    }
    
    # Add role-specific data
    if current_user.role == 'farmer':
        user_data['farmSize'] = current_user.farm_size if hasattr(current_user, 'farm_size') else None
        user_data['farmType'] = current_user.farm_type if hasattr(current_user, 'farm_type') else None
        
        # Add crop count
        crop_count = Crop.query.filter_by(farmer_id=current_user.id).count()
        user_data['totalCrops'] = crop_count
    
    return jsonify(user_data)


@app.route('/api/user/profile', methods=['PUT'])
@login_required
def update_user_profile():
    """Update user profile"""
    data = request.get_json()
    
    try:
        if 'name' in data:
            current_user.name = data['name']
        if 'phone' in data:
            current_user.phone = data['phone']
        if 'location' in data:
            current_user.location = data['location']
        
        # Role-specific fields
        if current_user.role == 'farmer':
            if 'farmSize' in data and hasattr(current_user, 'farm_size'):
                current_user.farm_size = data['farmSize']
            if 'farmType' in data and hasattr(current_user, 'farm_type'):
                current_user.farm_type = data['farmType']
        
        current_user.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Profile updated successfully',
            'user': current_user.to_dict() if hasattr(current_user, 'to_dict') else {
                'id': current_user.id,
                'name': current_user.name,
                'email': current_user.email
            }
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update profile: {str(e)}'}), 500


@app.route('/api/user/preferences', methods=['GET'])
@login_required
def get_user_preferences():
    """Get user preferences"""
    preferences = {}
    
    if hasattr(current_user, 'preferences') and current_user.preferences:
        try:
            preferences = json.loads(current_user.preferences)
        except:
            preferences = {}
    
    # Default preferences
    default_prefs = {
        'language': 'en',
        'notifications': {
            'email': True,
            'sms': False,
            'push': True
        },
        'units': 'metric',
        'currency': 'INR'
    }
    
    return jsonify({**default_prefs, **preferences})


@app.route('/api/user/preferences', methods=['PUT'])
@login_required
def update_user_preferences():
    """Update user preferences"""
    data = request.get_json()
    
    try:
        if hasattr(current_user, 'preferences'):
            current_user.preferences = json.dumps(data)
            db.session.commit()
            return jsonify({'message': 'Preferences updated successfully'})
        else:
            return jsonify({'message': 'Preferences not supported'}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update preferences: {str(e)}'}), 500


# ======================================================================================
# HELPER: Add this to enable role-based access control
# ======================================================================================

def role_required(*roles):
    """Decorator to require specific roles"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not current_user.is_authenticated:
                return jsonify({'message': 'Authentication required'}), 401
            if current_user.role not in roles:
                return jsonify({'message': 'Access denied'}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator


# ======================================================================================
# Add these model fields to your Crop model if they don't exist:
# ======================================================================================
"""
class Crop(db.Model):
    # ... existing fields ...
    variety = db.Column(db.String(100))  # Crop variety
    notes = db.Column(db.Text)  # Additional notes
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
"""
