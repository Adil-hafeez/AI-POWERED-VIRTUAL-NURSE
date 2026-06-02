from typing import Dict, List, Optional
import requests
from datetime import datetime
import logging

from utils.config import PLACES_API_KEY, REQUEST_TIMEOUT

# Configure logging
logger = logging.getLogger(__name__)

class EmergencyToolError(Exception):
    """Custom exception for emergency tool errors."""
    pass

def get_emergency_contacts(
    location: Optional[Dict[str, float]] = None,
    disability_type: Optional[str] = None
) -> Dict[str, any]:
    """
    Get emergency contacts based on location and disability type.
    
    Args:
        location: Optional dictionary with 'lat' and 'lng' keys
        disability_type: Optional disability type for specialized contacts
        
    Returns:
        Dictionary containing emergency contact information
    """
    try:
        # Start with default emergency contacts
        contacts = {
            "medical": "911 (or your local emergency number)",
            "police": "911 (or your local emergency number)",
            "fire": "911 (or your local emergency number)",
            "poison_control": "1-800-222-1222 (US Poison Control)",
            "crisis_text_line": "Text HOME to 741741 (US)",
            "last_updated": datetime.utcnow().isoformat()
        }
        
        # Add disability-specific contacts
        if disability_type:
            contacts.update(_get_disability_specific_contacts(disability_type))
        
        # Add location-specific emergency services if available
        if location:
            try:
                local_services = _get_local_emergency_services(location)
                contacts.update({"local_services": local_services})
            except Exception as e:
                logger.warning(f"Could not fetch local emergency services: {str(e)}")
        
        return contacts
        
    except Exception as e:
        logger.error(f"Error in get_emergency_contacts: {str(e)}")
        raise EmergencyToolError("Failed to retrieve emergency contacts")

def _get_disability_specific_contacts(disability_type: str) -> Dict[str, str]:
    """Get contacts specific to a disability type."""
    disability_contacts = {
        "Visual impairment": {
            "emergency_relay": "711 (Telecommunications Relay Service)",
            "support_hotline": "1-800-232-5463 (American Foundation for the Blind)"
        },
        "Hearing impairment": {
            "emergency_sms": "911 (where available, or your local emergency SMS number)",
            "video_relay": "1-877-709-5797 (Sorenson Video Relay Service)",
            "support_hotline": "1-800-526-9105 (National Association of the Deaf)"
        },
        "Mobility impairment": {
            "ada_hotline": "1-800-949-4232 (ADA National Network)",
            "support_hotline": "1-800-949-4232"
        },
        "Speech impairment": {
            "emergency_relay": "711 (Telecommunications Relay Service)",
            "support_hotline": "1-800-621-3141 (American Speech-Language-Hearing Association)"
        },
        "default": {
            "support_hotline": "1-800-950-NAMI (6264) (National Alliance on Mental Illness)"
        }
    }
    
    return disability_contacts.get(disability_type, disability_contacts["default"])

def _get_local_emergency_services(location: Dict[str, float]) -> Dict[str, any]:
    """Fetch local emergency services based on location."""
    if not all(key in location for key in ('lat', 'lng')):
        return {}
    
    base_url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
    
    # Search for hospitals and police stations
    services = {}
    
    # Find hospitals
    hospital_params = {
        'location': f"{location['lat']},{location['lng']}",
        'radius': 10000,  # 10km radius
        'type': 'hospital',
        'key': PLACES_API_KEY
    }
    
    try:
        response = requests.get(
            base_url, 
            params=hospital_params,
            timeout=REQUEST_TIMEOUT
        )
        response.raise_for_status()
        
        hospitals = []
        for place in response.json().get('results', [])[:3]:  # Get top 3
            hospitals.append({
                'name': place.get('name', 'Hospital'),
                'address': place.get('vicinity', 'Address not available'),
                'rating': place.get('rating', 'Not rated'),
                'open_now': place.get('opening_hours', {}).get('open_now', None)
            })
        
        services['hospitals'] = hospitals
    except Exception as e:
        logger.warning(f"Could not fetch hospitals: {str(e)}")
    
    return services

def format_emergency_contacts(contacts: Dict[str, any]) -> str:
    """Format emergency contacts into a user-friendly string."""
    if not contacts:
        return "No emergency contacts available."
    
    formatted = ["🆘 **Emergency Contacts**"]
    
    # Add main emergency numbers
    if 'medical' in contacts:
        formatted.append(f"🚑 **Medical Emergency**: {contacts['medical']}")
    if 'police' in contacts:
        formatted.append(f"👮 **Police**: {contacts['police']}")
    if 'fire' in contacts:
        formatted.append(f"🚒 **Fire Department**: {contacts['fire']}")
    
    # Add disability-specific contacts
    formatted.append("\n**Specialized Support**")
    for key, value in contacts.items():
        if key not in ['medical', 'police', 'fire', 'last_updated', 'local_services']:
            formatted.append(f"• {key.replace('_', ' ').title()}: {value}")
    
    # Add local services if available
    if 'local_services' in contacts and contacts['local_services'].get('hospitals'):
        formatted.append("\n🏥 **Nearby Hospitals**")
        for i, hospital in enumerate(contacts['local_services']['hospitals'], 1):
            status = "✅ Open" if hospital.get('open_now') else "❌ Closed"
            formatted.append(
                f"{i}. {hospital['name']}\n"
                f"   📍 {hospital['address']}\n"
                f"   ⭐ {hospital['rating']} • {status}"
            )
    
    formatted.append(f"\n_Last updated: {contacts.get('last_updated', 'Unknown')}_")
    
    return "\n".join(formatted)
