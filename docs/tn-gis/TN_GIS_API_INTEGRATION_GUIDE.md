# Tamil Nadu GIS API Integration Guide

**Date:** December 27, 2025  
**Purpose:** Practical guide for testing and integrating Tamil Nadu GIS data

---

## Quick Testing Commands

### 1. Test ArcGIS REST Services

```bash
# Basic service discovery
curl -X GET "https://gis.tn.gov.in/arcgis/rest/services?f=json"

# Alternative endpoints to test
curl -X GET "https://gis.tnlandsurvey.tn.gov.in/arcgis/rest/services?f=json"
curl -X GET "https://gis.tnega.tn.gov.in/arcgis/rest/services?f=json"

# Check specific map service
curl -X GET "https://gis.tn.gov.in/arcgis/rest/services/Villages/MapServer?f=json"
curl -X GET "https://gis.tn.gov.in/arcgis/rest/services/Taluks/MapServer?f=json"
curl -X GET "https://gis.tn.gov.in/arcgis/rest/services/Districts/MapServer?f=json"
```

### 2. Test WMS Services

```bash
# Get capabilities
curl -X GET "https://gis.tn.gov.in/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetCapabilities"

# Get map image (example)
curl -X GET "https://gis.tn.gov.in/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=villages&BBOX=8.5,76.0,13.5,80.5&WIDTH=512&HEIGHT=512&SRS=EPSG:4326&FORMAT=image/png"
```

### 3. Test WFS Services

```bash
# Get capabilities
curl -X GET "https://gis.tn.gov.in/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities"

# Query features (example for villages)
curl -X GET "https://gis.tn.gov.in/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAME=villages&BBOX=8.5,76.0,13.5,80.5&outputFormat=application/json"
```

### 4. Test India-WRIS API

```bash
# Access Geo Viewer data
curl -X GET "https://indiawris.gov.in/api/geoSpatialData?state=Tamil%20Nadu"

# Query administrative boundaries
curl -X GET "https://indiawris.gov.in/api/adminBoundaries?level=taluk&state=TN"
```

### 5. Test data.gov.in API

```bash
# Search for Tamil Nadu datasets
curl -X GET "https://api.data.gov.in/search?resource_type=DataStore&title=tamil+nadu&format=json"

# Get specific resource (replace resource-id)
curl -X GET "https://api.data.gov.in/resource/[resource-id]?api-key=YOUR_API_KEY&format=json&limit=100"
```

### 6. Test OpenStreetMap Overpass API

```bash
# Query Tamil Nadu villages from OSM
curl -X POST "https://overpass-api.de/api/interpreter" \
  -d '[bbox:8.5,76.0,13.5,80.5];(relation["boundary"="administrative"]["admin_level"="8"];);out geom;'

# Query taluks
curl -X POST "https://overpass-api.de/api/interpreter" \
  -d '[bbox:8.5,76.0,13.5,80.5];(relation["boundary"="administrative"]["admin_level"="6"];);out geom;'
```

---

## Practical Implementation Examples

### Example 1: Fetch Village Data from Overpass API (JavaScript/Node.js)

```javascript
async function fetchVillagesFromOpenStreetMap() {
  const bbox = '8.5,76.0,13.5,80.5'; // Tamil Nadu bounds
  const query = `
    [bbox:${bbox}];
    (
      relation["boundary"="administrative"]["admin_level"="8"];
    );
    out geom;
  `;

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: query
  });

  const data = await response.json();
  
  // Parse relations into village objects
  const villages = data.elements
    .filter(el => el.type === 'relation')
    .map(relation => ({
      id: relation.id,
      name: relation.tags?.name || 'Unknown',
      type: relation.tags?.type,
      boundary: relation.tags?.boundary,
      geometry: {
        type: 'MultiPolygon',
        coordinates: parseGeometry(relation)
      }
    }));

  return villages;
}
```

### Example 2: Fetch Data from data.gov.in API

