const {
    db,
    ok,
    rows,
    visible
} = require('./adminOperations.shared');

const {
    metrics,
    sum,
    numbers
} = require('../../services/dashboard.service');

// Existing dashboard statistics
async function getDashboard(req, res) {
    const u = req.user.id;

    const [r] = await rows(
        db,
        `SELECT
            ${metrics},
            ${sum(
                "c.status IN ('Submitted','Returned')",
                'unassigned'
            )}
         FROM complaints c
         WHERE ${visible}
         AND c.master_id IS NULL`,
        [u, u]
    );

    ok(res, numbers(r));
}

// Department-wise statistics
async function getDepartmentStats(req, res) {
    const u = req.user.id;

    const data = await rows(
        db,
        `SELECT
            d.id AS departmentId,
            d.name AS department,

            ${metrics},

            ${sum(
                "c.status IN ('Submitted','Returned')",
                'unassigned'
            )}

         FROM departments d

         LEFT JOIN complaints c
            ON c.department_id = d.id
            AND c.master_id IS NULL
            AND (${visible})

         WHERE d.active = 1

         GROUP BY d.id, d.name
         ORDER BY d.id`,
        [u, u]
    );

    const result = data.map(row => {
        const {
            departmentId,
            department,
            ...stats
        } = row;

        return {
            departmentId: Number(departmentId),
            department,
            ...numbers(stats)
        };
    });

    ok(res, result);
}

module.exports = {
    getDashboard,
    getDepartmentStats
};