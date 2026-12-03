# CiviFix AI — AI Integration Contract

## 1. Purpose

This document defines the storage and integration requirements between the AI service and the core CiviFix backend.

## 2. Responsibility Separation

### Core Backend Developer

- MySQL database design and management
- Authentication and authorization
- Complaint lifecycle management
- Worker assignments
- Officer reviews
- Notifications
- Core API testing

### AI Developer

- Image-based civic issue detection
- Multilingual speech-to-text
- Voice grievance information extraction
- Complaint validation
- Severity and priority prediction
- Duplicate complaint detection and clustering
- AI service and corresponding backend integration

### Frontend Developer

- User interface implementation
- API consumption
- Authentication state management
- Complaint forms and dashboards
- Displaying AI results and complaint progress

## 3. AI Database Storage

| Database field | Purpose |
|---|---|
| category_id | Predicted complaint category |
| department_id | Department routing |
| transcript | Speech-to-text output |
| audio_id | Uploaded audio reference |
| photo_id | Uploaded image reference |
| language | English, Hindi or Marathi |
| latitude | Geographic latitude |
| longitude | Geographic longitude |
| severity | Low, Medium or High |
| priority | Low, Medium, High or Critical |
| priority_score | Numerical priority score |
| base_score | Initial assessment score |
| analysis_method | Identification of analysis method |
| analysis_reasons | JSON-based assessment explanation |
| master_id | Master complaint reference for duplicates |

## 4. Proposed AI Response Contract

The following JSON is a proposed integration example. The AI and backend developers must finalize its field names and validation rules before integration.

```json
{
  "categoryId": 1,
  "departmentId": 1,
  "severity": "High",
  "priority": "Critical",
  "priorityScore": 90,
  "baseScore": 80,
  "analysisMethod": "ai",
  "analysisReasons": [
    "Road surface damage detected",
    "Potential traffic safety hazard"
  ],
  "masterId": null
}
```

## 5. Integration Guidelines

The AI service should return validated structured data to the backend.

The backend must retain control over authentication, database transactions, complaint ownership and lifecycle permissions.

AI services must not directly expose database credentials to clients.

Existing rule-based services should remain available until their AI replacements are integrated and tested.

## 6. Error Handling

AI integration must handle invalid media, unavailable services, incomplete results, unsupported languages and processing failures.

A failed AI request must not silently produce a successful analysis result.

## 7. Pending Coordination

The final AI endpoint URLs, confidence thresholds, scoring algorithms, duplicate clustering thresholds and service authentication mechanisms must be agreed upon with the AI developer.