```javascript
async function fetchTamilNaduData(resourceId, apiKey) {
  try {
    const response = await fetch(
      `https://api.data.gov.in/resource/${resourceId}?api-key=${apiKey}&format=json&limit=10000`
    );
    
    const data = await response.json();
    
    if (data.success) {
      return data.result.records;
    } else {
      console.error('API Error:', data.error);
      return [];
    }
  } catch (error) {
    console.error('Fetch Error:', error);
    return [];
  }
}

// Usage
const villages = await fetchTamilNaduData('resource-id-here', 'your-api-key');
```

### Example 3: Create a GeoJSON Feature Collection

```javascript
function createGeoJSONFromVillages(villages) {
  return {
    type: 'FeatureCollection',
    features: villages.map(village => ({
      type: 'Feature',
      properties: {
        id: village.id,
        name: village.name,
        taluk: village.taluk,
        district: village.district,
        population: village.population || null,
        area: village.area_sq_km || null
      },
      geometry: {
        type: 'Point',
        coordinates: [village.longitude, village.latitude]
      }
    }))
  };
}

// Export to GeoJSON file
function exportToGeoJSON(villages, filename = 'villages.geojson') {
  const geojson = createGeoJSONFromVillages(villages);
  const dataStr = JSON.stringify(geojson, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/geo+json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
}
```

### Example 4: TypeScript Integration with Your Existing Code

```typescript
// src/lib/tnGisApi.ts

import { villages, taluks, districts } from '../data/tnVillageData';

interface GISDataSource {
  type: 'local' | 'api' | 'wfs' | 'overpass';
  status: 'active' | 'inactive';
  lastUpdate: Date;
}

interface APIResponse {
  success: boolean;
  data: any[];
  source: GISDataSource;
}

// Current local data source
const localDataSource: GISDataSource = {
  type: 'local',
  status: 'active',
  lastUpdate: new Date('2025-12-27')
};

export async function getVillages(): Promise<APIResponse> {
  return {
    success: true,
    data: villages,
    source: localDataSource
  };
}

export async function getTaluks(): Promise<APIResponse> {
  return {
    success: true,
    data: taluks,
    source: localDataSource
  };
}

export async function getDistricts(): Promise<APIResponse> {
  return {
    success: true,
    data: districts,
    source: localDataSource
  };
}

// Future: Integration with external API
export async function fetchFromDataGovIn(resourceId: string, apiKey: string) {
  const response = await fetch(
    `https://api.data.gov.in/resource/${resourceId}?api-key=${apiKey}&format=json`
  );
  return response.json();
}

export async function fetchFromOverpassAPI(bounds: string) {
  const query = `
    [bbox:${bounds}];
    (
      relation["boundary"="administrative"]["admin_level"="8"];
    );
    out geom;
  `;
  
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: query
  });
  
  return response.json();
}
```

### Example 5: Browser DevTools Script for Monitoring API Calls

```javascript
// Run this in browser console while using https://tngis.tn.gov.in/apps/gi_viewer/

// Intercept and log all API calls
const originalFetch = window.fetch;
window.fetch = function(...args) {
  console.log('API Call:', {
    url: args[0],
    options: args[1],
    timestamp: new Date().toISOString()
  });
  return originalFetch.apply(this, args);
};

// Alternative: using XHR
(function() {
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...args) {
    console.log('XHR Call:', {
      method: method,
      url: url,
      timestamp: new Date().toISOString()
    });
    return originalOpen.apply(this, [method, url, ...args]);
  };
})();

// Export captured calls
window.apiCalls = [];
const originalFetch2 = window.fetch;
window.fetch = function(...args) {
  window.apiCalls.push({
    url: args[0],
    timestamp: new Date().toISOString()
  });
  return originalFetch2.apply(this, args);
};

