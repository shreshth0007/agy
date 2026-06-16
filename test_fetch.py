import urllib.request
import xml.etree.ElementTree as ET

url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
try:
    print(f"Fetching from {url}...")
    headers = {'User-Agent': 'Mozilla/5.0'}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    print(f"Fetched {len(xml_data)} bytes.")
    
    # Parse XML
    root = ET.fromstring(xml_data)
    print("Root tag:", root.tag)
    
    # Print namespaces if any
    print("Root attributes:", root.attrib)
    
    # Print children of root
    for child in list(root)[:10]:
        print(f" - Tag: {child.tag}, Attribs: {child.attrib}")
        if 'title' in child.tag or 'entry' in child.tag or 'updated' in child.tag:
            print(f"   Text preview: {str(child.text)[:100]}")
            
except Exception as e:
    print("Error:", e)
