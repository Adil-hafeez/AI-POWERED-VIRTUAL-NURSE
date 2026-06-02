import streamlit as st
from gtts import gTTS
import base64
from io import BytesIO
from typing import Optional, Dict, Any
import logging

logger = logging.getLogger(__name__)

class AccessibilityManager:
    """Manages accessibility features for the application."""
    
    @staticmethod
    def get_high_contrast_css() -> str:
        """Return CSS for high contrast mode."""
        return """
        <style>
            /* High contrast mode */
            .high-contrast {
                --background-color: #000000 !important;
                --text-color: #FFFFFF !important;
                --primary-color: #FFFF00 !important;
                --secondary-color: #00FFFF !important;
            }
            
            .high-contrast .stApp,
            .high-contrast .main .block-container,
            .high-contrast .stTextInput>div>div>input,
            .high-contrast .stButton>button,
            .high-contrast .stSelectbox>div>div,
            .high-contrast .stRadio>div,
            .high-contrast .stCheckbox>div,
            .high-contrast .stTextArea>div>textarea {
                background-color: var(--background-color) !important;
                color: var(--text-color) !important;
            }
            
            .high-contrast h1,
            .high-contrast h2,
            .high-contrast h3,
            .high-contrast h4,
            .high-contrast h5,
            .high-contrast h6,
            .high-contrast p,
            .high-contrast div,
            .high-contrast span,
            .high-contrast label {
                color: var(--text-color) !important;
            }
            
            .high-contrast .stButton>button,
            .high-contrast .stSelectbox>div>div,
            .high-contrast .stRadio>div,
            .high-contrast .stCheckbox>div {
                border: 2px solid var(--primary-color) !important;
            }
            
            .high-contrast .stButton>button:focus,
            .high-contrast .stSelectbox>div>div:focus,
            .high-contrast .stRadio>div:focus,
            .high-contrast .stCheckbox>div:focus {
                border: 2px solid var(--secondary-color) !important;
                outline: none !important;
            }
        </style>
        """
    
    @staticmethod
    def text_to_speech(text: str, lang: str = 'en') -> Optional[bytes]:
        """
        Convert text to speech using gTTS with improved error handling.
        
        Args:
            text: The text to convert to speech
            lang: Language code (default: 'en')
            
        Returns:
            Audio data as bytes or None if conversion fails
        """
        if not text or not isinstance(text, str):
            logger.warning("No text provided for text-to-speech conversion")
            return None
            
        try:
            # Simple offline check
            import socket
            socket.setdefaulttimeout(5)  # 5 second timeout
            socket.create_connection(("www.google.com", 80))
            
            from gtts import gTTS
            tts = gTTS(text=text, lang=lang, slow=False)
            audio_buffer = BytesIO()
            tts.write_to_fp(audio_buffer)
            audio_buffer.seek(0)
            return audio_buffer.read()
            
        except socket.gaierror:
            logger.warning("No internet connection available for text-to-speech")
            return None
        except ImportError:
            logger.error("gTTS package not installed. Please install it with: pip install gtts")
            return None
        except Exception as e:
            logger.error(f"Error in text-to-speech conversion: {str(e)}")
            return None
    
    @staticmethod
    def create_audio_player(audio_data: bytes) -> str:
        """
        Create an HTML5 audio player for the given audio data.
        
        Args:
            audio_data: Audio data as bytes
            
        Returns:
            HTML string for the audio player
        """
        audio_base64 = base64.b64encode(audio_data).decode('utf-8')
        return f"""
        <audio controls autoplay>
            <source src="data:audio/mp3;base64,{audio_base64}" type="audio/mp3">
            Your browser does not support the audio element.
        </audio>
        """
    
    @staticmethod
    def add_keyboard_navigation():
        """Add keyboard navigation support to the app."""
        st.markdown("""
        <script>
        document.addEventListener('keydown', function(event) {
            // Skip if in an input field
            if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
                return;
            }
            
            // 1-9: Navigate to place cards
            if (event.key >= '1' && event.key <= '9') {
                const index = parseInt(event.key) - 1;
                const cards = document.querySelectorAll('.place-card');
                if (index < cards.length) {
                    cards[index].scrollIntoView({ behavior: 'smooth' });
                    cards[index].focus();
                }
            }
            
            // Space: Toggle place details
            if (event.key === ' ') {
                document.activeElement.click();
            }
        });
        </script>
        """, unsafe_allow_html=True)

# Initialize accessibility features
def init_accessibility():
    """Initialize accessibility features."""
    # Add high contrast mode toggle
    if 'high_contrast' not in st.session_state:
        st.session_state.high_contrast = False
    
    # Add text-to-speech toggle
    if 'text_to_speech' not in st.session_state:
        st.session_state.text_to_speech = False
    
    # Add keyboard navigation
    AccessibilityManager.add_keyboard_navigation()
    
    # Apply high contrast mode if enabled
    if st.session_state.high_contrast:
        st.markdown(AccessibilityManager.get_high_contrast_css(), unsafe_allow_html=True)
        st.markdown("<div class='high-contrast'>", unsafe_allow_html=True)
        
        def close_high_contrast_div():
            st.markdown("</div>", unsafe_allow_html=True)
        
        # Register the cleanup function to be called at the end of the script
        st.markdown(
            "<script>"
            "if (window.parent.document.readyState === 'complete') {"
            "  const highContrastDiv = window.parent.document.createElement('div');"
            "  highContrastDiv.className = 'high-contrast';"
            "  const app = window.parent.document.querySelector('.main');"
            "  app.insertBefore(highContrastDiv, app.firstChild);"
            "  while (app.children.length > 1) {"
            "    highContrastDiv.appendChild(app.children[1]);"
            "  }"
            "}"
            "</script>",
            unsafe_allow_html=True
        )
