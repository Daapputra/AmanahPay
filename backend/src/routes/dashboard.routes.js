const express = require('express');
const { getPool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');

const router = express.Router();

async function buildAggregateStats(pool) {
  const txRes = await pool.query(
    `SELECT ziswaf_type, amount, payment_status, created_at
     FROM transactions`
  );
  const distRes = await pool.query(
    `SELECT d.amount, d.disbursement_status, d.disbursed_at, c.ziswaf_type
     FROM distributions d
     JOIN zakat_categories c ON c.id = d.category_id`
  );

  let totalZakat = 0;
  let totalInfakSedekah = 0;
  let totalWakaf = 0;
  let totalTransactions = txRes.rowCount;
  let verifiedTransactions = 0;

  const byType = {
    zakat: { collected: 0, distributed: 0 },
    infak: { collected: 0, distributed: 0 },
    sedekah: { collected: 0, distributed: 0 },
    wakaf: { collected: 0, distributed: 0 },
  };

  for (const row of txRes.rows) {
    const amount = Number(row.amount || 0);
    if (row.payment_status === 'verified') {
      verifiedTransactions += 1;
      if (row.ziswaf_type === 'zakat') totalZakat += amount;
      if (row.ziswaf_type === 'infak' || row.ziswaf_type === 'sedekah') totalInfakSedekah += amount;
      if (row.ziswaf_type === 'wakaf') totalWakaf += amount;
      if (byType[row.ziswaf_type]) {
        byType[row.ziswaf_type].collected += amount;
      }
    }
  }

  let totalDistributedAmount = 0;
  let totalDistributionsCount = 0;

  for (const row of distRes.rows) {
    if (row.disbursement_status === 'completed') {
      const amount = Number(row.amount || 0);
      totalDistributedAmount += amount;
      totalDistributionsCount += 1;
      if (byType[row.ziswaf_type]) {
        byType[row.ziswaf_type].distributed += amount;
      }
    }
  }

  const chartSeries = Object.entries(byType).map(([type, vals]) => ({
    label: type.charAt(0).toUpperCase() + type.slice(1),
    type,
    collected: vals.collected,
    distributed: vals.distributed,
    available: Math.max(0, vals.collected - vals.distributed),
  }));

  // Sisa saldo aktual per sumber kas (Terkumpul Terverifikasi - Tersalurkan)
  const availableZakat = Math.max(0, byType.zakat.collected - byType.zakat.distributed);
  const availableInfak = Math.max(0, byType.infak.collected - byType.infak.distributed);
  const availableSedekah = Math.max(0, byType.sedekah.collected - byType.sedekah.distributed);
  const availableInfakSedekah = availableInfak + availableSedekah;
  const availableWakaf = Math.max(0, byType.wakaf.collected - byType.wakaf.distributed);

  return {
    // Saldo kas aktif (otomatis berkurang saat dana disalurkan ke mustahik)
    totalZakat: availableZakat,
    totalInfakSedekah: availableInfakSedekah,
    totalWakaf: availableWakaf,
    totalAvailable: availableZakat + availableInfakSedekah + availableWakaf,
    // Total bruto terkumpul historis
    grossZakat: totalZakat,
    grossInfakSedekah: totalInfakSedekah,
    grossWakaf: totalWakaf,
    totalCollected: totalZakat + totalInfakSedekah + totalWakaf,
    totalTransactions,
    verifiedTransactions,
    totalDistributedAmount,
    totalDistributionsCount,
    chartSeries,
  };
}

// GET /api/dashboard/public-summary (HANYA data agregat anonim, nol PII / nol kondisi ekonomi)
router.get('/public-summary', async (_req, res) => {
  try {
    const pool = getPool();
    const summary = await buildAggregateStats(pool);
    return res.json({
      privacyNotice:
        'Ringkasan agregat publik ini dianonimkan sepenuhnya (Prinsip Hifz al-Irdh & Larangan Tajassus). Identitas muzakki dan kondisi ekonomi mustahik tidak pernah dipublikasikan.',
      summary,
    });
  } catch (err) {
    console.error('Public summary error:', err);
    return res.status(500).json({ error: 'Gagal memuat ringkasan publik.' });
  }
});

// GET /api/dashboard/stats (Role-specific stats)
router.get('/stats', authenticateJWT, async (req, res) => {
  try {
    const pool = getPool();
    const globalSummary = await buildAggregateStats(pool);

    if (req.user.role === 'admin') {
      const pendingTx = await pool.query(
        "SELECT COUNT(*) AS cnt FROM transactions WHERE payment_status = 'pending'"
      );
      const pendingApps = await pool.query(
        "SELECT COUNT(*) AS cnt FROM assistance_applications WHERE status IN ('submitted', 'under_review')"
      );
      const pendingPrivacy = await pool.query(
        "SELECT COUNT(*) AS cnt FROM privacy_requests WHERE status = 'pending'"
      );
      const muzakkiCount = await pool.query('SELECT COUNT(*) AS cnt FROM muzakki_profiles');
      const mustahikCount = await pool.query('SELECT COUNT(*) AS cnt FROM mustahik_profiles');

      return res.json({
        role: 'admin',
        summary: globalSummary,
        adminMetrics: {
          pendingTransactions: Number(pendingTx.rows[0].cnt),
          pendingApplications: Number(pendingApps.rows[0].cnt),
          pendingPrivacyRequests: Number(pendingPrivacy.rows[0].cnt),
          totalMuzakki: Number(muzakkiCount.rows[0].cnt),
          totalMustahik: Number(mustahikCount.rows[0].cnt),
        },
      });
    }

    if (req.user.role === 'muzakki') {
      const [myTx, catRes] = await Promise.all([
        pool.query(
          `SELECT id, receipt_number, category_id, ziswaf_type, amount, payment_method, payment_status, created_at
           FROM transactions
           WHERE muzakki_user_id = $1
           ORDER BY created_at DESC`,
          [req.user.id]
        ),
        pool.query('SELECT id, name FROM zakat_categories'),
      ]);
      const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c.name]));

      let myTotalZakat = 0;
      let myTotalInfakSedekah = 0;
      let myTotalWakaf = 0;

      for (const row of myTx.rows) {
        if (row.payment_status === 'verified') {
          const amt = Number(row.amount);
          if (row.ziswaf_type === 'zakat') myTotalZakat += amt;
          else if (row.ziswaf_type === 'wakaf') myTotalWakaf += amt;
          else myTotalInfakSedekah += amt;
        }
      }

      return res.json({
        role: 'muzakki',
        summary: globalSummary,
        personal: {
          myTotalZakat,
          myTotalInfakSedekah,
          myTotalWakaf,
          myTotalDonated: myTotalZakat + myTotalInfakSedekah + myTotalWakaf,
          myTransactionsCount: myTx.rowCount,
          recentTransactions: myTx.rows.slice(0, 5).map((r) => ({
            ...r,
            category_name: catMap[r.category_id] || '-',
          })),
        },
      });
    }

    // Mustahik
    const [myApps, myDist, catRes] = await Promise.all([
      pool.query(
        `SELECT id, application_code, category_id, requested_amount, urgency_level, purpose_summary, status, created_at
         FROM assistance_applications
         WHERE mustahik_user_id = $1
         ORDER BY created_at DESC`,
        [req.user.id]
      ),
      pool.query(
        `SELECT id, distribution_code, category_id, amount, disbursement_method, disbursement_status, disbursed_at
         FROM distributions
         WHERE mustahik_user_id = $1
         ORDER BY disbursed_at DESC`,
        [req.user.id]
      ),
      pool.query('SELECT id, name FROM zakat_categories'),
    ]);
    const catMap = Object.fromEntries(catRes.rows.map((c) => [c.id, c.name]));

    const totalReceived = myDist.rows
      .filter((d) => d.disbursement_status === 'completed')
      .reduce((acc, d) => acc + Number(d.amount), 0);

    return res.json({
      role: 'mustahik',
      summary: globalSummary,
      personal: {
        totalApplications: myApps.rowCount,
        totalReceivedAmount: totalReceived,
        totalDistributionsCount: myDist.rowCount,
        recentApplications: myApps.rows.slice(0, 5).map((r) => ({
          ...r,
          category_name: catMap[r.category_id] || '-',
        })),
        recentDistributions: myDist.rows.slice(0, 5).map((r) => ({
          ...r,
          category_name: catMap[r.category_id] || '-',
        })),
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    return res.status(500).json({ error: 'Gagal memuat statistik dashboard.' });
  }
});

module.exports = router;
