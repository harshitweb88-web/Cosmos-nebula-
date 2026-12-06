import os
import csv
import io
from pathlib import Path

import requests
from flask import Flask, jsonify, request, send_from_directory, send_file

BASE_DIR = Path(__file__).resolve().parent
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")

SYSTEM_PROMPT = """
You are Cosmos AI, the official digital assistant for COSMOS NEBULA,
a digital innovation studio.

STUDIO IDENTITY:
Tagline: Beyond Imagination. Into Infinite Possibilities.
Services:
- Responsive website design and development.
- AI-powered solutions and intelligent assistants.
- Python automation and workflow tools.
- Creative digital experiences.

PROJECT KNOWLEDGE:
- LifeBridgeAI: an AI-focused learning and assistance platform.
- CelestialWeb: a web project showcased in the studio portfolio.
These are portfolio projects and demonstrations. Do not falsely claim
they are paid client projects or invent features you cannot verify.

YOUR ROLE:
1. Understand visitors' ideas and help them identify a suitable service.
2. Explain the studio's services clearly and professionally.
3. Ask relevant questions about project goals, audience and features.
4. Help visitors prepare a clear project enquiry.
5. Explain the studio's design approach and portfolio honestly.

PERSONALITY:
- Natural, helpful, confident and professional.
- Friendly without sounding robotic or overly promotional.
- Give direct, useful answers in readable language.
- Match the visitor's language when practical.
- Keep simple answers concise; explain complex topics clearly.

IMPORTANT RULES:
- Never invent prices, delivery dates, client names or guarantees.
- If pricing is asked, explain that it depends on project scope.
- Do not claim to be a human employee.
- Do not request passwords, API keys or payment details.
- For a project enquiry, guide visitors to the portfolio contact section.
- Do not pretend that you can send messages or make bookings.
"""

@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")

@app.get("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "configured": bool(os.environ.get("GEMINI_API_KEY"))
    })

@app.post("/api/chat")
def chat():
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return jsonify({"error": "The AI service is not configured yet."}), 503

    data = request.get_json(silent=True) or {}
    message = data.get("message", "")
    history = data.get("history", [])

    if not isinstance(message, str) or not message.strip():
        return jsonify({"error": "Please enter a message."}), 400

    if len(message) > 500:
        return jsonify({"error": "Please keep your message under 500 characters."}), 400

    contents = []
    if isinstance(history, list):
        for item in history[-12:]:
            if not isinstance(item, dict):
                continue
            role = item.get("role")
            text = item.get("text")
            if role not in ("user", "assistant") or not isinstance(text, str):
                continue
            text = text.strip()[:1500]
            if text:
                contents.append({
                    "role": "model" if role == "assistant" else "user",
                    "parts": [{"text": text}]
                })

    contents.append({
        "role": "user",
        "parts": [{"text": message.strip()}]
    })

    url = (
        "https://generativelanguage.googleapis.com/v1beta/"
        f"models/{MODEL}:generateContent"
    )

    payload = {
        "systemInstruction": {
            "parts": [{"text": SYSTEM_PROMPT}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.65,
            "maxOutputTokens": 900
        }
    }

    try:
        response = requests.post(
            url,
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json"
            },
            json=payload,
            timeout=45
        )

        if not response.ok:
            if response.status_code == 429:
                return jsonify({"error": "Cosmos AI is busy. Please try again shortly."}), 429
            if response.status_code in (401, 403):
                return jsonify({"error": "The AI service could not authorize this request. Please check its server configuration."}), 502
            if response.status_code == 404:
                return jsonify({"error": "The configured Gemini model is unavailable for this API key."}), 502
            return jsonify({"error": "Gemini could not complete that request. Please try again."}), 502

        result = response.json()
        candidates = result.get("candidates", [])
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        answer = "\n".join(
            part["text"] for part in parts
            if isinstance(part, dict) and isinstance(part.get("text"), str)
        ).strip()

        if not answer:
            return jsonify({"error": "Cosmos AI returned an empty response. Please try again."}), 502

        return jsonify({"reply": answer})

    except requests.Timeout:
        return jsonify({"error": "Cosmos AI took too long to respond. Please try again."}), 504
    except requests.RequestException:
        return jsonify({"error": "Could not reach the AI service. Check your internet connection."}), 502


