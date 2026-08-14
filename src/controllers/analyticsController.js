const Link = require('../models/Link');
const Click = require('../models/Click');

const getLinkStats = async (req, res) => {
  try {
    const link = await Link.findOne({ _id: req.params.id, owner: req.userId });
    if (!link) {
      return res.status(404).json({ error: 'Link not found' });
    }

    const recentClicks = await Click.find({ linkId: link._id })
      .sort({ timestamp: -1 })
      .limit(50);

    // Clicks per day for the last 30 days
    const clicksByDay = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]);

    // Top referrers
    const topReferrers = await Click.aggregate([
      { $match: { linkId: link._id, referrer: { $ne: null } } },
      { $group: { _id: '$referrer', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      link,
      totalClicks: link.clicks,
      clicksByDay,
      topReferrers,
      recentClicks,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats', details: err.message });
  }
};

module.exports = { getLinkStats };
