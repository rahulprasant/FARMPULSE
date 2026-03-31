# Tamil Nadu GIS API Endpoints Research

**Date:** December 27, 2025  
**Status:** Investigation of REST API, WFS/WMS services, and public data endpoints

## Executive Summary

The Tamil Nadu GIS viewer (https://tngis.tn.gov.in/apps/gi_viewer/) uses government-hosted GIS services. However, direct API documentation is not publicly accessible. This document consolidates findings and recommended approaches.

---

## 1. Primary Government Sources

### Tamil Nadu Land Survey Department
- **Website:** https://tnlandsurvey.tn.gov.in/
- **Data Available:**
  - 38 Districts
  - 317 Taluks
  - 185 Towns
  - 16,721 Villages
  - 21 Corporations

**Note:** No official REST API endpoints found, but data can be accessed through:
- Village Details: https://tnlandsurvey.tn.gov.in/index.php/District/VillageDetails
- Taluk Details: https://tnlandsurvey.tn.gov.in/index.php/District/TalukDetails
- Town Details: https://tnlandsurvey.tn.gov.in/index.php/District/TownDetails

### Survey and Settlement Department
- **Official Contact:** Survey and Settlement Department, Chennai
- **Support:** customerservice-tnlandrecords[at]tn.gov.in
- **Helpline:** 1100

---

## 2. Tamil Nadu GIS Viewer Infrastructure

### Known Characteristics:
- **URL:** https://tngis.tn.gov.in/apps/gi_viewer/
- **Basemaps Available:**
  - Street Map
  - Satellite
  - Terrain
  - None (blank)
- **Technology:** Likely uses ArcGIS Server or similar GIS platform
- **Supported Operations:**
  - Map layer queries
  - Click-based feature information lookup
  - Multiple basemap switching
- **Developer:** TNeGA (Tamil Nadu e-Governance and Services Integration)
- **Supported By:** Survey and Settlement Department, Tamil Nadu

---

## 3. Potential API Patterns & Endpoints

Based on typical Tamil Nadu government GIS infrastructure patterns and existing government platforms, these endpoints *may* exist (not all verified):

### Pattern 1: ArcGIS REST API Format (Most Likely)
```
https://gis.tn.gov.in/arcgis/rest/services/[ServiceName]/MapServer
https://gis.tn.gov.in/arcgis/rest/services/[ServiceName]/FeatureServer
https://gis.tnlandsurvey.tn.gov.in/arcgis/rest/services/
https://gis.tnega.tn.gov.in/arcgis/rest/services/
```

### Pattern 2: WMS Services
```
https://gis.tn.gov.in/wms?
  SERVICE=WMS&
  VERSION=1.1.1&
  REQUEST=GetCapabilities

https://gis.tnlandsurvey.tn.gov.in/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetCapabilities
```

### Pattern 3: WFS Services
```
https://gis.tn.gov.in/wfs?
  SERVICE=WFS&
  VERSION=2.0.0&
  REQUEST=GetCapabilities

https://gis.tnlandsurvey.tn.gov.in/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities
```

### Pattern 4: Possible Village/Taluk/District Services
```
https://gis.tn.gov.in/arcgis/rest/services/Villages/MapServer
https://gis.tn.gov.in/arcgis/rest/services/Villages/FeatureServer

https://gis.tn.gov.in/arcgis/rest/services/Taluks/MapServer
https://gis.tn.gov.in/arcgis/rest/services/Taluks/FeatureServer

https://gis.tn.gov.in/arcgis/rest/services/Districts/MapServer
https://gis.tn.gov.in/arcgis/rest/services/Districts/FeatureServer

https://gis.tn.gov.in/arcgis/rest/services/AdminBoundaries/FeatureServer
https://gis.tnlandsurvey.tn.gov.in/arcgis/rest/services/SurveyBoundaries/FeatureServer
```

### Pattern 5: India-WRIS Administrative Boundaries (Verified Source)
```
https://indiawris.gov.in/wris/#/geoviewer
https://indiawris.gov.in/api/geoSpatialData  (Potential)
https://indiawris.gov.in/api/adminBoundaries  (Potential)
```

**Example India-WRIS Query Parameters:**
```
Filter by region (Tamil Nadu):
- state=Tamil Nadu
- state_code=TN

Filter by admin level:
- admin_level=district
- admin_level=taluk
- admin_level=village
```

### Pattern 6: data.gov.in REST APIs
**Official Data Portal API Pattern:**
```
https://api.data.gov.in/resource/[resource-id]?api-key=[your-api-key]&format=json

Example for Tamil Nadu datasets:
https://api.data.gov.in/search?resource_type=DataStore&title=tamil+nadu
```

**Response Format Example:**
```json
{
  "help": "...",
  "success": true,
  "result": {
    "records": [
      {
        "village_name": "...",
        "taluk": "...",
        "district": "...",
        "coordinates": {...}
      }
    ]
  }
}
```

**Note:** Most endpoints here are educated guesses based on common GIS patterns. Actual endpoints need verification through the following methods:

1. **Browser DevTools Analysis**
   - Open https://tngis.tn.gov.in/apps/gi_viewer/
   - Open Developer Tools (F12)
   - Go to Network tab
   - Click on map features to trigger API calls
   - Look for XHR/Fetch requests

2. **Direct Testing**
   ```bash
   # Test for ArcGIS REST services
   curl https://gis.tn.gov.in/arcgis/rest/services?f=json
   
   # Test for WMS capabilities
   curl "https://gis.tn.gov.in/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetCapabilities"
   ```

3. **Contact Sources**
   - TNeGA: https://tnega.tn.gov.in/
   - Tamil Nadu Land Survey Department: customerservice-tnlandrecords[at]tn.gov.in
   - NIC: https://www.nic.in/

---

## 4. Public Data Sources

### A. India's Water Resources Information System (India-WRIS)
**URL:** https://indiawris.gov.in/  
**API/Service:** Yes - Comprehensive GIS data platform  
**Data Available:**
- Water Resources Projects
- Ground Water Information
- Reservoir Data
- Administrative Boundaries (for water resource planning)
- 130+ GIS layers covering entire country

**Features:**
- Geo Viewer tool
- District-wise data
- Data download capability
- Web Editor for spatial data
- Support for WMS/WFS services (assumed)

**Supporting Utilities:**
- IN-GRES: Groundwater Resource Estimation System (https://ingres.iith.ac.in/)
- AIMS: Aquifer Information and Management System (http://aims-cgwb.org/)
- WIMS: Web-based water data management platform

**Note:** While focused on water resources, this includes administrative boundary data useful for Tamil Nadu mapping.

### B. India's Official Open Government Data Portal
**URL:** https://www.data.gov.in/  
**Tamil Nadu Data Portal:** https://tn.data.gov.in/  
**Data Available:**
- 481,664 total resources
- 236,312 APIs available
- Datasets from all central and state agencies
- Tamil Nadu-specific datasets and visualizations

**Tamil Nadu Community:** https://artefacts.data.gov.in/community-type/?community=tn.data.gov.in

**Data Format:** CSV, JSON, API-based access  
**License:** Government Open Data License - India (GODL)

**How to Find Administrative Data:**
Search for:
- "villages tamil nadu"
- "taluks tamil nadu"
- "districts tamil nadu"
- "administrative boundaries tamil nadu"

### C. OpenStreetMap Data
**API:** Overpass API  
**URL:** https://overpass-api.de/  
**Usage:** Query administrative boundaries (admin_level tags)

#### Example Query for Tamil Nadu Villages:
```
[bbox:8.5,76.0,13.5,80.5];
(
  relation["boundary"="administrative"]["admin_level"="8"];
);
out geom;
```

#### Returns Format: JSON/GeoJSON  
#### Data Coverage: Limited for small villages, good for taluks/districts

### D. Natural Earth Data
**URL:** https://www.naturalearthdata.com/  
**Datasets:**
- 1:10m Admin 0 (Countries)
- 1:50m Admin 1 (States/Regions)
- Limited granularity for Indian villages

#### Download: Shapefiles, GeoJSON at 1:10m, 1:50m, 1:110m scales

### E. Humanitarian Data Exchange (HDX)
**URL:** https://data.humdata.org/  
**Query:** Tamil Nadu administrative data  
**Note:** Limited specific Tamil Nadu administrative boundary datasets found

### F. National Informatics Centre (NIC)
**Role:** Hosts and develops government GIS portals  
**Manages:** CGWB, India-WRIS, data.gov.in and most state GIS systems  
**Contact:** National Informatics Centre (NIC)

---

## 5. Alternative Approaches

### Option A: Scrape Data from Official Website
```
Source: https://tnlandsurvey.tn.gov.in/index.php/District/VillageDetails
Method: Parse HTML tables to extract village names, codes, districts, taluks
Format: Can be converted to JSON/GeoJSON
```

### Option B: Use OpenStreetMap Data
**Pros:**
- Free and open
- Continuously updated
- GeoJSON format available
- Good coverage for taluks and districts

**Cons:**
- May lack official government data precision
- Village boundary data may be incomplete
- Requires attribution

**Query Tool:** [Overpass Turbo](https://overpass-turbo.eu/)

### Option C: Contact Official Departments
```
Department: Tamil Nadu Land Survey Department
Contact Email: customerservice-tnlandrecords[at]tn.gov.in
Helpline: 1100
Request: Official GIS data in machine-readable format
Expected Response Time: 3-7 working days

Alternative: Contact NIC Tamil Nadu Office
Role: Technical host of government GIS systems
Website: https://www.nic.in/
```

### Option D: Use India-WRIS GIS Data
**Pros:**
- Official government source
- 130+ GIS layers available
- Administrative boundaries included
- Free to download and use

**Cons:**
- Primarily focused on water resources
- May need to filter for administrative data
- Data export may require interaction with web interface

**Access:** https://indiawris.gov.in/#/DataDownload

### Option E: Access data.gov.in Tamil Nadu Portal
**Pros:**
- Official government open data platform
- Multiple data formats (CSV, JSON, APIs)
- Large collection of Tamil Nadu datasets
- Structured API access available

**Cons:**
- Village boundary GIS data may not be directly available
- May need to request or combine multiple datasets

**Portal:** https://tn.data.gov.in/

**API Access:** Most datasets support REST APIs with pagination

### Option F: Check ArcGIS Online
Some Indian government departments host data on:
- https://www.arcgis.com/home/
- Search: "Tamil Nadu" + administrative boundaries

---

## 6. Recommended Data Endpoints for Your Application

### Current Solution (In Your Code)
You're using **local JSON data** from:
- `tnVillageData.ts`
- `tnTalukData.ts`
- `tnSurveyData.ts`

**This is the most reliable approach** for an offline-capable application.

### For Future Real-Time Data:
1. **Best Option:** India-WRIS API or data.gov.in API (Free, official)
2. **Second Best:** Contact Tamil Nadu Land Survey Department
3. **Alternative:** Use OpenStreetMap + Overpass API
4. **Fallback:** Web scrape official websites

---

## 7. How Tamil Nadu GIS Viewer Likely Works

Based on reconnaissance:

```
Frontend → https://tngis.tn.gov.in/apps/gi_viewer/
    ↓
Maps Library (Likely Esri Leaflet/ArcGIS JS)
    ↓
Backend GIS Server (Likely ArcGIS Server instance)
    ↓
REST API Endpoints (e.g., /arcgis/rest/services/...)
    ↓
Database (PostgreSQL/Oracle with PostGIS)
    ↓
Data Sources: Survey & Settlement records
```

---

## 8. Testing Recommendations

### To Verify Endpoints:
```bash
# Check for ArcGIS REST services
curl https://gis.tn.gov.in/arcgis/rest/services?f=json

# Check for WMS capabilities
curl "https://gis.tn.gov.in/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetCapabilities"

# Check for WFS capabilities
curl "https://gis.tn.gov.in/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities"
```

### Browser DevTools Analysis:
1. Open https://tngis.tn.gov.in/apps/gi_viewer/
2. Open Developer Tools (F12)
3. Go to Network tab
4. Click on map features
5. Observe API calls in the Network panel
6. Look for XHR/Fetch requests to identify actual endpoints

---

## 9. Data Format Standards

### For Village Data:
```json
{
  "id": "unique_identifier",
  "name": "village_name",
  "taluk": "taluk_name",
  "district": "district_name",
  "coordinates": {
    "latitude": 11.2233,
    "longitude": 79.8432
  },
  "geometry": {
    "type": "Point|Polygon",
    "coordinates": []
  },
  "area_sq_km": 25.5,
  "population": 5000
}
```

### Standard WFS Query Response:
```
Type: GeoJSON FeatureCollection
Properties: name, type, admin_level, boundary
Geometry: Point, Polygon, or MultiPolygon
CRS: EPSG:4326 (WGS84)
```

---

## 10. Action Items

### Immediate:
- [ ] Test if ArcGIS endpoints are accessible (use curl/postman)
- [ ] Monitor browser DevTools while using https://tngis.tn.gov.in/
- [ ] Document any discovered endpoints

### Short-term:
- [ ] Contact Tamil Nadu Land Survey Department for official API access
- [ ] Request data in machine-readable format (JSON/GeoJSON/Shapefile)
- [ ] Get terms of use and licensing information

### Long-term:
- [ ] Establish data sync mechanism if official API becomes available
- [ ] Implement caching strategy for government data
- [ ] Document all data sources and update schedules

---

## References & Resources

1. **Official Government Websites:**
   - Tamil Nadu Land Survey: https://tnlandsurvey.tn.gov.in/
   - TNeGA: https://tnega.tn.gov.in/

2. **Free GIS Data Sources:**
   - Overpass API: https://overpass-api.de/
   - Natural Earth: https://www.naturalearthdata.com/
   - OpenStreetMap: https://www.openstreetmap.org/

3. **GIS Standards:**
   - OGC WMS Specification: https://www.opengeospatial.org/
   - OGC WFS Specification: https://www.opengeospatial.org/
   - GeoJSON: https://geojson.org/

4. **Similar Government GIS Implementations:**
   - CGWB (Central Groundwater Board): Uses ArcGIS
   - ISRO BHUVAN: https://bhuvan.nrsc.gov.in/ (uses WMS/WFS)
   - NIC GIS portals: Various state implementations

---

## Conclusion

Tamil Nadu GIS viewer appears to be a government-hosted ArcGIS implementation, but **official public API documentation is not readily available**. Your current approach of using local JSON data files is the most reliable for your application. For production use with real-time data, direct communication with the Tamil Nadu Land Survey Department is recommended.

**Last Updated:** December 27, 2025
