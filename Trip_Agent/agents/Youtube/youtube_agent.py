import os
import re
from datetime import datetime

from dotenv import load_dotenv
from googleapiclient.discovery import build

# Load environment variables
load_dotenv()
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
if not YOUTUBE_API_KEY:
    raise ValueError("Missing YOUTUBE_API_KEY in .env")

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RESULTS_DIR = os.path.join(PROJECT_ROOT, "Results")


class YouTubeAgent:
    def __init__(self):
        self.youtube = build("youtube", "v3", developerKey=YOUTUBE_API_KEY)

    # Keep method name for orchestrator compatibility.
    def search_videos_with_transcript(self, query, max_results=5):
        final_videos = []
        next_page_token = None

        while len(final_videos) < max_results:
            search_response = (
                self.youtube.search()
                .list(
                    part="snippet",
                    q=query,
                    type="video",
                    order="relevance",
                    videoDuration="medium",
                    maxResults=20,
                    pageToken=next_page_token,
                )
                .execute()
            )

            video_items = search_response.get("items", [])
            for item in video_items:
                video_id = item["id"]["videoId"]
                final_videos.append(
                    {
                        "video_id": video_id,
                        "title": item["snippet"]["title"],
                        "channel": item["snippet"]["channelTitle"],
                        "url": f"https://www.youtube.com/watch?v={video_id}",
                    }
                )
                if len(final_videos) >= max_results:
                    break

            next_page_token = search_response.get("nextPageToken")
            if not next_page_token:
                break

        return self.save_youtube_results(query, final_videos)

    def save_youtube_results(self, query, videos):
        if not videos:
            print("No relevant videos found.")
            return {"message": "No relevant videos found.", "file": None, "videos": []}

        save_folder = os.path.join(RESULTS_DIR, "youtube")
        os.makedirs(save_folder, exist_ok=True)

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        safe_query = re.sub(r"[^a-zA-Z0-9_]+", "_", query)
        file_path = os.path.join(save_folder, f"{safe_query}_YouTube_Report_{timestamp}.txt")

        with open(file_path, "w", encoding="utf-8") as file:
            file.write(f"YouTube Travel Insights for: {query}\n")
            file.write(f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            file.write("=" * 80 + "\n\n")

            for idx, video in enumerate(videos, 1):
                file.write(f"{idx}. {video['title']} ({video['channel']})\n")
                file.write(f"URL: {video['url']}\n")
                file.write("-" * 80 + "\n\n")

        print(f"YouTube report saved to: {file_path}")
        return {"videos": videos, "file_path": file_path}

