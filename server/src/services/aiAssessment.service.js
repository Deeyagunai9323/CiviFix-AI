const db = require('../config/db');
const crypto = require('node:crypto');

function createInputHash(input) {
    return crypto
        .createHash('sha256')
        .update(JSON.stringify(input))
        .digest('hex');
}

async function createAssessment(citizenId, input) {
    const id = crypto.randomUUID();

    await db.execute(
        `INSERT INTO ai_assessments (
            id,
            citizen_id,
            photo_id,
            audio_id,
            input_hash,
            assessment_type,
            assessment_status,
            expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'Pending',
                  DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))`,
        [
            id,
            citizenId,
            input.photoId || null,
            input.audioId || null,
            createInputHash(input),
            input.source
        ]
    );

    return id;
}

async function getAssessment(id, citizenId) {
    const [rows] = await db.execute(
        `SELECT *
         FROM ai_assessments
         WHERE id = ?
         AND citizen_id = ?`,
        [id, citizenId]
    );

    return rows[0] || null;
}

async function saveAssessment(id, citizenId, results) {
    const json = value =>
        value == null ? null : JSON.stringify(value);

    const status = results.needsManualReview
        ? 'Review required'
        : 'Completed';

    const [result] = await db.execute(
        `UPDATE ai_assessments
         SET extraction_result = ?,
             image_result = ?,
             location_result = ?,
             authenticity_result = ?,
             duplicate_result = ?,
             priority_result = ?,
             needs_manual_review = ?,
             assessment_status = ?
         WHERE id = ?
         AND citizen_id = ?
         AND assessment_status = 'Pending'`,
        [
            json(results.extraction),
            json(results.image),
            json(results.location),
            json(results.authenticity),
            json(results.duplicate),
            json(results.priority),
            Boolean(results.needsManualReview),
            status,
            id,
            citizenId
        ]
    );

    return result.affectedRows === 1;
}

async function failAssessment(id, citizenId) {
    await db.execute(
        `UPDATE ai_assessments
         SET assessment_status = 'Failed'
         WHERE id = ?
         AND citizen_id = ?
         AND assessment_status = 'Pending'`,
        [id, citizenId]
    );
}

module.exports = {
    createInputHash,
    createAssessment,
    getAssessment,
    saveAssessment,
    failAssessment
};