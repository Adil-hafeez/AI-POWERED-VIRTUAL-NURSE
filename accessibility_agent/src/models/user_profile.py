class UserProfile:
    def __init__(self, user_id, name, disability_type, preferences=None, location=None):
        self.user_id = user_id
        self.name = name
        self.disability_type = disability_type
        self.preferences = preferences or {}
        self.location = location or {}

    def to_dict(self):
        return {
            "user_id": self.user_id,
            "name": self.name,
            "disability_type": self.disability_type,
            "preferences": self.preferences,
            "location": self.location
        }
        
    def update_location(self, latitude, longitude, address=None):
        """Update the user's location information.
        
        Args:
            latitude (float): The latitude of the location
            longitude (float): The longitude of the location
            address (str, optional): A human-readable address
        """
        self.location = {
            'lat': float(latitude),
            'lng': float(longitude)
        }
        if address:
            self.location['address'] = address
            
    def get_location(self):
        """Get the user's current location."""
        return self.location.copy() if self.location else None
