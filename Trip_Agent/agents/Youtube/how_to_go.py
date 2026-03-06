# agents/youtube_agent_with_clean_transcript.py
import os
from googleapiclient.discovery import build
from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled, NoTranscriptFound
from dotenv import load_dotenv
import re

# Load environment variables
load_dotenv()
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
if not YOUTUBE_API_KEY:
    raise ValueError("Missing YOUTUBE_API_KEY in .env")


class YouTubeAgent:
    def __init__(self):
        self.youtube = build("youtube", "v3", developerKey=YOUTUBE_API_KEY)

    def fetch_transcript(self, video_id):
        """Fetch transcript and return as plain text, or None if unavailable."""
        try:
            ytt_api = YouTubeTranscriptApi()
            transcript_obj = ytt_api.fetch(video_id)
            transcript_text = " ".join([snippet.text for snippet in transcript_obj])

            # Simple noise filter: skip if repetitive patterns like [Music], [Applause], Heat, etc.
            noise_count = len(re.findall(r"\[[^\]]+\]|Heat", transcript_text, re.IGNORECASE))
            total_words = len(transcript_text.split())
            if total_words == 0 or (noise_count / total_words) > 0.5:
                return None
            return transcript_text
        except (TranscriptsDisabled, NoTranscriptFound):
            return None

    def search_videos_with_transcript(self, query, max_results=5):
        """Search YouTube and return videos with clean transcripts."""
        final_videos = []
        next_page_token = None

        while len(final_videos) < max_results:
            search_response = self.youtube.search().list(
                part="snippet",
                q=query,
                type="video",
                order="relevance",
                videoDuration="medium",  # exclude Shorts
                maxResults=20,
                pageToken=next_page_token
            ).execute()

            video_items = search_response.get("items", [])

            # Stop if no videos returned
            if not video_items:
                break

            for item in video_items:
                video_id = item["id"]["videoId"]
                transcript = self.fetch_transcript(video_id)
                if transcript:  # only include videos with clean transcript
                    final_videos.append({
                        "video_id": video_id,
                        "title": item["snippet"]["title"],
                        "channel": item["snippet"]["channelTitle"],
                        "url": f"https://www.youtube.com/watch?v={video_id}",
                        "transcript": transcript
                    })
                if len(final_videos) >= max_results:
                    break

            next_page_token = search_response.get("nextPageToken")
            if not next_page_token:
                break  # no more results to fetch

        return final_videos


# -------------------------
# Example run
# -------------------------
if __name__ == "__main__":
    agent = YouTubeAgent()
    query = "how to go from hyderabad to kerala in english"
    videos = agent.search_videos_with_transcript(query, max_results=5)

    if not videos:
        print("No videos with transcripts found for this query.")
    else:
        for idx, v in enumerate(videos, 1):
            print(f"{idx}. {v['title']} ({v['channel']})")
            print(f"URL: {v['url']}")
            print(f"Transcript Preview: {v['transcript'][:500]}...\n")
