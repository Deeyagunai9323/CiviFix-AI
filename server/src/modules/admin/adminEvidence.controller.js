const { ok } = require('./adminOperations.shared');
const service = require('../../services/evidence.service');

async function addEvidence(req, res) {
    return ok(res, await service.addEvidence(req.user.id, req.params.id, req.body), 201);
}

async function listEvidence(req, res) {
    return ok(res, await service.listEvidence(req.user.id, req.params.id));
}

async function requestReview(req, res) {
    return ok(res, await service.requestReview(req.user.id, req.params.id, req.body), 201);
}

module.exports = { addEvidence, listEvidence, requestReview };
