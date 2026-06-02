import os
import io
import logging
from typing import Optional, Union, BinaryIO
from google.cloud import texttospeech, speech
from google.api_core.exceptions import GoogleAPIError

from utils.config import get_env_variable

# Configure logging
logger = logging.getLogger(__name__)

class SpeechServiceError(Exception):
    """Custom exception for speech service errors."""
    pass

class SpeechService:
    """Service for handling Text-to-Speech and Speech-to-Text conversions."""
    
    def __init__(self, credentials_path: str = None):
        """
        Initialize the SpeechService with optional credentials.
        
        Args:
            credentials_path: Path to the service account JSON file
        """
        self.credentials_path = credentials_path
        
        # Set environment variable for authentication if credentials path is provided
        if self.credentials_path and os.path.exists(self.credentials_path):
            os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = self.credentials_path
    
    def text_to_speech(
        self,
        text: str,
        output_file: str = None,
        language_code: str = 'en-US',
        ssml_gender: str = 'NEUTRAL',
        speaking_rate: float = 1.0,
        pitch: float = 0.0,
        volume_gain_db: float = 0.0
    ) -> Union[bytes, None]:
        """
        Convert text to speech using Google Cloud Text-to-Speech API.
        
        Args:
            text: The text to convert to speech
            output_file: Optional path to save the audio file
            language_code: Language code (e.g., 'en-US', 'es-ES')
            ssml_gender: Voice gender ('NEUTRAL', 'MALE', 'FEMALE')
            speaking_rate: Speaking rate (0.25 - 4.0)
            pitch: Voice pitch (-20.0 to 20.0)
            volume_gain_db: Volume gain in decibels (-96.0 to 16.0)
            
        Returns:
            Audio content as bytes if output_file is None, else None
            
        Raises:
            SpeechServiceError: If the conversion fails
        """
        try:
            # Initialize the client
            client = texttospeech.TextToSpeechClient()
            
            # Set the text input to be synthesized
            synthesis_input = texttospeech.SynthesisInput(text=text)
            
            # Build the voice request
            voice = texttospeech.VoiceSelectionParams(
                language_code=language_code,
                ssml_gender=getattr(texttospeech.SsmlVoiceGender, ssml_gender, texttospeech.SsmlVoiceGender.NEUTRAL)
            )
            
            # Select the type of audio file
            audio_config = texttospeech.AudioConfig(
                audio_encoding=texttospeech.AudioEncoding.MP3,
                speaking_rate=speaking_rate,
                pitch=pitch,
                volume_gain_db=volume_gain_db
            )
            
            # Perform the text-to-speech request
            response = client.synthesize_speech(
                input=synthesis_input,
                voice=voice,
                audio_config=audio_config
            )
            
            # Get the binary audio data
            audio_content = response.audio_content
            
            # Save to file if output_file is provided
            if output_file:
                with open(output_file, 'wb') as out:
                    out.write(audio_content)
                return None
                
            return audio_content
            
        except GoogleAPIError as e:
            logger.error(f"Google API error in text_to_speech: {str(e)}")
            raise SpeechServiceError(f"Failed to convert text to speech: {str(e)}")
        except Exception as e:
            logger.error(f"Error in text_to_speech: {str(e)}")
            raise SpeechServiceError(f"An unexpected error occurred: {str(e)}")
    
    def speech_to_text(
        self,
        audio_source: Union[str, BinaryIO, bytes],
        language_code: str = 'en-US',
        enable_automatic_punctuation: bool = True,
        enable_word_time_offsets: bool = False,
        model: str = 'default',
        use_enhanced: bool = False,
        audio_channel_count: int = 1
    ) -> str:
        """
        Convert speech to text using Google Cloud Speech-to-Text API.
        
        Args:
            audio_source: Path to audio file, file-like object, or bytes
            language_code: Language code (e.g., 'en-US', 'es-ES')
            enable_automatic_punctuation: Whether to add punctuation
            enable_word_time_offsets: Whether to include word timing info
            model: Speech recognition model to use
            use_enhanced: Whether to use enhanced model
            audio_channel_count: Number of audio channels
            
        Returns:
            Transcribed text as a string
            
        Raises:
            SpeechServiceError: If the conversion fails
        """
        try:
            # Initialize the client
            client = speech.SpeechClient()
            
            # Configure the audio source
            if isinstance(audio_source, str):
                # It's a file path
                with open(audio_source, 'rb') as audio_file:
                    content = audio_file.read()
            elif hasattr(audio_source, 'read'):
                # It's a file-like object
                content = audio_source.read()
            elif isinstance(audio_source, bytes):
                # It's already bytes
                content = audio_source
            else:
                raise ValueError("audio_source must be a file path, file-like object, or bytes")
            
            audio = speech.RecognitionAudio(content=content)
            
            # Configure the recognition
            config = speech.RecognitionConfig(
                encoding=speech.RecognitionConfig.AudioEncoding.LINEAR16,
                sample_rate_hertz=16000,
                language_code=language_code,
                enable_automatic_punctuation=enable_automatic_punctuation,
                enable_word_time_offsets=enable_word_time_offsets,
                model=model,
                use_enhanced=use_enhanced,
                audio_channel_count=audio_channel_count
            )
            
            # Perform the speech recognition
            response = client.recognize(config=config, audio=audio)
            
            # Combine all results
            transcript = ""
            for result in response.results:
                transcript += result.alternatives[0].transcript + " "
            
            return transcript.strip()
            
        except GoogleAPIError as e:
            logger.error(f"Google API error in speech_to_text: {str(e)}")
            raise SpeechServiceError(f"Failed to convert speech to text: {str(e)}")
        except Exception as e:
            logger.error(f"Error in speech_to_text: {str(e)}")
            raise SpeechServiceError(f"An unexpected error occurred: {str(e)}")
    
    def is_speaking(self, text: str, language_code: str = 'en-US') -> bool:
        """
        Check if the text contains speaking indicators.
        
        Args:
            text: The text to check
            language_code: Language code for context
            
        Returns:
            bool: True if the text indicates the user is speaking
        """
        if not text.strip():
            return False
            
        # Check for common voice command prefixes
        voice_indicators = [
            'hey google', 'ok google', 'alexa', 'siri', 'cortana',
            'computer', 'assistant', 'listen', 'hey', 'okay'
        ]
        
        text_lower = text.lower().strip()
        return any(indicator in text_lower for indicator in voice_indicators)

# Singleton instance
speech_service = SpeechService()

# Backward compatibility
def text_to_speech(
    text: str,
    output_file: str = None,
    language_code: str = 'en-US',
    **kwargs
) -> Union[bytes, None]:
    """Legacy function for backward compatibility."""
    return speech_service.text_to_speech(
        text=text,
        output_file=output_file,
        language_code=language_code,
        **kwargs
    )

def speech_to_text(
    audio_source: Union[str, BinaryIO, bytes],
    language_code: str = 'en-US',
    **kwargs
) -> str:
    """Legacy function for backward compatibility."""
    return speech_service.speech_to_text(
        audio_source=audio_source,
        language_code=language_code,
        **kwargs
    )
