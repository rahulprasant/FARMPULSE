// Activity Tracker - Logs user actions for AI analysis

interface ActivityData {
  action: string;
  page?: string;
  details?: Record<string, any>;
}

class ActivityTracker {
  private isAuthenticated: boolean = false;

  setAuthenticated(status: boolean) {
    this.isAuthenticated = status;
  }

  async log(data: ActivityData): Promise<void> {
    if (!this.isAuthenticated) return;

    try {
      await fetch('/api/activity/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...data,
          page: data.page || window.location.pathname,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
    }
  }

  // Convenience methods for common actions
  pageView(pageName: string) {
    this.log({ action: 'page_view', page: pageName });
  }

  login(role: string) {
    this.log({ action: 'login', details: { role } });
  }

  logout() {
    this.log({ action: 'logout' });
  }

  viewProduct(productId: number, productName: string) {
    this.log({ action: 'view_product', details: { productId, productName } });
  }

  placeOrder(orderId: number, totalPrice: number) {
    this.log({ action: 'place_order', details: { orderId, totalPrice } });
  }

  viewPrices() {
    this.log({ action: 'view_prices' });
  }

  viewWeather() {
    this.log({ action: 'view_weather' });
  }

  addCrop(cropName: string) {
    this.log({ action: 'add_crop', details: { cropName } });
  }

  manageInventory() {
    this.log({ action: 'manage_inventory' });
  }

  viewOrders() {
    this.log({ action: 'view_orders' });
  }

  viewAnalytics() {
    this.log({ action: 'view_analytics' });
  }

  comparePrices() {
    this.log({ action: 'compare_prices' });
  }

  saveFavorite(productId: number) {
    this.log({ action: 'save_favorite', details: { productId } });
  }

  connectFarmer(farmerId: string) {
    this.log({ action: 'connect_farmer', details: { farmerId } });
  }

  search(query: string) {
    this.log({ action: 'search', details: { query } });
  }

  clickButton(buttonName: string) {
    this.log({ action: 'click_button', details: { buttonName } });
  }
}

export const activityTracker = new ActivityTracker();
export default activityTracker;
