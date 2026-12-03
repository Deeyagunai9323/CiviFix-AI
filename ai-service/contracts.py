# Standard data contracts for CiviFix AI

CATEGORIES = (
    "Pothole",
    "Garbage",
    "Water leakage",
    "Streetlight",
    "Waterlogging",
    "Infrastructure",
    "Other"
)

CATEGORY_ALIASES = {
    "pothole": "Pothole",
    "garbage": "Garbage",
    "water leakage": "Water leakage",
    "streetlight": "Streetlight",
    "broken streetlight": "Streetlight",
    "waterlogging": "Waterlogging",
    "infrastructure": "Infrastructure",
    "infrastructure damage": "Infrastructure",
    "other": "Other"
}

LANGUAGES = {
    "en": "en",
    "en-in": "en",
    "english": "en",
    "hi": "hi",
    "hi-in": "hi",
    "hindi": "hi",
    "mr": "mr",
    "mr-in": "mr",
    "marathi": "mr"
}

SEVERITIES = ("Low", "Medium", "High")

PRIORITIES = ("Low", "Medium", "High", "Critical")

ACTIVE_STATUSES = (
    "Submitted",
    "Assigned",
    "In progress",
    "Awaiting approval",
    "Returned"
)


def normalize_category(value):
    if not isinstance(value, str):
        return None

    return CATEGORY_ALIASES.get(value.strip().lower())


def normalize_language(value):
    if not isinstance(value, str):
        return None

    return LANGUAGES.get(value.strip().lower())


def normalize_severity(value):
    if not isinstance(value, str):
        return None

    value = value.strip().capitalize()

    if value == "Critical":
        return "High"

    return value if value in SEVERITIES else None


def normalize_priority(value):
    if not isinstance(value, str):
        return None

    value = value.strip().capitalize()

    return value if value in PRIORITIES else None


def is_active_status(value):
    if not isinstance(value, str):
        return False

    return value.strip().lower() in {
        status.lower() for status in ACTIVE_STATUSES
    }