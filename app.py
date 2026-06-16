import datetime
import urllib.parse
import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Cache configuration
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
cache = {
    "data": None,
    "last_fetched": None
}

def generate_tweet_text(date_str, type_name, text_content):
    """
    Generates a draft tweet that fits within Twitter's 280-character limit.
    """
    prefix = f"BigQuery Release ({date_str}) | #{type_name}\n\n"
    suffix = "\n\n#BigQuery #GoogleCloud"
    
    # Calculate available space for the body
    available_chars = 280 - len(prefix) - len(suffix)
    
    # Clean and truncate body text
    body = " ".join(text_content.split())
    if len(body) > available_chars:
        body = body[:available_chars - 3] + "..."
        
    return f"{prefix}{body}{suffix}"

def parse_xml_feed(xml_data):
    """
    Parses the Atom XML feed into a structured list of individual release items.
    """
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    all_items = []
    
    for entry in root.findall('atom:entry', ns):
        # Extract metadata
        entry_title = entry.find('atom:title', ns)
        date_str = entry_title.text if entry_title is not None else "Unknown Date"
        
        updated_elem = entry.find('atom:updated', ns)
        iso_date = updated_elem.text if updated_elem is not None else ""
        if iso_date:
            # Standardize date if possible
            try:
                # Keep date part: YYYY-MM-DD
                iso_date = iso_date.split('T')[0]
            except Exception:
                pass
                
        id_elem = entry.find('atom:id', ns)
        entry_id = id_elem.text if id_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        if content_elem is None or not content_elem.text:
            continue
            
        # Parse HTML content within the entry
        soup = BeautifulSoup(content_elem.text, 'html.parser')
        
        # Ensure all links open in a new tab for better UX
        for link in soup.find_all('a'):
            link['target'] = '_blank'
            link['rel'] = 'noopener noreferrer'
        
        current_type = None
        current_nodes = []
        item_counter = 0
        
        # Traverse children to segment updates by header (e.g. h3 or similar tags)
        for child in soup.contents:
            # Skip empty whitespace strings
            if isinstance(child, str) and not child.strip():
                continue
                
            if child.name in ['h1', 'h2', 'h3', 'h4']:
                # Save previous accumulated item
                if current_nodes and current_type:
                    html_content = "".join(str(n) for n in current_nodes).strip()
                    text_content = "".join(n.get_text() if hasattr(n, 'get_text') else str(n) for n in current_nodes).strip()
                    
                    # Generate a unique key for this item
                    item_id = f"{entry_id}_item_{item_counter}"
                    item_counter += 1
                    
                    all_items.append({
                        "id": item_id,
                        "date": date_str,
                        "isoDate": iso_date,
                        "type": current_type,
                        "htmlContent": html_content,
                        "textContent": text_content,
                        "tweetText": generate_tweet_text(date_str, current_type, text_content)
                    })
                    
                current_type = child.get_text().strip()
                current_nodes = []
            else:
                current_nodes.append(child)
                
        # Handle the last item in the entry
        if current_nodes:
            type_name = current_type if current_type else "Update"
            html_content = "".join(str(n) for n in current_nodes).strip()
            text_content = "".join(n.get_text() if hasattr(n, 'get_text') else str(n) for n in current_nodes).strip()
            item_id = f"{entry_id}_item_{item_counter}"
            
            all_items.append({
                "id": item_id,
                "date": date_str,
                "isoDate": iso_date,
                "type": type_name,
                "htmlContent": html_content,
                "textContent": text_content,
                "tweetText": generate_tweet_text(date_str, type_name, text_content)
            })
            
    return all_items

def fetch_feed_data(bypass_cache=False):
    """
    Fetches XML from BigQuery feeds, parses it, and caches the result.
    """
    global cache
    
    # Check cache validity (cache for 10 minutes unless bypassed)
    now = datetime.datetime.now()
    if not bypass_cache and cache["data"] is not None and cache["last_fetched"] is not None:
        time_diff = now - cache["last_fetched"]
        if time_diff.total_seconds() < 600:
            return cache["data"], "cached"
            
    # Fetch fresh data
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    response = requests.get(FEED_URL, headers=headers, timeout=15)
    response.raise_for_status()
    
    # Parse and update cache
    items = parse_xml_feed(response.text)
    cache["data"] = items
    cache["last_fetched"] = now
    
    return items, "fresh"

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def get_releases():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        items, source = fetch_feed_data(bypass_cache=force_refresh)
        return jsonify({
            "status": "success",
            "source": source,
            "count": len(items),
            "timestamp": cache["last_fetched"].isoformat() if cache["last_fetched"] else None,
            "data": items
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
