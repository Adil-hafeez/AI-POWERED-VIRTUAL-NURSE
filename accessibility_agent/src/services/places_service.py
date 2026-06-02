import requests
from typing import Dict, List, Optional, Any, Tuple
from functools import lru_cache
from urllib.parse import urlencode
import json
import time
import logging
from math import radians, sin, cos, sqrt, atan2

from utils.config import PLACES_API_KEY, DEFAULT_RADIUS, MAX_RETRIES, REQUEST_TIMEOUT

# Configure logging
logger = logging.getLogger(__name__)

class PlacesServiceError(Exception):
    """Custom exception for places service errors."""
    pass

class PlacesService:
    """Service for interacting with Google Places API with accessibility support."""
    
    BASE_URL = "https://maps.googleapis.com/maps/api/place"
    
    def __init__(self, api_key: str = None):
        """Initialize the PlacesService with an API key."""
        self.api_key = api_key or PLACES_API_KEY
        if not self.api_key:
            raise ValueError("Google Places API key is required")
    
    def _make_request(self, endpoint: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Make a request to the Google Places API with retry logic."""
        params = {k: v for k, v in params.items() if v is not None}
        params['key'] = self.api_key
        
        # Debug logging
        logger.info(f"Making request to {endpoint}")
        logger.info(f"API Key present: {bool(self.api_key)}")
        logger.info(f"API Key starts with: {self.api_key[:10] if self.api_key else 'None'}...")
        
        url = f"{self.BASE_URL}/{endpoint}"
        
        for attempt in range(MAX_RETRIES):
            try:
                response = requests.get(
                    url,
                    params=params,
                    timeout=REQUEST_TIMEOUT
                )
                response.raise_for_status()
                data = response.json()
                
                if data.get('status') != 'OK':
                    error_message = data.get('error_message', 'Unknown error')
                    logger.error(f"Places API error: {error_message}")
                    logger.error(f"Full response: {data}")
                    raise PlacesServiceError(f"Places API error: {error_message}")
                    
                return data
                
            except requests.exceptions.RequestException as e:
                logger.error(f"Request failed (attempt {attempt + 1}/{MAX_RETRIES}): {str(e)}")
                if attempt == MAX_RETRIES - 1:
                    raise PlacesServiceError(f"Failed after {MAX_RETRIES} attempts: {str(e)}")
                time.sleep(1 * (attempt + 1))  # Exponential backoff
    
    def find_accessible_places(
        self,
        location: Dict[str, float],
        place_type: str = None,
        keyword: str = None,
        radius: int = None,
        max_results: int = 20,
        wheelchair_accessible: bool = True,
        accessible_entrance: bool = True,
        accessible_restroom: bool = True,
        accessible_parking: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Find accessible places near a location using Google Places API.
        
        Args:
            location: Dictionary with 'lat' and 'lng' keys
            place_type: Type of place to search for (e.g., 'hospital', 'restaurant')
            keyword: Additional search term
            radius: Search radius in meters (max 50000)
            max_results: Maximum number of results to return (max 20)
            wheelchair_accessible: Filter for wheelchair accessible places
            accessible_entrance: Filter for places with accessible entrances
            accessible_restroom: Filter for places with accessible restrooms
            accessible_parking: Filter for places with accessible parking
            
        Returns:
            List of place dictionaries with accessibility information and distance from location
        """
        from math import radians, sin, cos, sqrt, atan2
        
        def calculate_distance(lat1, lon1, lat2, lon2):
            # Approximate radius of Earth in km
            R = 6373.0
            
            lat1 = radians(float(lat1))
            lon1 = radians(float(lon1))
            lat2 = radians(float(lat2))
            lon2 = radians(float(lon2))
            
            dlon = lon2 - lon1
            dlat = lat2 - lat1
            
            a = sin(dlat / 2)**2 + cos(lat1) * cos(lat2) * sin(dlon / 2)**2
            c = 2 * atan2(sqrt(a), sqrt(1 - a))
            
            distance = R * c
            return distance
            
        try:
            if not self.api_key or self.api_key == 'your_google_places_api_key_here':
                raise PlacesServiceError("Google Places API key is not properly configured. Please check your .env file.")
                
            logger.info(f"Searching for {place_type or 'places'} near {location}")
            
            # Nearby Search API with location-specific parameters
            params = {
                'location': f"{location['lat']},{location['lng']}",
                'radius': min(radius, 5000),  # Max 5km, not 50km
                'keyword': keyword,
                'type': place_type,
                'fields': 'place_id,name,vicinity,geometry,rating,user_ratings_total,opening_hours,photos,formatted_phone_number,website',
                'rankby': 'distance',  # Prioritize closer locations
                'strictradius': True  # Only return results within radius
            }
            
            # Add wheelchair accessibility parameter if needed
            if wheelchair_accessible:
                params['keyword'] = (params.get('keyword', '') + ' wheelchair accessible').strip()
            
            # Remove None values
            params = {k: v for k, v in params.items() if v is not None}
            
            # Make the initial search
            data = self._make_request('nearbysearch/json', params)
            
            # Process results
            places = []
            for place in data.get('results', [])[:max_results]:
                try:
                    # Get detailed information including accessibility features
                    place_details = self.get_place_details(place['place_id'])
                    if place_details:
                        # Calculate distance from user's location
                        place_lat = place.get('geometry', {}).get('location', {}).get('lat')
                        place_lng = place.get('geometry', {}).get('location', {}).get('lng')
                        
                        if place_lat is not None and place_lng is not None:
                            try:
                                distance_km = calculate_distance(
                                    location['lat'], location['lng'],
                                    place_lat, place_lng
                                )
                                # Convert to meters if less than 1km, otherwise keep in km
                                if distance_km < 1:
                                    place_details['distance'] = f"{distance_km * 1000:.0f}m"
                                else:
                                    place_details['distance'] = f"{distance_km:.1f}km"
                                logger.debug(f"Distance to {place_details.get('name')}: {place_details['distance']}")
                            except (TypeError, ValueError) as e:
                                logger.warning(f"Error calculating distance: {e}")
                        
                        places.append(place_details)
                except Exception as e:
                    logger.error(f"Error processing place {place.get('place_id')}: {str(e)}")
            
            # Sort by distance if available
            if all('distance' in p for p in places):
                try:
                    places.sort(key=lambda x: float(x['distance'].replace('km', '').replace('m', '')))
                except (ValueError, TypeError) as e:
                    logger.warning(f"Error sorting by distance: {e}")
            
            logger.info(f"Found {len(places)} places matching the criteria")
            return places
            
        except Exception as e:
            logger.error(f"Error in find_accessible_places: {str(e)}", exc_info=True)
            raise PlacesServiceError(f"Failed to find accessible places: {str(e)}")
    
    def get_place_details(self, place_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed information about a place including accessibility features."""
        try:
            # First, get basic place details
            params = {
                'place_id': place_id,
                'fields': ','.join([
                    'name',
                    'formatted_address',
                    'formatted_phone_number',
                    'website',
                    'geometry/location',
                    'opening_hours',
                    'rating',
                    'user_ratings_total',
                    'wheelchair_accessible_entrance',
                    'photos',
                    'reviews',
                    'business_status',
                    'price_level',
                    'types',
                    'vicinity',
                    'plus_code',
                    'url'
                ])
            }
            
            data = self._make_request('details/json', params)
            result = data.get('result', {})
            
            if not result:
                logger.warning(f"No details found for place_id: {place_id}")
                return None
                
            # Format the result
            place = {
                'id': place_id,
                'name': result.get('name', 'Unnamed Place'),
                'address': result.get('formatted_address', result.get('vicinity', 'Address not available')),
                'phone': result.get('formatted_phone_number'),
                'website': result.get('website'),
                'location': result.get('geometry', {}).get('location', {}),
                'opening_hours': result.get('opening_hours', {}).get('weekday_text', []),
                'is_open_now': result.get('opening_hours', {}).get('open_now'),
                'rating': result.get('rating'),
                'total_ratings': result.get('user_ratings_total'),
                'photos': [self._format_photo(p) for p in result.get('photos', [])[:3]],
                'accessibility': {
                    'wheelchair_accessible': bool(result.get('wheelchair_accessible_entrance', False)),
                    'accessible_entrance': bool(result.get('wheelchair_accessible_entrance', False)),
                    'accessible_restroom': False,  # Default to False as Google doesn't provide this info
                    'accessible_parking': False    # Default to False as Google doesn't provide this info
                },
                'business_status': result.get('business_status'),
                'types': result.get('types', []),
                'price_level': result.get('price_level'),
                'google_maps_url': result.get('url')
            }
            
            # Add photo URLs if available
            if place['photos']:
                place['photo_url'] = place['photos'][0]  # Main photo for the card
            
            return place
            
        except Exception as e:
            logger.error(f"Error getting place details for {place_id}: {str(e)}")
            return None
    
    def _extract_accessibility_info(self, place_data: Dict[str, Any]) -> Dict[str, Any]:
        """Extract and format accessibility information from place data."""
        accessibility = {
            'wheelchair_accessible': place_data.get('wheelchair_accessible_entrance') == 'true',
            'accessible_entrance': place_data.get('accessibility_options', {}).get('wheelchair_accessible_entrance', False),
            'accessible_restroom': place_data.get('accessibility_options', {}).get('wheelchair_accessible_restroom', False),
            'accessible_parking': place_data.get('accessibility_options', {}).get('wheelchair_accessible_parking', False),
            'accessible_seating': place_data.get('accessibility_options', {}).get('wheelchair_accessible_seating', False),
            'braille_available': place_data.get('accessibility_options', {}).get('braille', False),
            'sign_language': place_data.get('accessibility_options', {}).get('sign_language', False),
            'hearing_loop': place_data.get('accessibility_options', {}).get('hearing_loop', False)
        }
        
        # Generate a human-readable summary
        features = []
        if accessibility['wheelchair_accessible'] or accessibility['accessible_entrance']:
            features.append("Wheelchair accessible entrance")
        if accessibility['accessible_restroom']:
            features.append("Accessible restroom")
        if accessibility['accessible_parking']:
            features.append("Accessible parking")
        if accessibility['accessible_seating']:
            features.append("Accessible seating")
        if accessibility['braille_available']:
            features.append("Braille available")
        if accessibility['sign_language']:
            features.append("Sign language support")
        if accessibility['hearing_loop']:
            features.append("Hearing loop system")
            
        accessibility['summary'] = ", ".join(features) if features else "Accessibility information not available"
        return accessibility
    
    def _format_photo(self, photo: Dict[str, Any]) -> str:
        """Format photo URL with API key."""
        if not photo or 'photo_reference' not in photo:
            return ""
            
        return (
            f"{self.BASE_URL}/photo?"
            f"maxwidth=400&"
            f"photoreference={photo['photo_reference']}&"
            f"key={self.api_key}"
        )
    
    def find_healthcare_facilities(
        self,
        location: Dict[str, float],
        facility_type: str = 'hospital',
        radius: int = None,
        max_results: int = 10
    ) -> List[Dict[str, Any]]:
        """Find healthcare facilities with accessibility features."""
        return self.find_accessible_places(
            location=location,
            place_type=facility_type,
            keyword='healthcare',
            radius=radius,
            max_results=max_results,
            wheelchair_accessible=True,
            accessible_entrance=True,
            accessible_restroom=True,
            accessible_parking=True
        )
    
    def find_accessible_transportation(
        self,
        location: Dict[str, float],
        radius: int = 5000,
        max_results: int = 10
    ) -> List[Dict[str, Any]]:
        """Find accessible transportation options."""
        return self.find_accessible_places(
            location=location,
            place_type='taxi_stand',
            keyword='accessible transportation',
            radius=radius,
            max_results=max_results,
            wheelchair_accessible=True,
            accessible_entrance=True
        )
    
    def find_accessible_restrooms(
        self,
        location: Dict[str, float],
        radius: int = None,
        max_results: int = 10,
        wheelchair_accessible: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Find accessible restrooms near a location.
        
        Args:
            location: Dictionary with 'lat' and 'lng' keys
            radius: Search radius in meters (max 50000)
            max_results: Maximum number of results to return (max 20)
            wheelchair_accessible: Filter for wheelchair accessible restrooms
            
        Returns:
            List of restroom dictionaries with accessibility information
        """
        try:
            # Search for public restrooms and accessible locations
            restrooms = self.find_accessible_places(
                location=location,
                place_type='restroom',
                keyword='accessible restroom' if wheelchair_accessible else 'restroom',
                radius=radius,
                max_results=max_results,
                wheelchair_accessible=wheelchair_accessible,
                accessible_restroom=True
            )
            
            # If no dedicated restrooms found, try common locations with restrooms
            if not restrooms:
                restrooms = self.find_accessible_places(
                    location=location,
                    place_type=None,
                    keyword='accessible restroom' if wheelchair_accessible else 'restroom',
                    radius=radius,
                    max_results=max_results
                )
            
            return restrooms
            
        except Exception as e:
            logger.error(f"Error finding accessible restrooms: {str(e)}")
            raise PlacesServiceError(f"Failed to find accessible restrooms: {str(e)}")

    def find_accessible_taxi_services(
        self,
        location: Dict[str, float],
        radius: int = None,
        max_results: int = 10,
        wheelchair_accessible: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Find accessible taxi services near a location.
        
        Args:
            location: Dictionary with 'lat' and 'lng' keys
            radius: Search radius in meters (max 50000)
            max_results: Maximum number of results to return (max 20)
            wheelchair_accessible: Filter for wheelchair accessible vehicles
            
        Returns:
            List of taxi service dictionaries with accessibility information
        """
        try:
            # Search for taxi services with wheelchair accessibility
            taxis = self.find_accessible_places(
                location=location,
                place_type='taxi',
                keyword='wheelchair accessible taxi' if wheelchair_accessible else 'taxi',
                radius=radius,
                max_results=max_results,
                wheelchair_accessible=wheelchair_accessible
            )
            
            # If no dedicated taxi services found, try ride-hailing services
            if not taxis:
                taxis = self.find_accessible_places(
                    location=location,
                    place_type=None,
                    keyword='wheelchair accessible ride' if wheelchair_accessible else 'ride service',
                    radius=radius,
                    max_results=max_results
                )
            
            return taxis
            
        except Exception as e:
            logger.error(f"Error finding accessible taxi services: {str(e)}")
            raise PlacesServiceError(f"Failed to find accessible taxi services: {str(e)}")

    def find_places(
        self,
        location: Dict[str, float],
        place_type: str = None,
        keyword: str = None,
        radius: int = 5000,
        max_results: int = 20,
        **kwargs
    ) -> List[Dict[str, Any]]:
        """
        Find places of a specific type near a location.
        
        Args:
            location: Dictionary with 'lat' and 'lng' keys
            place_type: Type of place to search for (e.g., 'hospital', 'restaurant')
            keyword: Additional search term
            radius: Search radius in meters (max 50000)
            max_results: Maximum number of results to return (max 20)
            **kwargs: Additional parameters for the Places API
            
        Returns:
            List of places
        """
        try:
            # Prepare parameters
            params = {
                'location': f"{location['lat']},{location['lng']}",
                'radius': min(radius, 50000),  # Max 50km
                'key': self.api_key
            }
            
            # Add optional parameters if provided
            if place_type:
                params['type'] = place_type
            if keyword:
                params['keyword'] = keyword
            
            # Add accessibility keyword if needed
            if kwargs.get('wheelchair_accessible'):
                accessibility_keyword = 'wheelchair accessible'
                if 'keyword' in params:
                    if params['keyword']:
                        params['keyword'] = f"{params['keyword']} {accessibility_keyword}"
                    else:
                        params['keyword'] = accessibility_keyword
                else:
                    params['keyword'] = accessibility_keyword
            
            # Add any additional parameters
            params.update({k: v for k, v in kwargs.items() if k not in ['wheelchair_accessible']})
            
            # Remove None values
            params = {k: v for k, v in params.items() if v is not None}
            
            # Make the API request
            data = self._make_request('nearbysearch/json', params)
            
            # Process results
            places = []
            for place in data.get('results', [])[:max_results]:
                try:
                    # Get detailed information
                    place_details = self.get_place_details(place['place_id'])
                    if place_details:
                        places.append(place_details)
                except Exception as e:
                    logger.error(f"Error processing place {place.get('place_id')}: {str(e)}")
            
            return places
            
        except Exception as e:
            logger.error(f"Error finding places: {str(e)}", exc_info=True)
            raise PlacesServiceError(f"Failed to find places: {str(e)}")

    def find_restrooms(self, location, radius=5000, wheelchair_accessible=True):
        """
        Find restrooms near a location with optional wheelchair accessibility filter.
        
        Args:
            location: Dict with 'lat' and 'lng' keys
            radius: Search radius in meters (max 50000)
            wheelchair_accessible: Whether to filter for wheelchair accessible restrooms
            
        Returns:
            List of restroom dictionaries
        """
        try:
            # First try to find dedicated restroom facilities
            restrooms = self.find_places(
                location=location,
                place_type='restroom',
                radius=min(radius, 50000)
            )
            
            # If no dedicated restrooms found, look for other places with public restrooms
            if not restrooms:
                restrooms = self.find_places(
                    location=location,
                    keyword='public restroom',
                    radius=min(radius, 50000)
                )
            
            # Filter for wheelchair accessible if needed
            if wheelchair_accessible:
                restrooms = [r for r in restrooms if r.get('wheelchair_accessible', False)]
            
            return restrooms
            
        except Exception as e:
            logger.error(f"Error finding restrooms: {str(e)}")
            return []

    def find_taxis(self, location, radius=5000, wheelchair_accessible=True):
        """
        Find taxi services near a location with optional wheelchair accessibility filter.
        
        Args:
            location: Dict with 'lat' and 'lng' keys
            radius: Search radius in meters (max 50000)
            wheelchair_accessible: Whether to filter for wheelchair accessible taxis
            
        Returns:
            List of taxi service dictionaries
        """
        try:
            # Search for taxi services
            taxis = self.find_places(
                location=location,
                keyword='taxi',
                place_type='taxi_stand',
                radius=min(radius, 50000)
            )
            
            # Also look for ride-hailing services
            ride_services = self.find_places(
                location=location,
                keyword='ride hailing',
                radius=min(radius, 50000)
            )
            
            # Combine and deduplicate results
            all_taxis = {t['place_id']: t for t in taxis + ride_services}.values()
            
            # Filter for wheelchair accessible if needed
            if wheelchair_accessible:
                all_taxis = [t for t in all_taxis if t.get('wheelchair_accessible', False)]
            
            return list(all_taxis)
            
        except Exception as e:
            logger.error(f"Error finding taxi services: {str(e)}")
            return []

# Singleton instance
places_service = PlacesService()

# Backward compatibility
def find_accessible_places(
    location: Dict[str, float],
    keyword: str = None,
    radius: int = None,
    max_results: int = 10
) -> List[Dict[str, Any]]:
    """Legacy function for backward compatibility."""
    return places_service.find_accessible_places(
        location=location,
        keyword=keyword,
        radius=radius,
        max_results=max_results
    )

def get_place_details(place_id: str) -> Optional[Dict[str, Any]]:
    """Legacy function for backward compatibility."""
    return places_service.get_place_details(place_id)

def format_location(place: Dict[str, Any]) -> str:
    """Format place information into a readable string."""
    if not place:
        return "No place information available"
        
    lines = [
        f"**{place.get('name', 'Unnamed Place')}**",
        f"📍 {place.get('address', 'Address not available')}",
    ]
    
    if 'accessibility' in place and place['accessibility']:
        lines.append(f"♿ {place['accessibility'].get('summary', 'Accessibility information not available')}")
    
    if 'rating' in place and place['rating'] is not None:
        lines.append(f"⭐ {place['rating']}/5 ({place.get('total_ratings', 0)} ratings)")
    
    if 'opening_hours' in place and place['opening_hours']:
        lines.append("\n**Opening Hours:**")
        lines.extend(place['opening_hours'])
    
    if 'phone' in place and place['phone']:
        lines.append(f"\n📞 {place['phone']}")
    
    if 'website' in place and place['website']:
        lines.append(f"🌐 [{place['website']}]({place['website']})")
    
    return "\n".join(lines)
