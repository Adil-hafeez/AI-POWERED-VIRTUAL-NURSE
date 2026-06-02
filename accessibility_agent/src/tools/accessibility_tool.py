from typing import Dict, List, Optional, Any
import logging
from functools import lru_cache
from datetime import datetime, timedelta
import json

from services.gemini_service import query_gemini
from services.places_service import find_accessible_places, format_location
from utils.config import CACHE_TTL

# Configure logging
logger = logging.getLogger(__name__)

class AccessibilityToolError(Exception):
    """Custom exception for accessibility tool errors."""
    pass

def get_access_suggestions(
    location: Dict[str, float],
    disability_type: str,
    radius: Optional[int] = None,
    max_places: int = 5
) -> Dict[str, Any]:
    """
    Get accessibility suggestions based on location and disability type.
    
    Args:
        location: Dictionary with 'lat' and 'lng' keys
        disability_type: Type of disability (e.g., 'visual impairment')
        radius: Search radius in meters (optional)
        max_places: Maximum number of places to return
        
    Returns:
        Dictionary containing recommendations and places
    """
    try:
        # Validate inputs
        if not all(key in location for key in ('lat', 'lng')):
            raise ValueError("Location must contain 'lat' and 'lng' keys")
            
        if not disability_type or not isinstance(disability_type, str):
            raise ValueError("disability_type must be a non-empty string")
        
        # Get recommendations from Gemini
        recommendations = _get_recommendations(location, disability_type)
        
        # Find accessible places
        places = _find_relevant_places(location, disability_type, radius, max_places)
        
        return {
            "recommendations": recommendations,
            "places": places,
            "last_updated": datetime.utcnow().isoformat(),
            "disability_type": disability_type,
            "location": location
        }
        
    except Exception as e:
        logger.error(f"Error in get_access_suggestions: {str(e)}", exc_info=True)
        raise AccessibilityToolError(f"Failed to get accessibility suggestions: {str(e)}")

@lru_cache(maxsize=100)
def _get_recommendations(location: Dict[str, float], disability_type: str) -> str:
    """
    Get AI-powered recommendations for the user's location and disability.
    
    This function is cached to avoid repeated API calls for the same inputs.
    """
    try:
        prompt = (
            f"Provide accessibility recommendations for a person with {disability_type} "
            f"near latitude {location['lat']}, longitude {location['lng']}. "
            "Include:"
            "1. General accessibility tips"
            "2. Transportation options"
            "3. Local resources"
            "4. Emergency preparedness"
            "Format the response in clear, concise markdown with proper headings."
        )
        
        response = query_gemini(prompt)
        return response.get('text', 'No recommendations available at this time.')
        
    except Exception as e:
        logger.error(f"Error getting AI recommendations: {str(e)}")
        return "Unable to generate recommendations at this time. Please try again later."

def _find_relevant_places(
    location: Dict[str, float],
    disability_type: str,
    radius: Optional[int] = None,
    max_results: int = 5
) -> List[Dict[str, Any]]:
    """
    Find relevant accessible places based on disability type.
    
    Returns a list of formatted place information.
    """
    try:
        # Map disability types to relevant place types and keywords
        place_queries = _get_place_queries_for_disability(disability_type)
        
        all_places = []
        
        # Search for each relevant place type
        for query in place_queries:
            if len(all_places) >= max_results:
                break
                
            try:
                places = find_accessible_places(
                    location=location,
                    keyword=query,
                    radius=radius,
                    max_results=max_results - len(all_places)
                )
                
                # Format and add places to results
                for place in places:
                    if len(all_places) >= max_results:
                        break
                    all_places.append({
                        'name': place.get('name', 'Unnamed Location'),
                        'address': place.get('formatted_address', 'Address not available'),
                        'type': query,
                        'accessibility_info': _extract_accessibility_info(place, disability_type),
                        'rating': place.get('rating', 'Not rated'),
                        'user_ratings_total': place.get('user_ratings_total', 0)
                    })
                        
            except Exception as e:
                logger.warning(f"Error finding places for query '{query}': {str(e)}")
                continue
        
        return all_places
        
    except Exception as e:
        logger.error(f"Error in _find_relevant_places: {str(e)}")
        return []

def _get_place_queries_for_disability(disability_type: str) -> List[str]:
    """Get relevant place search queries based on disability type."""
    disability_queries = {
        "visual impairment": [
            "talking crosswalks",
            "accessible pedestrian signals",
            "orientation and mobility training",
            "assistive technology"
        ],
        "hearing impairment": [
            "sign language interpreters",
            "closed captioning services",
            "hearing loop systems",
            "deaf community center"
        ],
        "mobility impairment": [
            "wheelchair accessible",
            "handicap parking",
            "mobility equipment rental",
            "accessible public transportation"
        ],
        "speech impairment": [
            "AAC devices",
            "speech therapy",
            "communication access real-time translation",
            "disability support services"
        ]
    }
    
    # Default to general accessibility if disability type not found
    return disability_queries.get(
        disability_type.lower(),
        ["accessible services", "disability support", "accessibility resources"]
    )

def _extract_accessibility_info(place: Dict[str, Any], disability_type: str) -> Dict[str, Any]:
    """Extract relevant accessibility information from place details."""
    accessibility = {}
    
    # General accessibility features
    if place.get('wheelchair_accessible_entrance'):
        accessibility['wheelchair_accessible'] = True
    
    # Disability-specific features
    disability_type = disability_type.lower()
    if 'visual' in disability_type:
        accessibility['features'] = [
            'Braille signage' if place.get('has_braille_signage', False) else None,
            'Audio description' if place.get('has_audio_description', False) else None
        ]
    elif 'hearing' in disability_type:
        accessibility['features'] = [
            'Hearing loop' if place.get('has_hearing_loop', False) else None,
            'Sign language staff' if place.get('has_sign_language_staff', False) else None
        ]
    
    # Clean up None values
    if 'features' in accessibility:
        accessibility['features'] = [f for f in accessibility['features'] if f is not None]
    
    return accessibility

def format_suggestions(suggestions: Dict[str, Any]) -> str:
    """Format suggestions into a user-friendly string."""
    if not suggestions:
        return "No suggestions available."
    
    formatted = ["## Accessibility Recommendations\n"]
    
    # Add recommendations
    if 'recommendations' in suggestions:
        formatted.append(suggestions['recommendations'])
    
    # Add places
    if 'places' in suggestions and suggestions['places']:
        formatted.append("\n## Accessible Places Nearby\n")
        for i, place in enumerate(suggestions['places'], 1):
            formatted.append(
                f"### {i}. {place.get('name', 'Unnamed Location')}\n"
                f"📍 **Address**: {place.get('address', 'Not available')}\n"
            )
            
            # Add accessibility features if available
            if place.get('accessibility_info'):
                features = place['accessibility_info'].get('features', [])
                if features:
                    formatted.append("♿ **Accessibility Features**:\n")
                    for feature in features:
                        formatted.append(f"   • {feature}\n")
            
            # Add rating if available
            if 'rating' in place and place['rating'] != 'Not rated':
                formatted.append(f"⭐ **Rating**: {place['rating']} ({place.get('user_ratings_total', 0)} reviews)\n")
    
    # Add last updated timestamp
    formatted.append(f"\n_Last updated: {suggestions.get('last_updated', 'Unknown')}_")
    
    return "\n".join([line for line in formatted if line is not None])
