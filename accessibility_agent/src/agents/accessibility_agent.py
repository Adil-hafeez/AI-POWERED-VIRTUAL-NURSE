import logging
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
from functools import lru_cache

from models.user_profile import UserProfile
from tools.accessibility_tool import get_access_suggestions
from tools.emergency_tool import get_emergency_contacts

logger = logging.getLogger(__name__)

class AccessibilityAgentError(Exception):
    """Custom exception for accessibility agent errors."""
    pass

class AccessibilityAgent:
    """Agent that provides accessibility assistance based on user profile and location."""
    
    def __init__(self, user_id: str):
        """Initialize the accessibility agent with a user ID."""
        self.user_id = user_id
        self.user_profile = None
        self.last_updated = None
        self._load_user_profile()
    
    def _load_user_profile(self):
        """Load or create the user profile."""
        try:
            self.user_profile = UserProfile.get_or_create(self.user_id)
            logger.info(f"Loaded profile for user: {self.user_id}")
        except Exception as e:
            logger.error(f"Failed to load user profile: {str(e)}")
            raise AccessibilityAgentError("Unable to load user profile. Please try again later.")
    
    def update_user_profile(self, **updates):
        """Update user profile with provided fields."""
        if not updates:
            return
            
        try:
            for key, value in updates.items():
                if hasattr(self.user_profile, key):
                    setattr(self.user_profile, key, value)
            
            self.user_profile.save()
            logger.info(f"Updated profile for user: {self.user_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to update user profile: {str(e)}")
            return False
    
    def get_accessibility_suggestions(self, force_refresh: bool = False) -> Dict[str, Any]:
        """Get accessibility suggestions for the user's current context."""
        if not self.user_profile or not self.user_profile.location:
            return {
                "status": "error",
                "message": "Location information is required to provide accessibility suggestions.",
                "suggestions": ["Please set your location to receive personalized accessibility suggestions."],
                "places": []
            }
        
        try:
            suggestions = get_access_suggestions(
                disability_type=self.user_profile.disability_type,
                location=self.user_profile.location,
                force_refresh=force_refresh
            )
            
            if not suggestions or 'suggestions' not in suggestions:
                return self._get_fallback_suggestions()
                
            return {
                "status": "success",
                "message": "Here are your personalized accessibility suggestions:",
                **suggestions
            }
            
        except Exception as e:
            logger.error(f"Error getting accessibility suggestions: {str(e)}")
            return self._get_fallback_suggestions()
    
    def _get_fallback_suggestions(self) -> Dict[str, Any]:
        """Return fallback suggestions when the main service fails."""
        fallback = {
            "status": "warning",
            "message": "We're having trouble loading personalized suggestions. Here are some general tips:",
            "suggestions": [
                "Check if the location services are enabled on your device.",
                "Verify your internet connection and try again.",
                "Contact the venue or location in advance to confirm accessibility options.",
                "Consider bringing any assistive devices you might need."
            ],
            "places": []
        }
        
        # Add disability-specific fallback suggestions
        if hasattr(self.user_profile, 'disability_type'):
            disability = self.user_profile.disability_type.lower()
            if 'visual' in disability:
                fallback["suggestions"].extend([
                    "Use screen reader software if available.",
                    "Ask for assistance from staff if needed.",
                    "Familiarize yourself with the layout in advance if possible."
                ])
            elif 'hearing' in disability:
                fallback["suggestions"].extend([
                    "Look for assistive listening devices if available.",
                    "Position yourself where you can see speakers or interpreters.",
                    "Consider bringing a notepad for communication if needed."
                ])
            elif 'mobility' in disability:
                fallback["suggestions"].extend([
                    "Check for accessible entrances and restrooms.",
                    "Plan your route to avoid stairs or uneven surfaces.",
                    "Allow extra time to navigate the area."
                ])
        
        return fallback
    
    def get_emergency_contacts(self) -> Dict[str, Any]:
        """Get emergency contacts for the user's location."""
        try:
            if not self.user_profile or not self.user_profile.location:
                return {
                    "status": "error",
                    "message": "Location information is required to provide local emergency contacts.",
                    "contacts": []
                }
            
            contacts = get_emergency_contacts(self.user_profile.location)
            
            if not contacts or 'contacts' not in contacts:
                return self._get_fallback_contacts()
                
            return {
                "status": "success",
                "message": "Here are emergency contacts for your area:",
                "contacts": contacts['contacts']
            }
            
        except Exception as e:
            logger.error(f"Error getting emergency contacts: {str(e)}")
            return self._get_fallback_contacts()
    
    def _get_fallback_contacts(self) -> Dict[str, Any]:
        """Return fallback emergency contacts when the main service fails."""
        return {
            "status": "warning",
            "message": "We're having trouble loading local emergency contacts. Here are some universal numbers:",
            "contacts": [
                {"name": "Emergency Services", "number": "112 or 911", "description": "General emergency number"},
                {"name": "Local Police", "number": "911 (or local equivalent)", "description": "For immediate police assistance"},
                {"name": "Medical Emergency", "number": "911 (or local equivalent)", "description": "For medical emergencies"},
                {"name": "Poison Control", "number": "1-800-222-1222 (US)", "description": "For poison-related emergencies"}
            ]
        }
    
    def assist(self, force_refresh: bool = False) -> Dict[str, Any]:
        """
        Provide comprehensive accessibility assistance.
        
        Args:
            force_refresh: If True, forces a refresh of cached data
            
        Returns:
            Dict containing user profile, suggestions, and emergency contacts
        """
        try:
            # Update timestamp
            self.last_updated = datetime.utcnow()
            
            # Get suggestions and emergency contacts
            suggestions = self.get_accessibility_suggestions(force_refresh)
            emergency = self.get_emergency_contacts()
            
            return {
                "status": "success",
                "user": self.user_profile.to_dict() if self.user_profile else {},
                "suggestions": suggestions,
                "emergency": emergency,
                "timestamp": self.last_updated.isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error in assist: {str(e)}", exc_info=True)
            return {
                "status": "error",
                "message": "We encountered an error while processing your request.",
                "details": str(e),
                "suggestions": self._get_fallback_suggestions(),
                "emergency": self._get_fallback_contacts(),
                "timestamp": datetime.utcnow().isoformat()
            }
