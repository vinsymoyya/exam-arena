"""Count recurring terms by numbered question in a bounded public paper sample.

Run with Python and pypdf installed. Outputs summary counts only.
"""
from concurrent.futures import ThreadPoolExecutor
import io
import json
import re
from urllib.request import Request, urlopen

from pypdf import PdfReader

PAPERS = {
    "GATE CE 2025 session 1": "https://gate2026.iitg.ac.in/doc/download/2025/CE12025.pdf",
    "GATE CE 2025 session 2": "https://gate2026.iitg.ac.in/doc/download/2025/CE22025.pdf",
    "GATE CE 2024 session 1": "https://gate2026.iitg.ac.in/doc/download/2024/CE124S3.pdf",
    "GATE CE 2024 session 2": "https://gate2026.iitg.ac.in/doc/download/2024/CE224S4.pdf",
    "GATE CE 2023 session 1": "https://gate2026.iitg.ac.in/doc/download/2023/ce1_2023.pdf",
    "GATE CE 2023 session 2": "https://gate2026.iitg.ac.in/doc/download/2023/ce2_2023.pdf",
}
TOPICS = {
    "Soil and foundations": r"\b(?:soil|clay|sand|footing|settlement|consolidation|bearing capacity|void ratio)\b",
    "Structures and mechanics": r"\b(?:beam|truss|bending moment|shear force|shear stress|moment of inertia|cantilever|strain)\b",
    "Water and hydraulics": r"\b(?:runoff|rainfall|discharge|hydrograph|hydraulic jump|open channel|orifice|weir|reservoir|flow rate)\b",
    "Materials and concrete": r"\b(?:cement|concrete|aggregate|reinforcement|bitumen|slump|water.cement)\b",
    "Environment and treatment": r"\b(?:wastewater|sewage|water treatment|biochemical oxygen demand|chlorination|activated sludge|effluent)\b",
    "Transportation": r"\b(?:traffic|pavement|superelevation|highway|stopping sight distance|road width)\b",
    "Surveying": r"\b(?:surveying|traverse|benchmark|theodolite|reduced level|backsight|plane table|contour)\b",
}
QUESTION_START = re.compile(r"(?im)^\s*(?:Q\s*[.]\s*|Question\s*)(\d{1,3})(?=\s|[:-])")
RANGE_HEADING = re.compile(r"^\s*[-–]\s*Q\s*\.\s*\d+", re.I)


def inspect(item):
    name, url = item
    request = Request(url, headers={"User-Agent": "ExamArena-paper-research/1.0"})
    with urlopen(request, timeout=20) as response:
        blob = response.read(24 * 1024 * 1024 + 1)
    if len(blob) > 24 * 1024 * 1024:
        raise ValueError(f"{name}: paper exceeded the download limit")
    source = PdfReader(io.BytesIO(blob))
    text = "\n".join(page.extract_text() or "" for page in source.pages)
    marks = list(QUESTION_START.finditer(text))
    bodies = []
    for index, mark in enumerate(marks):
        end = marks[index + 1].start() if index + 1 < len(marks) else len(text)
        body = text[mark.end():end].strip()
        if not RANGE_HEADING.match(body):
            bodies.append(body)
    if len(bodies) != 65:
        raise ValueError(f"{name}: {len(bodies)} questions matched, expected 65")
    counts = {topic:sum(bool(re.search(pattern, body, re.I)) for body in bodies)
              for topic, pattern in TOPICS.items()}
    return {"name":name,"url":url,"questions":len(bodies),"topics":counts}


def main():
    with ThreadPoolExecutor(max_workers=4) as pool:
        pending = {name:pool.submit(inspect,(name,url)) for name,url in PAPERS.items()}
        papers, unavailable = [], []
        for name, result in pending.items():
            try:
                papers.append(result.result())
            except (OSError, ValueError) as error:
                unavailable.append({"name":name,"reason":str(error)})
    if not papers:
        raise RuntimeError(json.dumps(unavailable))
    totals = [{"topic":topic,"matches":sum(p["topics"][topic] for p in papers)}
              for topic in TOPICS]
    totals.sort(key=lambda row:(-row["matches"],row["topic"]))
    print(json.dumps({"papers":papers,"totals":totals,"unavailable":unavailable}, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
