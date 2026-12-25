const KNOWN_CITIES = [
  { city: "Boston", state: "Massachusetts", lat: 42.3601, lng: -71.0589 },
  { city: "New York", state: "New York", lat: 40.7128, lng: -74.006 },
  { city: "Chicago", state: "Illinois", lat: 41.8781, lng: -87.6298 },
  { city: "Seattle", state: "Washington", lat: 47.6062, lng: -122.3321 },
  { city: "Austin", state: "Texas", lat: 30.2672, lng: -97.7431 },
  { city: "San Francisco", state: "California", lat: 37.7749, lng: -122.4194 },
  { city: "Denver", state: "Colorado", lat: 39.7392, lng: -104.9903 },
  { city: "Atlanta", state: "Georgia", lat: 33.749, lng: -84.388 },
  { city: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  { city: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
  { city: "Delhi", state: "Delhi", lat: 28.6139, lng: 77.209 },
  { city: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  { city: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { city: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
  { city: "London", state: "England", lat: 51.5072, lng: -0.1276 },
  { city: "Toronto", state: "Ontario", lat: 43.6532, lng: -79.3832 }
];
function resolveApproximateCoordinates(city, state, seedOffset = 0) {
  const normalizedCity = (city || "").trim().toLowerCase();
  const normalizedState = (state || "").trim().toLowerCase();
  const match = KNOWN_CITIES.find((c) => c.city.toLowerCase() === normalizedCity) || KNOWN_CITIES.find((c) => normalizedState && c.state.toLowerCase() === normalizedState) || KNOWN_CITIES[0];
  const angle = seedOffset * 137.5 % 360 * (Math.PI / 180);
  const radius = 0.012 + seedOffset % 5 * 4e-3;
  return {
    lat: Math.round((match.lat + Math.cos(angle) * radius) * 1e4) / 1e4,
    lng: Math.round((match.lng + Math.sin(angle) * radius) * 1e4) / 1e4
  };
}
function getKnownCities() {
  return KNOWN_CITIES;
}
export {
  getKnownCities,
  resolveApproximateCoordinates
};
