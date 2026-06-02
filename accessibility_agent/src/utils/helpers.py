def format_location(location_dict):
    """Format location from Places API response."""
    name = location_dict.get("name")
    address = location_dict.get("formatted_address")
    return f"{name}, {address}"

def plain_text_response(response):
    """Ensure Gemini API response is simplified."""
    return response.get("text", "No response available.")