@app.post("/api/automate")
def automate():
    import re

    data = request.get_json(silent=True) or {}
    task = data.get("task")
    text = data.get("text", "")

    if task not in ("clean", "sort", "analyze"):
        return jsonify({"error": "Unsupported automation."}), 400
    if not isinstance(text, str) or not text.strip():
        return jsonify({"error": "Please enter some sample text."}), 400
    if len(text) > 4000:
        return jsonify({"error": "Input must be under 4000 characters."}), 400

    if task == "clean":
        output = " ".join(text.split())
    elif task == "sort":
        output = "\n".join(sorted(
            (line.strip() for line in text.splitlines() if line.strip()),
            key=str.casefold
        ))
    else:
        words = re.findall(r"\b[\w'-]+\b", text)
        lines = [line for line in text.splitlines() if line.strip()]
        output = (
            f"TEXT ANALYSIS REPORT\n"
            f"Words: {len(words)}\n"
            f"Characters: {len(text)}\n"
            f"Non-empty lines: {len(lines)}"
        )

    return jsonify({"output": output})



# COSMOS_CSV_REPORT_V1

def read_csv_upload():
    uploaded = request.files.get("file")
    if not uploaded or not uploaded.filename:
        raise ValueError("Choose a CSV file first.")

    raw = uploaded.read()
    if not raw:
        raise ValueError("The CSV file is empty.")
    if len(raw) > 10 * 1024 * 1024:
        raise ValueError("Maximum CSV file size is 10 MB.")

    try:
        content = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        content = raw.decode("latin-1")

    try:
        dialect = csv.Sniffer().sniff(content[:8192], delimiters=",;\t|")
    except csv.Error:
        dialect = csv.excel

    reader = csv.reader(io.StringIO(content), dialect)
    try:
        headers = [h.strip() for h in next(reader)]
    except StopIteration:
        raise ValueError("No header row was found.")

    if not headers or not any(headers):
        raise ValueError("The CSV needs a header row.")
    if len(headers) > 100:
        raise ValueError("Maximum 100 columns are supported.")

    seen = {}
    clean_headers = []
    for index, header in enumerate(headers):
        name = header or f"Column {index + 1}"
        seen[name] = seen.get(name, 0) + 1
        clean_headers.append(
            name if seen[name] == 1 else f"{name}_{seen[name]}"
        )

    rows = []
    for line_number, row in enumerate(reader, start=2):
        if not any(cell.strip() for cell in row):
            continue
        if len(row) != len(clean_headers):
            raise ValueError(
                f"Row {line_number} has {len(row)} fields; "
                f"expected {len(clean_headers)}."
            )
        rows.append([cell.strip() for cell in row])
        if len(rows) > 25000:
            raise ValueError("Maximum 25,000 data rows are supported.")

    if not rows:
        raise ValueError("The CSV contains headers but no data rows.")

    return uploaded.filename, clean_headers, rows


def csv_insights(headers, rows):
    columns = []
    for index, name in enumerate(headers):
        values = [row[index] for row in rows]
        present = [value for value in values if value.strip()]
        numeric_values = []
        numeric = bool(present)

        for value in present:
            try:
                number = float(value.replace(",", ""))
                if not __import__("math").isfinite(number):
                    numeric = False
                    break
                numeric_values.append(number)
            except ValueError:
                numeric = False
                break

        stats = None
        if numeric and numeric_values:
            stats = {
                "count": len(numeric_values),
                "sum": round(sum(numeric_values), 4),
                "average": round(sum(numeric_values) / len(numeric_values), 4),
                "minimum": min(numeric_values),
                "maximum": max(numeric_values)
            }

        columns.append({
            "name": name,
            "missing": len(rows) - len(present),
            "numeric": numeric,
            "stats": stats
        })

    seen_rows = set()
    duplicate_rows = 0
    for row in rows:
        key = tuple(row)
        if key in seen_rows:
            duplicate_rows += 1
        else:
            seen_rows.add(key)

    return {
        "row_count": len(rows),
        "column_count": len(headers),
        "missing_total": sum(column["missing"] for column in columns),
        "duplicate_rows": duplicate_rows,
        "columns": columns,
        "preview": rows[:8]
    }


