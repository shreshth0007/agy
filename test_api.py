import urllib.request
import json

try:
    print("Sending request to http://127.0.0.1:5000/api/releases...")
    with urllib.request.urlopen("http://127.0.0.1:5000/api/releases") as response:
        content = response.read().decode('utf-8')
        data = json.loads(content)
        
    print("--- API Verification ---")
    print(f"Status: {data.get('status')}")
    print(f"Source: {data.get('source')}")
    print(f"Count of Items: {data.get('count')}")
    
    if data.get('data') and len(data['data']) > 0:
        first_item = data['data'][0]
        print("\nFirst Item Sample:")
        print(f"  ID: {first_item.get('id')}")
        print(f"  Date: {first_item.get('date')}")
        print(f"  Type: {first_item.get('type')}")
        print(f"  HTML: {first_item.get('htmlContent')[:200]}...")
        print(f"  Text: {first_item.get('textContent')[:200]}...")
        print(f"  Tweet: {first_item.get('tweetText')}")
except Exception as e:
    print("Verification failed:", e)
