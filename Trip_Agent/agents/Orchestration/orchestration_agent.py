# Trip_Agent/agents/Orchestration/orchestration_agent.py

import os
from datetime import datetime, timedelta
import sys
import json

# Ensure project root (Trip_Agent) is on sys.path so `from agents...` imports work
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

# Ensure stdout/stderr use UTF-8 on Windows consoles to avoid UnicodeEncodeError
try:
    # Python 3.7+: reconfigure if available
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
except Exception:
    try:
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')
    except Exception:
        pass

# Optional imports: if unavailable, enable mock mode so the HTTP endpoint still works
USE_MOCK = False
try:
    from dotenv import load_dotenv
except Exception:
    load_dotenv = lambda *a, **k: None
    USE_MOCK = True

try:
    import google.generativeai as genai
except Exception:
    genai = None
    USE_MOCK = True

# Absolute imports based on your folder structure
from agents.weather.weather_agent import WeatherAgent
from agents.Youtube.youtube_agent import YouTubeAgent
from agents.news.google_news_agent import NewsSafetyAgent
from agents.web_scraping.web_scraping_agent import TravelAgent as WebScrapingAgent  # Alias to match orchestration

# Load API keys
load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if genai:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
    except Exception:
        # ignore configuration errors in environments without valid keys
        pass


