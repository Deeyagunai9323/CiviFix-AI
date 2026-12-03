const { ok } = require('./adminOperations.shared');
const service = require('../../services/assignment.service');

async function assignWorker(req, res) {
    return ok(res, await service.assignWorker(req.user.id, req.params.id, req.body), 201);
}

async function listAssignments(req, res) {
    return ok(res, await service.listAssignments(req.user.id));
}

async function getAssignment(req, res) {
    return ok(res, await service.getAssignment(req.user.id, req.params.id));
}

const changeAssignment = action => async (req, res) => {
    return ok(res, await service.changeAssignment(req.user.id, req.params.id, action, req.body));
};

module.exports = { assignWorker, listAssignments, getAssignment, changeAssignment };
