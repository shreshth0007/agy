import urllib.request
import xml.etree.ElementTree as ET

url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
try:
    headers = {'User-Agent': 'Mozilla/5.0'}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    
    # Namespaces
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = root.findall('atom:entry', ns)
    print(f"Found {len(entries)} entries.")
    
    if entries:
        first_entry = entries[0]
        title = first_entry.find('atom:title', ns)
        updated = first_entry.find('atom:updated', ns)
        id_elem = first_entry.find('atom:id', ns)
        content = first_entry.find('atom:content', ns)
        
        print("\n--- FIRST ENTRY DETAILS ---")
        print("Title:", title.text if title is not None else "None")
        print("Updated:", updated.text if updated is not None else "None")
        print("ID:", id_elem.text if id_elem is not None else "None")
        print("Content Type:", content.attrib.get('type') if content is not None else "None")
        print("Content Length:", len(content.text) if content is not None and content.text else 0)
        print("Content Preview (1000 chars):")
        if content is not None and content.text:
            print(content.text[:1000])
        else:
            print("No text content in content element.")
            
except Exception as e:
    print("Error:", e)
