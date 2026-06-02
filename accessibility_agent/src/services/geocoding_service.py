import os
import requests
from typing import Dict, Optional, Any
import logging
from urllib.parse import urlencode

from utils.config import GEOCODING_API_KEY, REQUEST_TIMEOUT, SERVICES

logger = logging.getLogger(__name__)

class GeocodingError(Exception):
    """Custom exception for geocoding errors."""
    pass

def geocode_address(address: str) -> Optional[Dict[str, Any]]:
    """
    Convert a human-readable address to latitude and longitude using Google Maps Geocoding API.
    
    Args:
        address: Human-readable address (e.g., '1600 Amphitheatre Parkway, Mountain View, CA')
        
    Returns:
        Dictionary with 'lat', 'lng', and 'formatted_address' if successful, None otherwise
    """
    if not SERVICES.get('geocoding'):
        logger.error("Geocoding service is not configured")
        return None
        
    if not address or not address.strip():
        logger.warning("Empty address provided for geocoding")
        return None
    
    base_url = "https://maps.googleapis.com/maps/api/geocode/json"
    
    params = {
        'address': address,
        'key': GEOCODING_API_KEY,
        'region': 'in'  # Optional: bias results to India
    }
    
    try:
        response = requests.get(base_url, params=params, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        data = response.json()
        
        if data.get('status') != 'OK' or not data.get('results'):
            logger.warning(f"Geocoding failed for address: {address}")
            logger.debug(f"API Response: {data}")
            return None
            
        result = data['results'][0]
        location = result['geometry']['location']
        
        return {
            'lat': location['lat'],
            'lng': location['lng'],
            'formatted_address': result.get('formatted_address', address),
            'place_id': result.get('place_id')
        }
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Request error in geocode_address: {str(e)}")
        raise GeocodingError(f"Failed to connect to geocoding service: {str(e)}")
    except (KeyError, ValueError) as e:
        logger.error(f"Error parsing geocoding response: {str(e)}")
        raise GeocodingError("Invalid response from geocoding service")

def reverse_geocode(lat: float, lng: float) -> Optional[Dict[str, Any]]:
    """
    Convert latitude and longitude to a human-readable address using Google Maps Reverse Geocoding API.
    
    Args:
        lat: Latitude
        lng: Longitude
        
    Returns:
        Dictionary with address components if successful, None otherwise
    """
    if not SERVICES.get('geocoding'):
        logger.error("Geocoding service is not configured")
        return None
        
    base_url = "https://maps.googleapis.com/maps/api/geocode/json"
    
    params = {
        'latlng': f"{lat},{lng}",
        'key': GEOCODING_API_KEY,
        'result_type': 'street_address|premise|point_of_interest|establishment'
    }
    
    try:
        response = requests.get(base_url, params=params, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        data = response.json()
        
        if data.get('status') != 'OK' or not data.get('results'):
            logger.warning(f"Reverse geocoding failed for coordinates: {lat}, {lng}")
            logger.debug(f"API Response: {data}")
            return None
            
        result = data['results'][0]
        
        # Extract address components
        address_components = {}
        for component in result.get('address_components', []):
            for component_type in component.get('types', []):
                address_components[component_type] = component.get('long_name')
        
        return {
            'formatted_address': result.get('formatted_address', ''),
            'address_components': address_components,
            'place_id': result.get('place_id')
        }
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Request error in reverse_geocode: {str(e)}")
        raise GeocodingError(f"Failed to connect to reverse geocoding service: {str(e)}")
    except (KeyError, ValueError) as e:
        logger.error(f"Error parsing reverse geocoding response: {str(e)}")
        raise GeocodingError("Invalid response from reverse geocoding service")

def get_current_location() -> Optional[Dict[str, float]]:
    """
    Get the current location using the browser's geolocation API.
    Note: This function is a placeholder and should be called from the frontend.
    The actual geolocation should be handled in the frontend JavaScript.
    """
    return None  # This should be overridden by frontend JavaScript
