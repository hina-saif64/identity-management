import { Router } from 'express';

const router = Router();

/**
 * GET /api/ai/agent/dashboard
 * The host application must set app.locals.hyperionAgentDashboardProvider
 * to an async function returning the documented dashboard payload.
 */
router.get('/', async (req, res) => {
  try {
    const provider = req.app.locals.hyperionAgentDashboardProvider;
    if (typeof provider !== 'function') {
      return res.status(503).json({
        error: 'Hyperion dashboard data provider is not configured.',
        code: 'DASHBOARD_PROVIDER_NOT_CONFIGURED',
      });
    }

    const data = await provider(req);
    if (!data || typeof data !== 'object') {
      return res.status(502).json({ error: 'Dashboard provider returned an invalid payload.' });
    }

    return res.json({ ...data, generatedAt: data.generatedAt || new Date().toISOString() });
  } catch (error) {
    console.error('[Hyperion AI dashboard] data retrieval failed:', error);
    return res.status(500).json({ error: 'Unable to load Hyperion AI dashboard data.' });
  }
});

export default router;
