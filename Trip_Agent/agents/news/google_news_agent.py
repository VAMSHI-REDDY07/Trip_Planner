import os
import time
import feedparser
from dotenv import load_dotenv
import google.generativeai as genai
from datetime import datetime

# Load environment variables
load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")  # Gemini API

# Configure Gemini
genai.configure(api_key=GEMINI_API_KEY)

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RESULTS_DIR = os.path.join(PROJECT_ROOT, 'Results')


class NewsSafetyAgent:
    def __init__(self):
        self.cache = {}  # simple in-memory cache to avoid repeated Gemini calls
        # Create results directory for saving reports
        self.save_dir = os.path.join(RESULTS_DIR, 'news')
        os.makedirs(self.save_dir, exist_ok=True)

    def fetch_news(self, location: str, max_articles: int = 5):
        """Fetch latest news headlines from Google News RSS for the location"""
        rss_url = f"https://news.google.com/rss/search?q={location}+travel"
        feed = feedparser.parse(rss_url)

        # Extract short headlines
        summaries = [
            f"- {entry.title} ({entry.source.title if 'source' in entry else 'Google News'})"
            for entry in feed.entries[:max_articles]
        ]
        return summaries

    def generate_safety_report(self, location: str):
        """Generate a travel-style safety/news report using Gemini and save it to a file"""
        if location in self.cache:
            return {"report": self.cache[location], "file_path": None}

        # Step 1: Fetch news
        headlines = self.fetch_news(location)
        if not headlines:
            return {"report": f"No recent safety news found for {location}.", "file_path": None}

        digest = "\n".join(headlines)

        # Step 2: Prompt Gemini
        prompt = f"""
        You are "Dileep", a friendly and professional travel safety advisor with 10+ years of experience.
        A traveler is planning to visit {location}. Based on the latest news headlines below, generate a short safety report.

        News Headlines:
        {digest}

        Your task:
        - Summarize key safety concerns (protests, accidents, local alerts, or other risks) in 3-5 bullet points.
        - Provide practical travel advice for each concern.
        - Keep it concise, clear, and traveler-friendly.
        - Use a warm, conversational tone as if speaking directly to the traveler.
        - End with a short general tip for safe travel in the area.

        Avoid repeating headlines verbatim. Focus on actionable insights for travelers.
        """

        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(prompt)

        # Step 3: Cache result
        report = response.text
        self.cache[location] = report

        # Step 4: Save report to file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{location.replace(' ', '_')}_Safety_Report_{timestamp}.txt"
        file_path = os.path.join(self.save_dir, filename)

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(f"Safety Report for {location}\n\n")
            f.write(report)

        print(f"âœ… Safety report saved to: {file_path}")

        # Optional: avoid rate limit issues
        time.sleep(5)

        # Step 5: Return both report text and file path for orchestration agent
        return {"report": report, "file_path": file_path}




