const { ok } = require('./adminOperations.shared');
const workerService = require('../../services/worker.service');

async function listWorkers(req, res) {
    return ok(res, await workerService.listWorkers(req.user.id));
}

async function getWorker(req, res) {
    return ok(res, await workerService.getWorker(req.user.id, req.params.id));
}

async function createWorker(req, res) {
    return ok(res, await workerService.createWorker(req.user.id, req.body), 201);
}

async function editWorker(req, res) {
    return ok(res, await workerService.editWorker(req.user.id, req.params.id, req.body));
}

module.exports = { listWorkers, getWorker, createWorker, editWorker };
