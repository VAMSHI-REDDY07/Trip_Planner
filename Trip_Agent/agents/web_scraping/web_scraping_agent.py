# Trip_Agent/agents/web_scraping/web_scraping_agent.py

import requests
import os
import time
from dotenv import load_dotenv
from datetime import datetime
from urllib.parse import quote
import google.generativeai as genai


# Load API Keys
load_dotenv()
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GOOGLE_CSE_ID = os.getenv("GOOGLE_CSE_ID")
genai.configure(api_key=GEMINI_API_KEY)

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RESULTS_DIR = os.path.join(PROJECT_ROOT, 'Results')


class TravelAgent:
    def __init__(self):
        self.role = "Travel Planning Expert"
        self.goal = "Provide travelers with places to visit, hotels, food options, and transport details"
        self.famous_landmarks = {
            "Hyderabad": ["Charminar", "Golconda Fort", "Ramoji Film City", "Wonderla Hyderabad"]
        }
        self.max_photo_width = 1000
        self.image_cache = {}

    def build_photo_url(self, photo_reference):
        if not photo_reference or not GOOGLE_MAPS_API_KEY:
            return None
        return (
            "https://maps.googleapis.com/maps/api/place/photo"
            f"?maxwidth={self.max_photo_width}&photo_reference={photo_reference}&key={GOOGLE_MAPS_API_KEY}"
        )

    def build_fallback_image_url(self, title, category):
        query = quote(f"{title} {category} travel")
        return f"https://source.unsplash.com/900x600/?{query}"

    def fetch_google_image_url(self, query):
        if not GOOGLE_MAPS_API_KEY or not GOOGLE_CSE_ID:
            return None
        cache_key = (query or "").strip().lower()
        if not cache_key:
            return None
        if cache_key in self.image_cache:
            return self.image_cache[cache_key]

        try:
            endpoint = "https://www.googleapis.com/customsearch/v1"
            params = {
                "key": GOOGLE_MAPS_API_KEY,
                "cx": GOOGLE_CSE_ID,
                "q": query,
                "searchType": "image",
                "num": 1,
                "safe": "active",
                "imgSize": "large",
            }
            data = requests.get(endpoint, params=params, timeout=12).json()
            items = data.get("items", [])
            url = items[0].get("link") if items else None
            self.image_cache[cache_key] = url
            return url
        except Exception:
            self.image_cache[cache_key] = None
            return None

    def resolve_image_url(self, title, category, primary_url=None):
        if primary_url:
            return primary_url
        google_img = self.fetch_google_image_url(f"{title} {category} travel destination")
        if google_img:
            return google_img
        return self.build_fallback_image_url(title, category)

    # -------------------------
    # 1. GET PLACES
    # -------------------------
    def get_places(self, city, place_type="tourist_attraction", max_results=10):
        url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
        query = f"{place_type} in {city}"
        params = {"query": query, "key": GOOGLE_MAPS_API_KEY}
        response = requests.get(url, params=params).json()
        results = response.get("results", [])
        places = []
        for r in results[:max_results]:
            photos = r.get("photos", [])
            photo_ref = photos[0].get("photo_reference") if photos else None
            places.append({
                "name": r.get("name"),
                "address": r.get("formatted_address"),
                "rating": r.get("rating"),
                "location": r.get("geometry", {}).get("location"),
                "photo_url": self.build_photo_url(photo_ref),
            })

        # Ensure famous landmarks are included
        for landmark in self.famous_landmarks.get(city, []):
            if not any(p["name"].lower() == landmark.lower() for p in places):
                landmark_data = self.get_place_by_name(city, landmark)
                if landmark_data:
                    places.append(landmark_data)

        return places if places else [{"name": "Data not available"}]

    def get_place_by_name(self, city, name):
        url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
        params = {"query": f"{name}, {city}", "key": GOOGLE_MAPS_API_KEY}
        response = requests.get(url, params=params).json()
        results = response.get("results", [])
        if results:
            r = results[0]
            photos = r.get("photos", [])
            photo_ref = photos[0].get("photo_reference") if photos else None
            return {
                "name": r.get("name"),
                "address": r.get("formatted_address"),
                "rating": r.get("rating"),
                "location": r.get("geometry", {}).get("location"),
                "photo_url": self.build_photo_url(photo_ref),
            }
        return None

    # -------------------------
    # 2. NEARBY HOTELS
    # -------------------------
    def get_nearby_hotels(self, lat, lng, radius=3000, max_results=5):
        url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
        params = {"location": f"{lat},{lng}", "radius": radius, "type": "lodging", "key": GOOGLE_MAPS_API_KEY}
        response = requests.get(url, params=params).json()
        results = response.get("results", [])
        hotels = []
        for r in results[:max_results]:
            photos = r.get("photos", [])
            photo_ref = photos[0].get("photo_reference") if photos else None
            hotels.append({
                "name": r.get("name"),
                "address": r.get("vicinity"),
                "rating": r.get("rating"),
                "price_level": r.get("price_level"),
                "location": r.get("geometry", {}).get("location"),
                "photo_url": self.build_photo_url(photo_ref),
            })
        return hotels if hotels else [{"name": "Data not available"}]

    # -------------------------
    # 3. TRANSPORTATION + FARE
    # -------------------------
    def estimate_fare(self, mode, distance_km):
        if mode == "walking":
            return "Free"
        elif mode == "bus":
            if distance_km <= 5: return "â‚¹10-15"
            elif distance_km <= 10: return "â‚¹15-20"
            elif distance_km <= 20: return "â‚¹20-30"
            else: return "â‚¹30+"
        elif mode == "metro":
            if distance_km <= 2: return "â‚¹10"
            elif distance_km <= 5: return "â‚¹15"
            elif distance_km <= 10: return "â‚¹25"
            elif distance_km <= 15: return "â‚¹35"
            else: return "â‚¹50+"
        elif mode == "cab":
            return f"â‚¹{round(distance_km*12)}â€“â‚¹{round(distance_km*15)}"
        return "N/A"

    def get_transportation(self, origin, destination, mode="transit"):
        url = "https://maps.googleapis.com/maps/api/directions/json"
        params = {"origin": origin, "destination": destination, "mode": mode, "key": GOOGLE_MAPS_API_KEY}
        response = requests.get(url, params=params).json()
        routes = response.get("routes", [])
        if not routes:
            return [{"start_address": origin, "end_address": destination, "distance": "N/A", "duration": "N/A", "fare": "N/A"}]

        leg = routes[0]["legs"][0]
        distance_text = leg["distance"]["text"]
        distance_km = float(distance_text.replace(" km", "").replace(",", "")) if "km" in distance_text else 1.0

        transport_options = []
        for m in ["walking", "bus", "metro", "cab"]:
            fare = self.estimate_fare(m, distance_km)
            transport_options.append({
                "mode": m,
                "start_address": leg["start_address"],
                "end_address": leg["end_address"],
                "distance": distance_text,
                "duration": leg["duration"]["text"],
                "fare": fare
            })

        return transport_options

    # -------------------------
    # 4. ANALYZE WITH GEMINI
    # -------------------------
    def analyze_with_gemini(self, city, data):
        prompt = f"""
        You are Aryan, a professional travel guide.
        Based on real-world data, prepare a clear, user-friendly travel guide for {city}.

        Data collected:
        - Must Visit Places: {data.get("must_visit_places", [])}
        - Must Eat Food: {data.get("must_eat_food", [])}
        - Hotels: {data.get("hotels", [])}
        - Transportation (with fares): {data.get("transport", [])}

        Instructions:
        1. Organize into sections:
           - Attractions & Things to Do
           - Food & Local Cuisine
           - Hotels Nearby
           - Transportation
        2. For transportation, list each route with:
           â€¢ Mode (bus/metro/cab/walk)
           â€¢ Distance
           â€¢ Duration
           â€¢ Fare estimate
        3. Be concise and factual. Use only given data. 
        4. If data is missing, mention "Data not available". 
        """
        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(prompt)
        time.sleep(5)
        # Save the Gemini output as a file
        report_text = response.text
        output_dir = os.path.join(RESULTS_DIR, 'web')
        os.makedirs(output_dir, exist_ok=True)

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"travel_guide_{city}_{timestamp}.txt"
        file_path = os.path.join(output_dir, filename)

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(report_text)

        print(f"\nâœ… Travel guide saved as: {file_path}\n")
        return {
            "report_text": response.text,
            "file_path": file_path,
        }

    def build_gallery(self, attractions, foods, hotels):
        gallery = []

        def is_valid_gallery_item(item):
            if not isinstance(item, dict):
                return False
            name = (item.get("name") or "").strip().lower()
            if not name:
                return False
            if name in {"data not available", "n/a", "na", "unknown"}:
                return False
            return True

        def push_items(items, category, limit=8):
            count = 0
            for item in items:
                if count >= limit:
                    break
                if not is_valid_gallery_item(item):
                    continue
                photo_url = item.get("photo_url")
                title = item.get("name") or "Unknown"
                resolved = self.resolve_image_url(title, category, photo_url)
                fallback = self.build_fallback_image_url(title, category)
                backup = f"https://picsum.photos/seed/{quote(f'{title}-{category}')}/900/600"
                gallery.append({
                    "category": category,
                    "title": title,
                    "subtitle": item.get("address") or "",
                    "rating": item.get("rating"),
                    "image_url": resolved,
                    "backup_image_url": backup,
                    "fallback_image_url": fallback,
                })
                count += 1

        push_items(attractions, "places")
        push_items(foods, "food")
        push_items(hotels, "hotels")
        return gallery

    # -------------------------
    # 5. MAIN WORKFLOW
    # -------------------------
    def plan_trip(self, source, city):
        attractions = self.get_places(city, "tourist_attraction", max_results=10)
        foods = self.get_places(city, "restaurant", max_results=5)
        hotels_all, transport_all = [], []

        for place in attractions:
            loc = place.get("location")
            if not loc: continue

            hotels = self.get_nearby_hotels(loc["lat"], loc["lng"])
            hotels_all.extend(hotels)

            transport = self.get_transportation(source, place["name"], mode="transit")
            transport_all.extend(transport)

            for hotel in hotels:
                hotel_address = hotel.get("address")
                if hotel_address:
                    hotel_trans = self.get_transportation(hotel_address, place["name"], mode="transit")
                    transport_all.extend(hotel_trans)

        analysis_data = {
            "must_visit_places": attractions,
            "must_eat_food": foods,
            "hotels": hotels_all,
            "transport": transport_all,
        }

        analysis = self.analyze_with_gemini(city, analysis_data)
        gallery = self.build_gallery(attractions, foods, hotels_all)

        return {
            "report_text": analysis.get("report_text", ""),
            "report_file": analysis.get("file_path"),
            "gallery": gallery,
            "must_visit_places": attractions,
            "must_eat_food": foods,
            "hotels": hotels_all,
        }


