// Simple test script to verify accessibility functionality
const { getMockData } = require('./src/lib/accessibility/mock-data.ts');

// Test mock data function
const testRequest = {
  address: "123 Main St, Test City",
  searchType: "hospital",
  impairment: "wheelchair",
  featureFlags: ["wheelchair_ramp", "accessible_restroom"]
};

console.log("Testing accessibility mock data...");
try {
  const result = getMockData(testRequest);
  console.log("✅ Mock data test passed");
  console.log(`Found ${result.places.length} places`);
  result.places.forEach(place => {
    console.log(`- ${place.name}: ${place.distanceText}`);
  });
} catch (error) {
  console.error("❌ Mock data test failed:", error.message);
}

console.log("Testing environment variables...");
console.log("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:", process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? "✅ Set" : "❌ Not set");
console.log("NEXT_PUBLIC_GOOGLE_PLACES_API_KEY:", process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY ? "✅ Set" : "❌ Not set");
