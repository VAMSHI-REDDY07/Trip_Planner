import os
import requests
import time
from dotenv import load_dotenv
from datetime import datetime, timedelta, timezone
import google.generativeai as genai

# Load environment variables
load_dotenv()
NEWS_API_KEY = os.getenv("NEWS_API_KEY")     # NewsAPI
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") # Gemini API

# Configure Gemini
genai.configure(api_key=GEMINI_API_KEY)


class NewsSafetyAgent:
    def __init__(self):
        # Agent attributes
        self.role = "Travel Safety Advisor"
        self.goal = "Provide concise and practical safety reports for travelers"
        self.backstory = (
            "I am a travel safety expert who monitors global news and local events "
            "to advise travelers about potential risks."
        )
        self.tools = ["NewsAPI", "Gemini LLM"]  # tools this agent uses
        self.llm = "gemini-1.5-flash"

        # Cache to reduce repeated LLM calls
        self.cache = {}

    def fetch_news(self, location: str, start_date: str, end_date: str):
        """Fetch news headlines for a location between start_date and end_date"""
        url = (
            f"https://newsapi.org/v2/everything?"
            f"q={location}&from={start_date}&to={end_date}&sortBy=publishedAt&apiKey={NEWS_API_KEY}"
        )
        response = requests.get(url)
        if response.status_code != 200:
            return []

        articles = response.json().get("articles", [])
        # Extract short summaries (limit to 5)
        summaries = [
            f"- {a['title']} ({a['source']['name']})"
            for a in articles[:5]
        ]
        return summaries

    def generate_safety_report(self, location: str, start_date: str, end_date: str):
        """Generate a travel-style safety/news report"""
        cache_key = f"{location}-{start_date}-{end_date}"
        if cache_key in self.cache:
            return self.cache[cache_key]

        # Step 1: Fetch news
        headlines = self.fetch_news(location, start_date, end_date)
        if not headlines:
            return f"No recent safety news found for {location}."

        digest = "\n".join(headlines)

        # Step 2: Prompt Gemini
        prompt = f"""
        You are {self.role}. {self.backstory}
        A person is planning to visit {location} between {start_date} and {end_date}.
        Here are recent news headlines:

        {digest}

        Write a short, clear safety report:
        - Mention potential risks (political unrest, protests, accidents, weather issues, etc.)
        - Advise on precautions for travelers
        - Keep it concise and practical
        """

        model = genai.GenerativeModel(self.llm)
        response = model.generate_content(prompt)

        # Step 3: Cache result
        report = response.text
        self.cache[cache_key] = report

        # Avoid hitting rate limits
        time.sleep(20)

        return report


# Example run
if __name__ == "__main__":
    agent = NewsSafetyAgent()
    """print("Agent Role:", agent.role)
    print("\nAgent Goal:", agent.goal)
    print("\nAgent Tools:", agent.tools)"""
    print("\nSafety Report:\n", agent.generate_safety_report("Hyderabad", "2025-09-20", "2025-09-23"))