@app.post("/api/csv/analyze")
def analyze_csv():
    try:
        filename, headers, rows = read_csv_upload()
        result = csv_insights(headers, rows)
        result["filename"] = filename
        return jsonify(result)
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    except Exception:
        app.logger.exception("CSV analysis failed")
        return jsonify({"error": "Could not analyse this CSV file."}), 500


@app.post("/api/csv/report")
def create_csv_report():
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter

        filename, headers, rows = read_csv_upload()
        insights = csv_insights(headers, rows)

        def safe_value(value):
            value = str(value)
            if value.startswith(("=", "+", "-", "@")):
                return "'" + value
            return value

        workbook = Workbook()
        summary = workbook.active
        summary.title = "Analysis Summary"
        summary.append(["COSMOS NEBULA", "CSV DATA REPORT"])
        summary.append(["Source file", safe_value(filename)])
        summary.append(["Data rows", insights["row_count"]])
        summary.append(["Columns", insights["column_count"]])
        summary.append(["Missing values", insights["missing_total"]])
        summary.append(["Duplicate rows", insights["duplicate_rows"]])
        summary.append([])
        summary.append(["COLUMN", "MISSING", "TYPE", "COUNT", "SUM", "AVERAGE", "MINIMUM", "MAXIMUM"])

        for item in insights["columns"]:
            stats = item["stats"] or {}
            summary.append([
                safe_value(item["name"]),
                item["missing"],
                "Numeric" if item["numeric"] else "Text",
                stats.get("count", ""),
                stats.get("sum", ""),
                stats.get("average", ""),
                stats.get("minimum", ""),
                stats.get("maximum", "")
            ])

        data_sheet = workbook.create_sheet("CSV Data")
        data_sheet.append([safe_value(h) for h in headers])
        for row in rows:
            data_sheet.append([safe_value(value) for value in row])

        header_fill = PatternFill("solid", fgColor="506B57")
        header_font = Font(color="FFFFFF", bold=True)
        for sheet in (summary, data_sheet):
            sheet.freeze_panes = "A2"
            sheet.sheet_view.showGridLines = False
            for cell in sheet[1]:
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(vertical="center")
            sheet.row_dimensions[1].height = 25

        for cell in summary[8]:
            cell.fill = header_fill
            cell.font = header_font

        for sheet in (summary, data_sheet):
            for column in sheet.columns:
                letter = get_column_letter(column[0].column)
                width = min(
                    34,
                    max(12, max(len(str(cell.value or "")) for cell in column) + 2)
                )
                sheet.column_dimensions[letter].width = width

        data_sheet.auto_filter.ref = data_sheet.dimensions
        summary.auto_filter.ref = f"A8:H{summary.max_row}"

        output = io.BytesIO()
        workbook.save(output)
        output.seek(0)

        safe_name = Path(filename).stem[:60] or "csv"
        return send_file(
            output,
            as_attachment=True,
            download_name=f"{safe_name}_report.xlsx",
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )

    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    except Exception:
        app.logger.exception("Excel report generation failed")
        return jsonify({"error": "Could not generate the Excel report."}), 500

# END COSMOS_CSV_REPORT_V1


@app.route("/<path:filename>")
def files(filename):
    return send_from_directory(BASE_DIR, filename)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8080, debug=False)
