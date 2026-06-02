import os
from typing import Optional
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class ConfigError(Exception):
    """Raised when a required configuration is missing."""
    pass

def get_env_variable(var_name: str, default: Optional[str] = None, required: bool = True) -> Optional[str]:
    """
    Get environment variable.
    
    Args:
        var_name: Name of the environment variable
        default: Default value if not found
        required: If True, raises ConfigError if variable not found and no default provided
        
    Returns:
        The environment variable value or default
        
    Raises:
        ConfigError: If the variable is required and not found
    """
    value = os.getenv(var_name, default)
    if value is None and required and default is None:
        raise ConfigError(f"Required environment variable {var_name} is not set")
    return value

# API Configuration
GEMINI_API_KEY = get_env_variable("GEMINI_API_KEY")
GOOGLE_CLOUD_PROJECT = get_env_variable("GOOGLE_CLOUD_PROJECT")
PLACES_API_KEY = get_env_variable("PLACES_API_KEY")
GEOCODING_API_KEY = get_env_variable("GEOCODING_API_KEY")
MAPS_API_KEY = get_env_variable("MAPS_API_KEY")

# Optional Services
SPEECH_TO_TEXT_KEY = get_env_variable("SPEECH_TO_TEXT_KEY", required=False)
TEXT_TO_SPEECH_KEY = get_env_variable("TEXT_TO_SPEECH_KEY", required=False)
FIRESTORE_CREDENTIALS = get_env_variable("FIRESTORE_CREDENTIALS", required=False)

# Application Settings
DEFAULT_RADIUS = 5000  # 5km radius for places search
MAX_RETRIES = 3
REQUEST_TIMEOUT = 10  # seconds
DEFAULT_LANGUAGE = get_env_variable("DEFAULT_LANGUAGE", "en-US")

# Service Availability
SERVICES = {
    'geocoding': bool(GEOCODING_API_KEY),
    'places': bool(PLACES_API_KEY),
    'maps': bool(MAPS_API_KEY),
    'speech_to_text': bool(SPEECH_TO_TEXT_KEY),
    'text_to_speech': bool(TEXT_TO_SPEECH_KEY),
    'firestore': bool(FIRESTORE_CREDENTIALS and os.path.exists(FIRESTORE_CREDENTIALS))
}

# Speech Configuration
SPEECH_CONFIG = {
    "language_code": "en-US",
    "voice_name": "en-US-Wavenet-D",
    "audio_encoding": "MP3"
}

# Cache Configuration
CACHE_TTL = 3600  # 1 hour in seconds