# -------------------------
# Wrapper for Orchestrator
# -------------------------
class WebScrapingAgent:
    def __init__(self):
        self.travel_agent = TravelAgent()

    def generate_travel_guide(self, **user_context):
        source = user_context.get("from_location")
        city = user_context.get("city")

        if not source or not city:
            return "Error: Source or city not provided."

        return self.travel_agent.plan_trip(source, city)
# -------------------------
# STANDALONE TESTING
# -------------------------
if __name__ == "__main__":
    print("ðŸ§ª Web Scraping Agent â€“ Standalone Test\n")

    city = input("Enter city to test (e.g., Goa): ").strip()
    source = input("Enter source location (e.g., Hyderabad): ").strip()

    agent = TravelAgent()

    print("\nðŸ” Fetching tourist attractions...")
    attractions = agent.get_places(city, "tourist_attraction", max_results=5)
    print(attractions)

    print("\nðŸ½ï¸ Fetching restaurants...")
    foods = agent.get_places(city, "restaurant", max_results=3)
    print(foods)

    if attractions and isinstance(attractions, list) and "location" in attractions[0]:
        loc = attractions[0]["location"]
        if loc:
            print("\nðŸ¨ Fetching nearby hotels...")
            hotels = agent.get_nearby_hotels(loc["lat"], loc["lng"])
            print(hotels)

            print("\nðŸšŒ Fetching transportation...")
            transport = agent.get_transportation(source, attractions[0]["name"])
            print(transport)
        else:
            print("âš ï¸ Location coordinates missing.")
    else:
        print("âš ï¸ No attractions returned.")

    print("\nðŸ§  Generating Gemini travel summary...")
    summary = agent.analyze_with_gemini(
        city,
        {
            "must_visit_places": attractions,
            "must_eat_food": foods,
            "hotels": hotels if 'hotels' in locals() else [],
            "transport": transport if 'transport' in locals() else []
        }
    )

    print("\n===============================")
    print("âœ¨ WEB SCRAPING AGENT OUTPUT âœ¨")
    print("===============================\n")
    print(summary)

