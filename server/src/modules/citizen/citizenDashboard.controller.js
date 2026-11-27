const db = require("../../config/database");

/*
|--------------------------------------------------------------------------
| GET CITIZEN DASHBOARD
|--------------------------------------------------------------------------
| GET /api/citizen/dashboard
|
| Requires:
| Authorization: Bearer <JWT>
|--------------------------------------------------------------------------
*/

const getCitizenDashboard = async (req, res) => {
  try {
    const citizenId = req.user?.id;

    if (!citizenId) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication data",
      });
    }

    // ============================================================
    // 1. GET CITIZEN PROFILE
    // ============================================================

    const [citizenRows] = await db.query(
      `
      SELECT
        id,
        full_name,
        email,
        phone,
        address,
        profile_image,
        status,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [citizenId]
    );

    if (citizenRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Citizen account not found",
      });
    }

    const citizen = citizenRows[0];

    // ============================================================
    // 2. COMPLAINT STATISTICS
    // ============================================================

    const [totalRows] = await db.query(
      `
      SELECT COUNT(*) AS totalComplaints
      FROM complaints
      WHERE citizen_id = ?
      `,
      [citizenId]
    );

    const [inProgressRows] = await db.query(
      `
      SELECT COUNT(*) AS inProgress
      FROM complaints
      WHERE citizen_id = ?
      AND status IN (
        'SUBMITTED',
        'UNDER_REVIEW',
        'ASSIGNED',
        'IN_PROGRESS'
      )
      `,
      [citizenId]
    );

    const [resolvedRows] = await db.query(
      `
      SELECT COUNT(*) AS resolved
      FROM complaints
      WHERE citizen_id = ?
      AND status = 'RESOLVED'
      `,
      [citizenId]
    );

    // ============================================================
    // 3. RECENT COMPLAINTS
    // ============================================================
    //
    // category_id is joined with complaint_categories so the
    // frontend receives the actual category name.
    //
    // address is used instead of "location" because that is the
    // actual column in your complaints table.
    // ============================================================

    const [recentComplaints] = await db.query(
      `
      SELECT
        c.id,
        c.complaint_number,
        c.title,
        cc.category_name AS category,
        c.severity,
        c.priority,
        c.status,
        c.address,
        c.latitude,
        c.longitude,
        c.created_at,
        c.updated_at
      FROM complaints c
      LEFT JOIN complaint_categories cc
        ON c.category_id = cc.id
      WHERE c.citizen_id = ?
      ORDER BY c.created_at DESC
      LIMIT 5
      `,
      [citizenId]
    );

    // ============================================================
    // 4. GET NOTIFICATIONS
    // ============================================================

    const [notifications] = await db.query(
      `
      SELECT
        id,
        complaint_id,
        title,
        message,
        notification_type,
        is_read,
        created_at
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 5
      `,
      [citizenId]
    );

    // ============================================================
    // 5. UNREAD NOTIFICATION COUNT
    // ============================================================

    const [unreadRows] = await db.query(
      `
      SELECT COUNT(*) AS unreadCount
      FROM notifications
      WHERE user_id = ?
      AND is_read = 0
      `,
      [citizenId]
    );

    // ============================================================
    // 6. PREPARE DASHBOARD DATA
    // ============================================================

    const dashboard = {
      citizen: {
        id: citizen.id,
        fullName: citizen.full_name,
        email: citizen.email,
        phone: citizen.phone,
        address: citizen.address,
        profileImage: citizen.profile_image,
        status: citizen.status,
        createdAt: citizen.created_at,
      },

      stats: {
        totalComplaints: Number(
          totalRows[0]?.totalComplaints || 0
        ),

        inProgress: Number(
          inProgressRows[0]?.inProgress || 0
        ),

        resolved: Number(
          resolvedRows[0]?.resolved || 0
        ),

        averageResponse: "0d",
      },

      recentComplaints,

      notifications,

      unreadNotifications: Number(
        unreadRows[0]?.unreadCount || 0
      ),
    };

    // ============================================================
    // 7. SEND RESPONSE
    // ============================================================

    return res.status(200).json({
      success: true,
      message: "Citizen dashboard loaded successfully",
      dashboard,
    });
  } catch (error) {
    console.error(
      "Citizen dashboard error:",
      error.message
    );

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to load citizen dashboard",
      error: error.message,
    });
  }
};

module.exports = {
  getCitizenDashboard,
};