import json


def calculate_priority(damage, risk, location, reports):

    if any(x is None for x in [damage, risk, location]):
        return {
            "status": "Manual review required",
            "priority_score": None
        }

    if not all(0 <= x <= 10 for x in
               [damage, risk, location]):
        raise ValueError("Scores must be between 0 and 10")

    if reports < 0:
        raise ValueError("Report count cannot be negative")

    report_score = min(10, reports / 3)

    score = (
        damage * 4 +
        risk * 3 +
        location * 2 +
        report_score
    )

    if risk == 10:
        priority = "Critical"
    elif score >= 85:
        priority = "Critical"
    elif score >= 65:
        priority = "High"
    elif score >= 35:
        priority = "Medium"
    else:
        priority = "Low"

    return {
        "damage_level": damage,
        "safety_risk": risk,
        "location_impact": location,
        "report_count": reports,
        "priority_score": round(score, 2),
        "priority": priority
    }


if __name__ == "__main__":

    damage = float(input("Enter damage level (0-10): "))
    risk = float(input("Enter safety risk (0-10): "))
    location = float(input("Enter location impact (0-10): "))
    reports = int(input("Enter number of reports: "))

    result = calculate_priority(
        damage, risk, location, reports
    )

    print("\nPriority Analysis Result:")
    print(json.dumps(result, indent=4))
    