class OrchestratorAgent:
    def __init__(self):
        self.weather_agent = WeatherAgent()
        self.youtube_agent = YouTubeAgent()
        self.news_agent = NewsSafetyAgent()
        self.web_scraping_agent = WebScrapingAgent()

    def plan_complete_trip(self, from_location, city, start_date, trip_days,
                           return_by, travelers, budget, interests, special_mentions):
        print(f"\nðŸŒ Planning complete trip for {city} ({start_date} for {trip_days} days)...\n")

        # If dependencies or API clients are not available, return a lightweight mock itinerary
        if USE_MOCK:
            try:
                sd = datetime.strptime(start_date, "%Y-%m-%d")
                ed = datetime.strptime(return_by or start_date, "%Y-%m-%d")
            except Exception:
                sd = datetime.now()
                ed = sd

            days = []
            for d in range((ed - sd).days + 1):
                day = sd + timedelta(days=d)
                date = day.strftime("%Y-%m-%d")
                acts = []
                ints = interests or ''
                if isinstance(ints, str):
                    ints_list = [s.strip() for s in ints.split(',') if s.strip()]
                else:
                    ints_list = list(ints)
                if ints_list:
                    acts.append({"time": "09:00", "title": f"Morning: Explore {ints_list[0]}"})
                    acts.append({"time": "13:00", "title": f"Afternoon: Try local {ints_list[0]} cuisine"})
                else:
                    acts.append({"time": "10:00", "title": "Sightseeing and local exploration"})
                acts.append({"time": "18:00", "title": "Evening: Relax / dinner"})

                days.append({"date": date, "day_summary": f"Planned activities for {date}", "activities": acts, "weather": {"daily_summaries": [{"summary": "Sunny, mild."}]}})

            itinerary = {
                "metadata": {"destination": city, "generated_at": datetime.now().isoformat()},
                "summary": f"Mock itinerary for {city} ({start_date} â†’ {return_by})",
                "days": days
            }

            mock_report = f"""
=====================================
MOCK TRAVEL ITINERARY FOR {city.upper()}
=====================================

Trip Details:
- Destination: {city}
- Duration: {start_date} â†’ {return_by}
- Number of Days: {(datetime.strptime(return_by or start_date, "%Y-%m-%d") - datetime.strptime(start_date, "%Y-%m-%d")).days + 1}
- Budget: {budget or 'Not specified'}
- Interests: {interests or 'General sightseeing'}

Daily Itinerary:
"""
            for day_data in days:
                mock_report += f"\nðŸ“… {day_data['date']}: {day_data['day_summary']}\n"
                for activity in day_data['activities']:
                    mock_report += f"  â€¢ {activity['time']}: {activity['title']}\n"

            mock_report += f"""
Weather: Generally favorable conditions expected.

Recommendation:
Pack essentials, stay hydrated, and enjoy your trip!

Generated: {datetime.now().isoformat()}
"""

            return {
                "final_report_text": mock_report,
                "report_file_content": mock_report,
                "final_report_file": None,
                "weather_pdf": None,
                "youtube_videos": [],
                "gallery": [],
                "itinerary": itinerary
            }

        # ------------------------
        # Step 1: Weather Report
        # ------------------------
        print("Fetching weather report...")
        weather_output = self.weather_agent.generate_weather_report(
            location=city,
            start_date=start_date,
            end_date=return_by
        )

        # Extract summary and PDF path
        if isinstance(weather_output, dict):
            weather_summary = (
                weather_output.get('summary_text')
                or weather_output.get('summary')
                or str(weather_output)
            )
            weather_pdf = weather_output.get('pdf_file') or weather_output.get('pdf')
        else:
            weather_summary = str(weather_output)
            weather_pdf = None

        # ------------------------
        # Step 2: Travel Guide
        # ------------------------
        print("Fetching attractions, food, hotels, and transport details...")
        travel_output = self.web_scraping_agent.plan_trip(
            source=from_location,
            city=city
        )
        travel_plan = travel_output.get("report_text", "") if isinstance(travel_output, dict) else str(travel_output)
        gallery = travel_output.get("gallery", []) if isinstance(travel_output, dict) else []

        # ------------------------
        # Step 3: YouTube Insights
        # ------------------------
        print("Fetching top YouTube travel videos...")
        youtube_output = self.youtube_agent.search_videos_with_transcript(
            query=f"{city} travel attractions in english",
            max_results=3
        )

        # Safely get the list of video dicts (fallback to empty list)
        youtube_videos = youtube_output.get("videos", []) if isinstance(youtube_output, dict) else []

        # Build summaries from returned links
        youtube_summaries = "\n".join([
            f"- {v.get('title', 'Untitled')} ({v.get('channel', 'Unknown Channel')}): {v.get('url', '')}"
            for v in youtube_videos
        ]) if youtube_videos else "No relevant YouTube videos found."

        # Print saved file path if present
        if isinstance(youtube_output, dict) and youtube_output.get("file_path"):
            print(f"âœ… YouTube report saved to: {youtube_output['file_path']}")

        # ------------------------
        # Step 4: Safety Report
        # ------------------------
        print("Fetching safety and travel advisories...")
        safety_report = self.news_agent.generate_safety_report(city)
        safety_report_text = safety_report.get('report') if isinstance(safety_report, dict) else str(safety_report)

        # ------------------------
        # Step 5: Combine All Insights via Gemini
        # ------------------------
        print("Combining all insights using Gemini...")
        combined_prompt = f"""
You are "vamshi", an expert AI Travel Concierge.
A traveler wants a detailed, helpful, and friendly trip overview for {city}.

Trip Details:
- From: {from_location}
- To: {city}
- Date of Departure: {start_date}
- Trip Duration: {trip_days} days
- Return By: {return_by}
- Number of Travelers: {travelers}
- Budget: {budget}
- Special Interests: {interests}
- Other Mentions: {special_mentions}

Combine insights from multiple experts below:

ðŸŒ¦ï¸ Weather Report:
{weather_summary}

ðŸ—ºï¸ Travel Guide:
{travel_plan}

ðŸŽ¬ YouTube Insights:
{youtube_summaries}

ðŸ“° Safety & News:
{safety_report_text}

Your tasks:
- Summarize everything clearly under sections (Weather, Attractions, Safety, Tips).
- Provide Day wise iternary by including everything required for traveller
- Suggest the best days for outdoor activities based on the weather.
- Highlight attractions matching the traveler's interests.
- Provide budget-conscious suggestions where possible.
- End with a friendly short travel recommendation paragraph.
"""
        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(combined_prompt)

        # ------------------------
        # Step 6: Save Final Combined Report
        # ------------------------
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        final_output_file = f"{city.replace(' ', '_')}_travel_report_{timestamp}.txt"
        with open(final_output_file, "w", encoding="utf-8") as f:
            f.write(response.text)

        print(f"\nâœ… Travel report saved to {final_output_file}")
        if weather_pdf:
            print(f"âœ… Weather PDF available at {weather_pdf}")

        # Read back the file content to include in response
        try:
            with open(final_output_file, "r", encoding="utf-8") as f:
                file_content = f.read()
        except Exception as e:
            file_content = response.text
            print(f"âš ï¸  Warning: Could not read saved file: {e}")

        # ------------------------
        # Step 7: Return structured output
        # ------------------------
        return {
            "final_report_text": response.text,
            "report_file_content": file_content,
            "final_report_file": final_output_file,
            "weather_pdf": weather_pdf,
            "youtube_videos": youtube_videos,
            "gallery": gallery,
        }


