const express     = require('express');
const router      = express.Router();
const dataService = require('../db/dataService');

router.get('/', async (req, res) => {
  try {
    const result = await dataService.getActivities();
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/retention', async (req, res) => {
  try {
    const { retention } = req.body || {};
    if (!['1d', '7d', '30d'].includes(retention)) {
      return res.status(400).json({ error: 'Retention must be 1d (1 day), 7d (1 week), or 30d (1 month max).' });
    }
    const result = await dataService.updateActivityRetention(retention);
    res.json({
      ...result,
      message: 'Auto-delete retention policy updated.'
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const result = await dataService.clearActivities();
    res.json({
      ...result,
      message: 'Activity history cleared.'
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
