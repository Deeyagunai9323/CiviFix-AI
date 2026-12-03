import re
import math
import json
import requests


# 1. Validate GPS coordinates

def valid_coordinates(lat, lon):

    return -90 <= lat <= 90 and -180 <= lon <= 180


# 2. Calculate distance between two locations

def distance_metres(lat1, lon1, lat2, lon2):

    if not all([
        valid_coordinates(lat1, lon1),
        valid_coordinates(lat2, lon2)
    ]):
        raise ValueError("Invalid GPS coordinates")

    radius = 6371000

    p1 = math.radians(lat1)
    p2 = math.radians(lat2)

    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(p1) * math.cos(p2)
        * math.sin(dlon / 2) ** 2
    )

    return round(
        2 * radius * math.asin(math.sqrt(min(1, a))),
        2
    )


# 3. Normalize location names

def normalize_location(text):

    return re.sub(
        r"[\W_]+",
        " ",
        text.casefold()
    ).strip()


# 4. Validate reported location

def validate_location(lat, lon, reported_area=""):

    if not valid_coordinates(lat, lon):

        return {
            "location_status": "Invalid coordinates",
            "needs_manual_review": True,
            "physical_incident_verified": False
        }

    url = "https://nominatim.openstreetmap.org/reverse"

    params = {
        "lat": lat,
        "lon": lon,
        "format": "jsonv2",
        "addressdetails": 1,
        "accept-language": "en"
    }

    headers = {
        "User-Agent": "CiviFixAI-StudentPrototype/1.0"
    }

    try:

        response = requests.get(
            url,
            params=params,
            headers=headers,
            timeout=20
        )

        response.raise_for_status()

        data = response.json()

    except (requests.RequestException, ValueError):

        return {
            "location_status": "Location service unavailable",
            "needs_manual_review": True,
            "physical_incident_verified": False
        }

    # 5. Extract mapped address

    address = data.get("display_name") or ""

    area_match = None

    # 6. Compare normalized location names

    normalized_area = normalize_location(reported_area)
    normalized_address = normalize_location(address)

    if normalized_address and normalized_area:

        area_match = (
            f" {normalized_area} "
            in f" {normalized_address} "
        )

    # 7. Return location validation result

    return {
        "latitude": lat,
        "longitude": lon,
        "mapped_address": address,
        "reported_area": reported_area,
        "area_match": area_match,

        "location_status": (
            "Mapped address found"
            if address
            else "Address not found"
        ),

        "needs_manual_review": (
            not address or area_match is not True
        ),

        "physical_incident_verified": False
    }


# 8. Individual module testing

if __name__ == "__main__":

    lat = float(input("Enter latitude: "))

    lon = float(input("Enter longitude: "))

    area = input("Enter reported area: ").strip()

    result = validate_location(lat, lon, area)

    print("\nLocation Validation Result:")

    print(json.dumps(
        result,
        indent=4,
        ensure_ascii=False
    ))