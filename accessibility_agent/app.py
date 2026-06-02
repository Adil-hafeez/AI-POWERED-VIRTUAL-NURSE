import streamlit as st
import os
import requests
from dotenv import load_dotenv
import logging
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderTimedOut, GeocoderServiceError
import pandas as pd
import folium
from streamlit_folium import folium_static
import pyttsx3
from gtts import gTTS
import base64
from io import BytesIO

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Set page config
st.set_page_config(
    page_title="♿ Accessibility Assistant",
    page_icon="♿",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Initialize session state
if 'location' not in st.session_state:
    st.session_state.location = None
if 'places' not in st.session_state:
    st.session_state.places = []
if 'selected_place' not in st.session_state:
    st.session_state.selected_place = None
if 'search_type' not in st.session_state:
    st.session_state.search_type = 'hospital'  # Default search type
if 'text_to_speech' not in st.session_state:
    st.session_state.text_to_speech = False
if 'high_contrast' not in st.session_state:
    st.session_state.high_contrast = False

# Google Places API configuration
PLACES_API_KEY = os.getenv('PLACES_API_KEY')
GEOCODING_API_KEY = os.getenv('GEOCODING_API_KEY')
DEFAULT_RADIUS = int(os.getenv('DEFAULT_RADIUS', 5000))

class AccessibilityManager:
    """Handles accessibility features like text-to-speech and high contrast mode."""
    
    @staticmethod
    def text_to_speech(text, lang='en'):
        """Convert text to speech and return audio data."""
        try:
            tts = gTTS(text=text, lang=lang, slow=False)
            audio_bytes = BytesIO()
            tts.write_to_fp(audio_bytes)
            audio_bytes.seek(0)
            return base64.b64encode(audio_bytes.read()).decode('utf-8')
        except Exception as e:
            logger.error(f"Error in text-to-speech: {str(e)}")
            return None
    
    @staticmethod
    def create_audio_player(audio_data):
        """Create HTML audio player with the given audio data."""
        return f"""
        <audio controls autoplay>
            <source src="data:audio/mp3;base64,{audio_data}" type="audio/mp3">
            Your browser does not support the audio element.
        </audio>
        """

def geocode_address(address):
    """Convert address to coordinates using Geocoding API."""
    try:
        geolocator = Nominatim(user_agent="accessibility_assistant")
        location = geolocator.geocode(address)
        if location:
            return {
                'lat': location.latitude,
                'lng': location.longitude,
                'address': location.address
            }
        return None
    except (GeocoderTimedOut, GeocoderServiceError) as e:
        logger.error(f"Geocoding error: {str(e)}")
        return None

def find_nearby_places(location, place_type, radius=DEFAULT_RADIUS):
    """Find nearby places using Google Places API."""
    try:
        # Import the PlacesService class
        from src.services.places_service import PlacesService
        
        # Initialize service with API key
        service = PlacesService(PLACES_API_KEY)
        
        # Debug logging
        logger.info(f"Searching for {place_type} near {location}")
        logger.info(f"Using API key: {PLACES_API_KEY[:10] if PLACES_API_KEY else 'None'}...")
        
        # Use the service to find places
        places = service.find_accessible_places(
            location=location,
            place_type=place_type,
            radius=radius,
            max_results=20
        )
        
        if places:
            logger.info(f"Found {len(places)} places")
            return places
        else:
            logger.warning("No places found")
            return []
            
    except Exception as e:
        logger.error(f"Error finding nearby places: {str(e)}")
        return []

def create_map(locations, center_lat=None, center_lng=None, zoom=12):
    """Create a Folium map with markers for each location."""
    if not locations:
        return None
        
    # Use first location as center if not specified
    if center_lat is None or center_lng is None:
        center_lat = locations[0]['lat']
        center_lng = locations[0]['lng']
    
    m = folium.Map(
        location=[center_lat, center_lng],
        zoom_start=zoom,
        tiles='OpenStreetMap',
        control_scale=True
    )
    
    # Add markers for each location
    for loc in locations:
        popup = folium.Popup(loc.get('name', 'Location'), max_width=300)
        folium.Marker(
            [loc['lat'], loc['lng']],
            popup=popup,
            tooltip=loc.get('name', 'Location'),
            icon=folium.Icon(color='blue', icon='info-sign')
        ).add_to(m)
    
    return m

def display_place_details(place):
    """Display detailed information about a place with accessibility features."""
    # Generate speech for screen readers
    place_name = place.get('name', 'Unknown Place')
    place_address = place.get('vicinity', 'Address not available')
    rating = place.get('rating')
    rating_text = f"Rated {rating} out of 5" if rating else "No rating available"
    
    # Create accessible content
    accessible_content = f"{place_name}. {place_address}. {rating_text}."
    
    # Generate speech for the content
    if st.session_state.get('text_to_speech', False):
        audio_data = AccessibilityManager.text_to_speech(accessible_content)
        if audio_data:
            st.markdown(AccessibilityManager.create_audio_player(audio_data), unsafe_allow_html=True)
    
    # Apply high contrast mode if enabled
    if st.session_state.get('high_contrast', False):
        st.markdown("""
        <style>
            .main .block-container {
                background-color: #000 !important;
                color: #fff !important;
            }
            .stButton>button {
                background-color: #ffff00 !important;
                color: #000 !important;
                border: 2px solid #fff !important;
            }
            .stTextInput>div>div>input {
                background-color: #000 !important;
                color: #fff !important;
                border: 1px solid #fff !important;
            }
            .stSelectbox>div>div>div>div {
                background-color: #000 !important;
                color: #fff !important;
            }
            .stRadio>div>label>div {
                color: #fff !important;
            }
        </style>
        """, unsafe_allow_html=True)

    # Main content with proper ARIA labels
    st.subheader(place_name, help=accessible_content)

    # Basic info with semantic HTML
    col1, col2 = st.columns([1, 2])
    with col1:
        if 'photos' in place and place['photos'] and len(place['photos']) > 0:
            photo_ref = place['photos'][0].get('photo_reference')
            if photo_ref:
                image_url = f"https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference={photo_ref}&key={PLACES_API_KEY}"
                st.markdown(f'<img src="{image_url}" alt="Image of {place_name}" style="max-width: 100%; height: auto; border: 2px solid #ddd; border-radius: 4px;">', 
                          unsafe_allow_html=True)
    
    with col2:
        # Address with semantic HTML
        st.markdown(f"""
        <div role="text" aria-label="Address">
            <h3>📍 Address</h3>
            <p>{place.get('vicinity', 'N/A')}</p>
        </div>
        """, unsafe_allow_html=True)
        
        # Rating with semantic HTML
        if rating:
            st.markdown(f"""
            <div role="status" aria-label="Rating">
                <h3>⭐ Rating</h3>
                <p>{rating} (based on {place.get('user_ratings_total', 0)} reviews)</p>
            </div>
            """, unsafe_allow_html=True)
        
        # Accessibility features section with ARIA attributes
        st.markdown("### ♿ Accessibility Features")
        
        # Check for accessibility features
        accessibility_features = []
        
        # Wheelchair accessibility
        if place.get('wheelchair_accessible_entrance'):
            accessibility_features.append("Wheelchair accessible entrance")
        
        # Braille signage (if available in place details)
        if place.get('has_braille_signage', False):
            accessibility_features.append("Braille signage available")
        
        # Hearing loop (if available in place details)
        if place.get('has_hearing_loop', False):
            accessibility_features.append("Hearing loop available")
        
        # Display accessibility features
        if accessibility_features:
            for feature in accessibility_features:
                st.markdown(f"- ✅ {feature}")
        else:
            st.markdown("No specific accessibility information available.")
        
        # Add a button to read the details aloud
        if st.button("🔊 Read details aloud", key=f"read_aloud_{place.get('place_id', '')}"):
            audio_data = AccessibilityManager.text_to_speech(accessible_content)
            if audio_data:
                st.markdown(AccessibilityManager.create_audio_player(audio_data), unsafe_allow_html=True)
        
        # Show place on map with better accessibility
        if 'geometry' in place and 'location' in place['geometry']:
            lat = place['geometry']['location']['lat']
            lng = place['geometry']['location']['lng']
            
            # Create a map for the place with accessible controls
            st.markdown("### 🗺️ Location")
            m = folium.Map(
                location=[lat, lng],
                zoom_start=15,
                tiles='cartodbpositron',  # Better contrast
                control_scale=True
            )
            
            # Add marker with accessible popup
            popup = folium.Popup(f"<h3>{place_name}</h3><p>{place_address}</p>", max_width=300)
            folium.Marker(
                [lat, lng],
                popup=popup,
                tooltip=place_name,
                icon=folium.Icon(color='red', icon='info-sign')
            ).add_to(m)
            
            # Add keyboard navigation instructions
            st.markdown("""
            <div role="note" style="font-size: 0.8em; margin-bottom: 1em;">
                <p>Map controls: Use arrow keys to pan, + and - to zoom in/out</p>
            </div>
            """, unsafe_allow_html=True)
            
            folium_static(m, width=600, height=300)
            
            # Add a link to open in Google Maps with accessibility features
            maps_url = f"https://www.google.com/maps/search/?api=1&query={lat},{lng}&basemap=accessible"
            st.markdown(f"""
            <a href="{maps_url}" target="_blank" 
               aria-label="Open {place_name} in Google Maps with accessibility features"
               style="display: inline-block; margin-top: 1em; padding: 0.5em 1em; background: #4285F4; color: white; text-decoration: none; border-radius: 4px;">
               🗺️ Open in Google Maps
            </a>
            """, unsafe_allow_html=True)

def main():
    # Add accessibility controls to the sidebar
    with st.sidebar:
        st.title("♿ Accessibility")
        
        # Text-to-speech toggle
        text_to_speech = st.toggle(
            "Enable Text-to-Speech",
            value=st.session_state.get('text_to_speech', False),
            key="text_to_speech_toggle",
            help="Hear the content read aloud"
        )
        st.session_state.text_to_speech = text_to_speech
        
        # High contrast mode
        high_contrast = st.toggle(
            "High Contrast Mode",
            value=st.session_state.get('high_contrast', False),
            key="high_contrast_toggle",
            help="Enhance contrast for better visibility"
        )
        st.session_state.high_contrast = high_contrast
        
        # Keyboard shortcuts help
        with st.expander("Keyboard Shortcuts"):
            st.markdown("""
            - **Tab**: Navigate between interactive elements
            - **Space/Enter**: Activate buttons and links
            - **Arrow keys**: Scroll through content
            - **Ctrl + /**: Show all keyboard shortcuts
            - **Esc**: Close dialogs and menus
            """)
    
    st.title("♿ Accessibility Assistant")
    st.write("Find accessible places near any address")
    
    # Removed the skip link for main content as per user request
    
    # Initialize search type in session state if not exists
    if 'search_type' not in st.session_state:
        st.session_state.search_type = 'hospital'  # Default value
    
    # Search form
    with st.form("search_form"):
        st.subheader("Search for Places")
        
        # Address input
        address = st.text_input(
            "Enter an address (e.g., 123 Main St, City, Country)",
            key="address_input",
            placeholder="E.g., 123 Main St, New York, NY"
        )
        
        # Search options
        col1, col2 = st.columns(2)
        with col1:
            # Define search types with proper display names, Braille, and API values
            SEARCH_TYPES = [
                {"display": "Hospitals", "braille": "⠓⠕⠎⠏⠊⠞⠁⠇⠎", "value": "hospital"},
                {"display": "Pharmacies", "braille": "⠏⠓⠁⠗⠍⠁⠉⠽", "value": "pharmacy"},
                {"display": "Shopping", "braille": "⠎⠓⠕⠏⠏⠊⠝⠛", "value": "shopping_mall"},
                {"display": "Restaurants", "braille": "⠗⠑⠎⠞⠁⠥⠗⠁⠝⠞⠎", "value": "restaurant"},
                {"display": "Hotels", "braille": "⠓⠕⠞⠑⠇⠎", "value": "hotel"},
                {"display": "Attractions", "braille": "⠁⠞⠞⠗⠁⠉⠞⠊⠕⠝⠎", "value": "tourist_attraction"}
            ]
            
            # Create display options with Braille
            display_options = [f"{t['braille']} {t['display']}" for t in SEARCH_TYPES]
            
            # Get selected display option
            selected_display = st.selectbox(
                "What are you looking for?",
                options=display_options,
                index=0,
                key="search_type_display"
            )
            
            # Get the corresponding API value
            selected_type = next((t for t in SEARCH_TYPES if f"{t['braille']} {t['display']}" == selected_display), SEARCH_TYPES[0])
            search_type = selected_type["value"]
            st.session_state.search_type = search_type
            
            # Show selected option with visual feedback
            selected_option = next(t for t in SEARCH_TYPES if t["value"] == search_type)
            st.markdown(
                f"<div style='margin-top: -10px; margin-bottom: 15px; padding: 8px; background-color: #e8f5e9; border-radius: 4px;'>"
                f"<span style='font-size: 1.2em;'>{selected_option['braille']}</span> "
                f"<span style='color: #2e7d32; font-weight: bold;'>{selected_option['display']}</span> selected"
                "</div>",
                unsafe_allow_html=True
            )
            
            # Impairment needs
            impairment_type = st.radio(
                "Accessibility Needs",
                ["Wheelchair Access", "Visual Impairment", "Hearing Impairment", "Mobility Assistance"],
                key="impairment_type"
            )
            
        with col2:
            st.markdown("**Required Features:**")
            if impairment_type == "Wheelchair Access":
                wheelchair_ramp = st.checkbox("Wheelchair Ramp", value=True)
                wide_entrance = st.checkbox("Wide Entrance", value=True)
                accessible_restroom = st.checkbox("Accessible Restroom", value=True)
            elif impairment_type == "Visual Impairment":
                braille_signage = st.checkbox("Braille Signage", value=True)
                audio_guidance = st.checkbox("Audio Guidance", value=True)
                guide_dogs = st.checkbox("Guide Dogs Allowed", value=True)
            elif impairment_type == "Hearing Impairment":
                hearing_loops = st.checkbox("Hearing Loops", value=True)
                visual_alerts = st.checkbox("Visual Alerts", value=True)
                asl_staff = st.checkbox("ASL Trained Staff", value=True)
            else:  # Mobility Assistance
                seating_available = st.checkbox("Seating Available", value=True)
                elevator_access = st.checkbox("Elevator Access", value=True)
                parking_nearby = st.checkbox("Accessible Parking Nearby", value=True)
        
        # Add a submit button to the form
        submitted = st.form_submit_button("Search", type="primary", use_container_width=True)
    
    # Handle form submission
    if submitted and address:
        with st.spinner('Finding locations...'):
            # Geocode the address to get coordinates
            location = geocode_address(address)
            
            if location:
                st.session_state.location = location
                st.success(f"Found location: {location.get('address', 'Unknown address')}")
                
                # Use PlacesService to find nearby places
                from src.services.places_service import PlacesService
                
                # Initialize service with API key
                service = PlacesService(PLACES_API_KEY)
                
                # Debug logging
                logger.info(f"Searching for {search_type} near {location}")
                logger.info(f"Using API key: {PLACES_API_KEY[:10] if PLACES_API_KEY else 'None'}...")
                
                # Find places based on search type
                if search_type == 'hospital':
                    places = service.find_accessible_places(
                        location=location,
                        place_type='hospital',
                        radius=2000,  # 2km radius for more local results
                        max_results=10,  # Limit to nearby results
                        keyword='medical hospital healthcare'  # More specific keywords
                    )
                elif search_type == 'pharmacy':
                    places = service.find_accessible_places(
                        location=location,
                        place_type='pharmacy',
                        radius=3000,  # 3km radius
                        max_results=15,
                        keyword='pharmacy drugstore'
                    )
                else:
                    places = service.find_accessible_places(
                        location=location,
                        place_type=search_type,
                        radius=3000,  # 3km radius for general searches
                        max_results=15
                    )
                
                if places:
                    st.session_state.places = places
                    st.success(f"Found {len(places)} {search_type}{'s' if len(places) != 1 else ''} near {address}")
                    
                    # Display results
                    st.subheader(f"{search_type.capitalize()}{'s' if len(places) != 1 else ''} near {address}")
                    
                    # Prepare data for the map
                    map_locations = [
                        {
                            'lat': p.get('location', {}).get('lat'),
                            'lng': p.get('location', {}).get('lng'),
                            'name': p.get('name', 'Location')
                        }
                        for p in places if p.get('location', {}).get('lat') and p.get('location', {}).get('lng')
                    ]
                    
                    if map_locations:
                        # Create map
                        map_html = create_map(map_locations, location['lat'], location['lng'])
                        st.components.v1.html(map_html, height=500)
                        
                        # Display places in columns
                        for i, place in enumerate(places):
                            with st.container():
                                col1, col2 = st.columns([1, 3])
                                
                                with col1:
                                    # Display place photo if available
                                    if place.get('photo_url'):
                                        st.markdown(f'<img src="{place["photo_url"]}" alt="Image of {place.get("name", "Location")}" style="max-width: 100%; height: auto; border: 2px solid #ddd; border-radius: 4px;">', 
                                                  unsafe_allow_html=True)
                                    
                                    # Display place information
                                    st.markdown(f"**{place.get('name', 'Unnamed Place')}**")
                                    st.markdown(f"📍 {place.get('address', 'Address not available')}")
                                    
                                    # Rating
                                    if place.get('rating'):
                                        rating = place.get('rating', 0)
                                        st.markdown(f"⭐ {'⭐' * int(rating)} ({rating}/5)")
                                    
                                    # Phone
                                    if place.get('phone'):
                                        st.markdown(f"📞 {place.get('phone')}")
                                    
                                    # Website
                                    if place.get('website'):
                                        website = place.get('website')
                                        st.markdown(f"🌐 [Visit Website]({website})")
                                    
                                    # Accessibility features
                                    accessibility = place.get('accessibility', {})
                                    if accessibility.get('wheelchair_accessible'):
                                        st.markdown("♿ Wheelchair Accessible")
                                    if accessibility.get('accessible_entrance'):
                                        st.markdown("🚪 Accessible Entrance")
                                    
                                    # Distance from user
                                    if 'distance' in place:
                                        st.markdown(f"📏 {place['distance']:.2f} km away")
                                    
                                    # Get directions button
                                    if place.get('google_maps_url'):
                                        directions_url = f"https://www.google.com/maps/dir/?api=1&destination={place['location']['lat']},{place['location']['lng']}"
                                        st.markdown(f"🗺️ [Get Directions]({directions_url})")
                else:
                    st.warning("No places found with the specified criteria.")
            else:
                st.error("Could not find the specified address. Please check the address and try again.")
    elif submitted and not address:
        st.warning("Please enter an address to search.")

    # Add some custom CSS for better display
    st.markdown("""
    <style>
    .stAlert {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1000;
        max-width: 400px;
    }
    .stButton>button {
        width: 100%;
    }
    </style>
    """, unsafe_allow_html=True)

if __name__ == "__main__":
    main()
