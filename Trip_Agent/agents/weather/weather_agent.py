import os
import requests
from dotenv import load_dotenv
from datetime import datetime
from collections import defaultdict
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
import google.generativeai as genai
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

# Load environment variables
load_dotenv()
API_KEY = os.getenv("WEATHER_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

genai.configure(api_key=GEMINI_API_KEY)

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RESULTS_DIR = os.path.join(PROJECT_ROOT, 'Results')


class WeatherAgent:
    def __init__(self):
        pass

    def get_weather_forecast(self, location, start_date, end_date):
        url = f"http://api.openweathermap.org/data/2.5/forecast?q={location}&appid={API_KEY}&units=metric"
        response = requests.get(url)

        if response.status_code != 200:
            return {"error": response.text}

        data = response.json()
        forecasts = []

        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")

        for entry in data.get("list", []):
            dt = datetime.strptime(entry["dt_txt"], "%Y-%m-%d %H:%M:%S")
            if start.date() <= dt.date() <= end.date():
                forecasts.append({
                    "datetime": dt,
                    "date": dt.date(),
                    "time": dt.strftime("%H:%M"),
                    "temp": entry["main"]["temp"],
                    "condition": entry["weather"][0]["description"]
                })

        return forecasts

    def generate_daily_temperature_graphs(self, location, forecasts):
        grouped = defaultdict(list)

        for forecast in forecasts:
            grouped[forecast["date"]].append(forecast)

        save_folder = os.path.join(RESULTS_DIR, 'charts')
        os.makedirs(save_folder, exist_ok=True)

        graph_paths = []

        for date, entries in grouped.items():
            times = [entry["datetime"] for entry in entries]
            temps = [entry["temp"] for entry in entries]

            plt.figure(figsize=(8, 4))
            plt.plot(times, temps, marker="o", linewidth=2)
            plt.xlabel("Time")
            plt.ylabel("Temperature (C)")
            plt.title(f"{location} - Temperature on {date}")
            plt.gca().xaxis.set_major_formatter(mdates.DateFormatter("%H:%M"))
            plt.xticks(rotation=45)
            plt.grid(True)

            file_path = os.path.join(save_folder, f"{location.replace(' ', '_')}_{date}_temperature.png")

            plt.tight_layout()
            plt.savefig(file_path)
            plt.close()

            graph_paths.append(file_path)

        return graph_paths

    def summarize_forecast(self, location, forecasts):
        text = "\n".join([f"{f['datetime']} - {f['temp']}C - {f['condition']}" for f in forecasts])

        prompt = f"""
You are Sai, a professional travel weather analyst.

Provide a day-by-day weather explanation for {location}.
Mention temperature trends and suitability for travel.

Weather data:
{text}
"""

        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(prompt)
        return response.text

    def save_forecast_pdf(self, location, forecasts, summary, filename):
        doc = SimpleDocTemplate(filename, pagesize=letter)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph(f"Weather Report - {location}", styles["Title"]))
        elements.append(Spacer(1, 12))

        table_data = [["Date & Time", "Temperature (C)", "Condition"]]
        for forecast in forecasts:
            table_data.append([
                forecast["datetime"].strftime("%Y-%m-%d %H:%M"),
                forecast["temp"],
                forecast["condition"],
            ])

        table = Table(table_data)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.lightblue),
            ("GRID", (0, 0), (-1, -1), 1, colors.black),
        ]))

        elements.append(table)
        elements.append(Spacer(1, 12))
        elements.append(Paragraph("Summary", styles["Heading2"]))
        elements.append(Paragraph(summary, styles["Normal"]))

        doc.build(elements)

    def generate_weather_report(self, location, start_date, end_date):
        forecasts = self.get_weather_forecast(location, start_date, end_date)
        if isinstance(forecasts, dict):
            return forecasts

        summary = self.summarize_forecast(location, forecasts)
        graphs = self.generate_daily_temperature_graphs(location, forecasts)

        save_folder = os.path.join(RESULTS_DIR, 'weather')
        os.makedirs(save_folder, exist_ok=True)

        pdf_path = os.path.join(
            save_folder,
            f"{location.replace(' ', '_')}_Weather_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf",
        )

        self.save_forecast_pdf(location, forecasts, summary, pdf_path)

        return {
            "summary_text": summary,
            "pdf_file": pdf_path,
            "graphs": graphs,
            "pdf": pdf_path,
        }


if __name__ == "__main__":
    agent = WeatherAgent()
    output = agent.generate_weather_report(
        location="Manali",
        start_date="2025-12-17",
        end_date="2025-12-20",
    )

    print("Generated Graphs:")
    for graph in output["graphs"]:
        print(graph)

    print("PDF:", output["pdf"])