// Download the list
console.log('To export API calls, run:');
console.log('copy(JSON.stringify(window.apiCalls, null, 2))');
```

---

## Testing Checklist

### Phase 1: Endpoint Discovery
- [ ] Test ArcGIS REST API endpoints
- [ ] Test WMS capabilities
- [ ] Test WFS capabilities
- [ ] Document any working endpoints
- [ ] Monitor browser DevTools for actual API calls

### Phase 2: API Authentication
- [ ] Check if authentication is required
- [ ] Document auth method (API key, OAuth, etc.)
- [ ] Request credentials if needed

### Phase 3: Data Format Validation
- [ ] Verify response format (JSON, GeoJSON, XML)
- [ ] Check coordinate system (EPSG:4326?)
- [ ] Validate geometry types
- [ ] Test pagination/limit parameters

### Phase 4: Performance Testing
- [ ] Measure response times
- [ ] Test with various bounding boxes
- [ ] Check rate limiting
- [ ] Estimate data volume for caching

### Phase 5: Integration
- [ ] Update data source in application
- [ ] Implement error handling
- [ ] Add caching strategy
- [ ] Monitor for API changes

---

## Contact Information for API Support

### Tamil Nadu Land Survey Department
```
Email: customerservice-tnlandrecords[at]tn.gov.in
Helpline: 1100
Website: https://tnlandsurvey.tn.gov.in/
Request: API access for administrative boundaries data
```

### TNeGA (Tamil Nadu e-Governance and Services Integration)
```
Website: https://tnega.tn.gov.in/
Role: Develops GIS viewer and related systems
```

### National Informatics Centre (NIC)
```
Website: https://www.nic.in/
Role: Technical host of government GIS systems
Purpose: Technical support for government GIS infrastructure
```

### India-WRIS Support
```
Website: https://indiawris.gov.in/
Contact: Available on website
Support: GIS data and administrative boundaries
```

### data.gov.in Support
```
Website: https://www.data.gov.in/
API Documentation: https://www.data.gov.in/datasets_webservices
Help: https://www.data.gov.in/help
```

---

## Security Considerations

### For Local Data (Current Approach)
✅ No external dependencies  
✅ Works offline  
✅ No API rate limits  
✅ No authentication needed  
❌ Manual updates required

### For External APIs
⚠️ Implement rate limiting  
⚠️ Add error handling for downtime  
⚠️ Secure API keys (use environment variables)  
⚠️ Implement caching to reduce calls  
⚠️ Validate data sources before use

### Environment Variables Setup
```bash
# .env.local or .env.production
VITE_DATA_GOV_IN_API_KEY=your_api_key_here
VITE_INDIAWRIS_API_ENDPOINT=https://indiawris.gov.in/api
VITE_TN_GIS_ENDPOINT=https://gis.tn.gov.in
VITE_DATA_SOURCE=local  # or 'external'
```

---

## Troubleshooting

### Common Issues

**Issue:** CORS errors when accessing external APIs  
**Solution:** 
- Use proxy service or CORS bridge
- Request CORS headers from API provider
- Use backend proxy endpoint

**Issue:** API returns 404 or undefined service  
**Solution:**
- Verify correct endpoint URL
- Check for typos in service names
- Test endpoint with curl/Postman first

**Issue:** Slow response times  
**Solution:**
- Implement data caching
- Use smaller bounding boxes
- Request data in batches
- Consider using local data with periodic syncs

**Issue:** Inconsistent coordinate formats  
**Solution:**
- Always normalize to EPSG:4326
- Validate all coordinates
- Add coordinate validation middleware

---

## Resources & References

- [ArcGIS REST API Documentation](https://developers.arcgis.com/rest/)
- [OGC WFS Specification](https://www.opengeospatial.org/standards/wfs)
- [OGC WMS Specification](https://www.opengeospatial.org/standards/wms)
- [GeoJSON Specification](https://geojson.org/)
- [Overpass API Documentation](https://dev.overpass-api.de/)
- [data.gov.in API Guide](https://www.data.gov.in/help)

---

**Last Updated:** December 27, 2025
