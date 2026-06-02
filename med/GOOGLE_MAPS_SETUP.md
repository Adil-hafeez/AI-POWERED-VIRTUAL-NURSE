# Google Maps API Setup Guide

## 🚨 Current Issue: ApiNotActivatedMapError

The error `ApiNotActivatedMapError` means the **Google Maps JavaScript API** is not enabled in your Google Cloud Console, even though you have a valid API key.

## 🔧 How to Fix This Issue

### Step 1: Go to Google Cloud Console
1. Visit: https://console.cloud.google.com/
2. Select your project (or create a new one)
3. Make sure you're using the correct project that contains your API key

### Step 2: Enable Required APIs
You need to enable **both** of these APIs:

#### 1. Maps JavaScript API (REQUIRED for the map display)
- Go to: https://console.cloud.google.com/apis/library/maps-javascript-api
- Click **"Enable"**
- This is the API that's currently missing and causing the error

#### 2. Places API (REQUIRED for location search)
- Go to: https://console.cloud.google.com/apis/library/places-api
- Click **"Enable"**
- This API is used for finding accessible locations

### Step 3: Verify API Key Configuration
1. Go to: https://console.cloud.google.com/apis/credentials
2. Find your API key: `AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM`
3. Click on the API key name to edit it
4. Under **"API restrictions"**, make sure both APIs are allowed:
   - ✅ Maps JavaScript API
   - ✅ Places API

### Step 4: Check Billing
1. Go to: https://console.cloud.google.com/billing
2. Ensure your project has billing enabled
3. Both APIs require billing to be active (they have generous free quotas)

## 🗝️ What Each API Does

### Maps JavaScript API
- **Purpose**: Displays the interactive map on your website
- **Used for**: Showing the map with markers, zoom, pan, etc.
- **Current Status**: ❌ NOT ENABLED (this is the problem)

### Places API  
- **Purpose**: Searches for places and location data
- **Used for**: Finding hospitals, restaurants, etc. near an address
- **Current Status**: ✅ Likely already enabled

## 🎯 Quick Fix Checklist

- [ ] Go to Google Cloud Console
- [ ] Select the correct project
- [ ] Enable **Maps JavaScript API**
- [ ] Enable **Places API** (if not already)
- [ ] Verify API key allows both APIs
- [ ] Check billing is enabled
- [ ] Wait 5-10 minutes for changes to propagate
- [ ] Refresh your application

## 🔄 Testing the Fix

After enabling the APIs:

1. **Wait 5-10 minutes** - API changes take time to propagate
2. **Clear browser cache** - Ctrl+F5 or Cmd+Shift+R
3. **Refresh the accessibility page**
4. **Look for**: 
   - ✅ No more `ApiNotActivatedMapError` in console
   - ✅ Interactive map with markers
   - ✅ Numbered location markers (1, 2, 3...)

## 🆘 If It Still Doesn't Work

### Check API Key Usage
1. Go to: https://console.cloud.google.com/apis/credentials
2. Click on your API key
3. Look at the **"API restrictions"** section
4. Make sure it says "Don't restrict key" OR includes both APIs

### Check Application Keys
Your app should be using:
```env
NEXT_PUBLIC_GOOGLE_PLACES_API_KEY=AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM
```

### Verify Project Selection
Make sure you're in the correct Google Cloud project that owns this API key.

## 📞 Support Links

- [Google Maps JavaScript API Documentation](https://developers.google.com/maps/documentation/javascript)
- [Google Places API Documentation](https://developers.google.com/maps/documentation/places/web-service)
- [API Error Messages Guide](https://developers.google.com/maps/documentation/javascript/error-messages)

## ⚡ Expected Result After Fix

Once enabled, you should see:
- ✅ Interactive Google Map with all search results
- ✅ Blue marker for your search location
- ✅ Red numbered markers (1, 2, 3...) for each location
- ✅ Click markers to see location details
- ✅ Map automatically zooms to show all locations
- ✅ No console errors

The accessibility page will work perfectly with real location data! 🎉
