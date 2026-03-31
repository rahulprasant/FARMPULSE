"""
Price Trend Analysis Service
Analyzes historical price data and predicts trends for crops
"""

from datetime import datetime, timedelta
from typing import Dict, List, Tuple
from collections import defaultdict
import statistics

from app import db, Product, PriceHistory


class PriceTrendAnalyzer:
    """Analyzes price trends and makes forecasts"""
    
    # Season demand patterns (1.0 = neutral, >1.0 = high demand, <1.0 = low demand)
    SEASONAL_DEMAND = {
        "tomato": {1: 1.2, 2: 1.1, 3: 0.9, 4: 0.8, 5: 0.9, 6: 1.1, 7: 1.3, 8: 1.2, 9: 1.0, 10: 0.9, 11: 1.0, 12: 1.1},
        "onion": {1: 1.3, 2: 1.2, 3: 1.0, 4: 0.9, 5: 0.8, 6: 0.9, 7: 1.0, 8: 1.1, 9: 1.2, 10: 1.3, 11: 1.2, 12: 1.1},
        "potato": {1: 1.1, 2: 1.0, 3: 0.9, 4: 0.9, 5: 1.0, 6: 1.1, 7: 1.2, 8: 1.2, 9: 1.1, 10: 1.0, 11: 1.0, 12: 1.1},
        "rice": {1: 1.0, 2: 1.0, 3: 1.0, 4: 1.1, 5: 1.1, 6: 1.0, 7: 0.9, 8: 0.9, 9: 0.9, 10: 1.0, 11: 1.1, 12: 1.1},
        "wheat": {1: 1.1, 2: 1.2, 3: 1.2, 4: 1.1, 5: 1.0, 6: 0.9, 7: 0.9, 8: 0.9, 9: 0.9, 10: 1.0, 11: 1.0, 12: 1.1},
    }
    
    def __init__(self):
        self.trend_window_days = 14  # Last 2 weeks for trend analysis
        self.history_window_days = 30  # Last 30 days for comprehensive analysis
    
    def get_price_data(self, days: int = 30) -> Dict[str, List[Tuple[datetime, float]]]:
        """
        Fetch price history from database
        Returns: {crop_name: [(date, price), ...]}
        """
        cutoff_date = datetime.now() - timedelta(days=days)
        
        # Query price history with product info
        price_records = db.session.query(
            PriceHistory, Product
        ).join(
            Product, PriceHistory.product_id == Product.id
        ).filter(
            PriceHistory.recorded_at >= cutoff_date
        ).order_by(
            PriceHistory.recorded_at.asc()
        ).all()
        
        # Group by product name
        price_data = defaultdict(list)
        for price_record, product in price_records:
            crop_name = product.name.lower()
            price_data[crop_name].append((
                price_record.recorded_at,
                float(price_record.price)
            ))
        
        return dict(price_data)
    
    def calculate_trend(self, prices: List[Tuple[datetime, float]]) -> Dict:
        """
        Calculate price trend from historical data
        Returns: {
            'direction': 'up' | 'down' | 'stable',
            'change_percent': float,
            'avg_recent': float,
            'avg_previous': float
        }
        """
        if len(prices) < 2:
            return {
                'direction': 'stable',
                'change_percent': 0.0,
                'avg_recent': prices[0][1] if prices else 0,
                'avg_previous': prices[0][1] if prices else 0,
                'confidence': 'low'
            }
        
        # Sort by date
        sorted_prices = sorted(prices, key=lambda x: x[0])
        
        # Split into recent and previous periods
        split_point = len(sorted_prices) // 2
        previous_prices = [p[1] for p in sorted_prices[:split_point]]
        recent_prices = [p[1] for p in sorted_prices[split_point:]]
        
        avg_previous = statistics.mean(previous_prices) if previous_prices else 0
        avg_recent = statistics.mean(recent_prices) if recent_prices else 0
        
        # Calculate percentage change
        if avg_previous > 0:
            change_percent = ((avg_recent - avg_previous) / avg_previous) * 100
        else:
            change_percent = 0
        
        # Determine direction
        if change_percent > 5:
            direction = 'up'
        elif change_percent < -5:
            direction = 'down'
        else:
            direction = 'stable'
        
        # Confidence based on data points
        confidence = 'high' if len(prices) >= 10 else 'medium' if len(prices) >= 5 else 'low'
        
        return {
            'direction': direction,
            'change_percent': round(change_percent, 2),
            'avg_recent': round(avg_recent, 2),
            'avg_previous': round(avg_previous, 2),
            'confidence': confidence,
            'data_points': len(prices)
        }
    
    def get_seasonal_factor(self, crop_name: str, target_month: int = None) -> float:
        """Get seasonal demand factor for next month"""
        if target_month is None:
            target_month = (datetime.now().month % 12) + 1  # Next month
        
        # Normalize crop name
        crop_key = crop_name.lower()
        for known_crop in self.SEASONAL_DEMAND.keys():
            if known_crop in crop_key or crop_key in known_crop:
                return self.SEASONAL_DEMAND[known_crop].get(target_month, 1.0)
        
        return 1.0  # Default neutral factor
    
    def predict_next_week_trend(self, crop_name: str, trend_data: Dict) -> Dict:
        """
        Predict next week's price trend
        Returns: {
            'expected_direction': 'up' | 'down' | 'stable',
            'expected_change': str (description),
            'confidence': str,
            'reason': str
        }
        """
        current_direction = trend_data['direction']
        change_percent = trend_data['change_percent']
        
        # Get seasonal factor for next week
        next_month = (datetime.now().month % 12) + 1
        current_month = datetime.now().month
        seasonal_factor = self.get_seasonal_factor(crop_name, next_month)
        current_seasonal = self.get_seasonal_factor(crop_name, current_month)
        seasonal_change = seasonal_factor - current_seasonal
        
        # Combine historical trend with seasonal factor
        reasons = []
        expected_direction = current_direction
        
        # Recent trend influence (70% weight)
        if current_direction == 'up':
            trend_score = 0.7
            reasons.append("recent price increase")
        elif current_direction == 'down':
            trend_score = -0.7
            reasons.append("recent price decrease")
        else:
            trend_score = 0
            reasons.append("stable recent prices")
        
        # Seasonal influence (30% weight)
        if seasonal_change > 0.1:
            trend_score += 0.3
            reasons.append("seasonal demand increasing")
        elif seasonal_change < -0.1:
            trend_score -= 0.3
            reasons.append("seasonal demand decreasing")
        
        # Determine expected direction
        if trend_score > 0.3:
            expected_direction = 'up'
            expected_change = "likely to increase"
        elif trend_score < -0.3:
            expected_direction = 'down'
            expected_change = "likely to decrease"
        else:
            expected_direction = 'stable'
            expected_change = "expected to remain stable"
        
        return {
            'expected_direction': expected_direction,
            'expected_change': expected_change,
            'confidence': trend_data['confidence'],
            'reason': ", ".join(reasons),
            'seasonal_factor': round(seasonal_factor, 2)
        }
    
    def analyze_all_crops(self) -> List[Dict]:
        """
        Analyze all crops and return sorted by predicted price increase
        """
        price_data = self.get_price_data(days=self.history_window_days)
        
        results = []
        for crop_name, prices in price_data.items():
            # Calculate current trend
            trend_data = self.calculate_trend(prices)
            
            # Predict next week
            prediction = self.predict_next_week_trend(crop_name, trend_data)
            
            # Get current average price
            recent_prices = [p[1] for p in prices[-7:]]  # Last 7 days
            current_avg = statistics.mean(recent_prices) if recent_prices else trend_data['avg_recent']
            
            results.append({
                'crop': crop_name.title(),
                'current_avg_price': round(current_avg, 2),
                'trend': trend_data,
                'prediction': prediction,
                'data_source': 'FarmPulse price history'
            })
        
        # Sort by likelihood of price increase
        # Priority: up trend > stable > down trend, then by confidence
        def sort_key(item):
            direction_score = {'up': 3, 'stable': 2, 'down': 1}
            confidence_score = {'high': 3, 'medium': 2, 'low': 1}
            
            pred_dir = item['prediction']['expected_direction']
            conf = item['prediction']['confidence']
            
            return (
                direction_score.get(pred_dir, 0),
                confidence_score.get(conf, 0),
                item['trend']['change_percent']
            )
        
        results.sort(key=sort_key, reverse=True)
        return results
    
    def get_top_rising_crops(self, limit: int = 3) -> List[Dict]:
        """Get top crops likely to have higher prices next week"""
        all_crops = self.analyze_all_crops()
        
        # Filter for upward or stable trends
        rising_crops = [
            crop for crop in all_crops 
            if crop['prediction']['expected_direction'] in ['up', 'stable']
        ]
        
        return rising_crops[:limit]


# Singleton instance
_analyzer = None

def get_price_trend_analyzer() -> PriceTrendAnalyzer:
    """Get or create price trend analyzer instance"""
    global _analyzer
    if _analyzer is None:
        _analyzer = PriceTrendAnalyzer()
    return _analyzer