# -------------------------
# Command-line interface
# -------------------------
if __name__ == "__main__":
    print("âœ¨ Welcome to AI Travel Planner âœ¨\n")

    # Support two modes:
    # 1) Interactive CLI (existing behavior)
    # 2) JSON input via stdin (used by HTTP server). When stdin contains JSON, parse it and run orchestration,
    #    then emit JSON to stdout for programmatic consumption.
    try:
        # If there's piped data, read it and treat as JSON payload
        if not sys.stdin.isatty():
            raw = sys.stdin.read()
            if raw.strip():
                print(f"[orchestration_agent] Received stdin data: {raw[:200]}", file=sys.stderr)
                data = json.loads(raw)
                print(f"[orchestration_agent] Parsed JSON payload: {json.dumps(data, indent=2)}", file=sys.stderr)
                
                # Map incoming payload to orchestrator parameters
                from_location = data.get('source') or data.get('from_location') or ''
                city = data.get('destination') or data.get('city') or ''
                start_date = data.get('start_date') or data.get('startDate') or ''
                end_date = data.get('end_date') or data.get('endDate') or data.get('return_by') or ''
                trip_days = data.get('trip_days')
                # compute trip_days from dates if not provided
                if not trip_days and start_date and end_date:
                    try:
                        sd = datetime.strptime(start_date, "%Y-%m-%d")
                        ed = datetime.strptime(end_date, "%Y-%m-%d")
                        trip_days = (ed - sd).days + 1
                    except Exception:
                        trip_days = None

                return_by = end_date
                travelers = data.get('travelers', 1)
                budget = data.get('budget')
                interests = data.get('interests') or data.get('special_interests') or ''
                # If interests is a list, join into comma separated string
                if isinstance(interests, list):
                    interests = ', '.join(interests)
                special_mentions = data.get('special_mentions', '')

                print(f"[orchestration_agent] Starting orchestration with destination={city}, start_date={start_date}", file=sys.stderr)
                
                orchestrator = OrchestratorAgent()
                output = orchestrator.plan_complete_trip(
                    from_location, city, start_date, trip_days, return_by,
                    travelers, budget, interests, special_mentions
                )

                # Ensure output is JSON serializable and write to stdout
                print(f"[orchestration_agent] Output ready, sending JSON to stdout", file=sys.stderr)
                json_output = json.dumps(output, ensure_ascii=False)
                print(json_output)
                print(f"[orchestration_agent] JSON sent successfully", file=sys.stderr)
                sys.exit(0)

        # Fallback to interactive CLI if no piped JSON
        from_location = input("Enter your starting location (From where you will start your trip): ").strip()
        city = input("Enter the place you want to visit: ").strip()
        start_date = input("Date of Departure (YYYY-MM-DD): ").strip()
        trip_days = input("Number of Trip Days: ").strip()
        return_by = input("Return By (YYYY-MM-DD): ").strip()
        travelers = input("Number of Travelers: ").strip()
        budget = input("Budget (approx.): ").strip()
        interests = input("Special Interests (e.g., history, adventure, food): ").strip()
        special_mentions = input("Any Other Special Mentions: ").strip()

        orchestrator = OrchestratorAgent()
        output = orchestrator.plan_complete_trip(
            from_location, city, start_date, trip_days, return_by,
            travelers, budget, interests, special_mentions
        )

        print("\n===============================")
        print("âœ¨ FINAL TRAVEL REPORT âœ¨")
        print("===============================\n")
        print(output["final_report_text"]) 
    except Exception as e:
        # Return error as JSON if running in non-interactive mode
        try:
            err = {"error": str(e)}
            print(json.dumps(err))
            sys.exit(1)
        except Exception:
            print('Error: ' + str(e))
            sys.exit(1)



