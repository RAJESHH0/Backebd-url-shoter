const Link = require('../models/Link');
const Click = require('../models/Click');
const generateShortCode = require('../utils/generateShortCode');

const isValidUrl = (str) => {
  try {
    new URL(str);
    return true;
  } catch {
    return false;
  }
};

const createLink = async (req, res) => {
  try {
    const { originalUrl, customAlias, expiresInDays } = req.body;

    if (!originalUrl || !isValidUrl(originalUrl)) {
      return res.status(400).json({ error: 'A valid originalUrl is required' });
    }

    let shortCode = customAlias;

    if (shortCode) {
      const existing = await Link.findOne({ shortCode });
      if (existing) {
        return res.status(409).json({ error: 'That custom alias is already taken' });
      }
    } else {
      // Generate a unique code, retry on the rare collision
      let unique = false;
      while (!unique) {
        shortCode = generateShortCode();
        const existing = await Link.findOne({ shortCode });
        if (!existing) unique = true;
      }
    }

    const expiresAt = expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    const link = await Link.create({
      originalUrl,
      shortCode,
      owner: req.userId || null,
      expiresAt,
    });

    res.status(201).json({
      shortUrl: `${process.env.BASE_URL}/${link.shortCode}`,
      link,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create link', details: err.message });
  }
};

const listLinks = async (req, res) => {
  try {
    const links = await Link.find({ owner: req.userId }).sort({ createdAt: -1 });
    res.json({ links });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch links', details: err.message });
  }
};

const deleteLink = async (req, res) => {
  try {
    const link = await Link.findOne({ _id: req.params.id, owner: req.userId });
    if (!link) {
      return res.status(404).json({ error: 'Link not found' });
    }
    await link.deleteOne();
    await Click.deleteMany({ linkId: link._id });
    res.json({ message: 'Link deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete link', details: err.message });
  }
};

// The hot path: resolve short code -> redirect, log click asynchronously
const redirectToOriginal = async (req, res) => {
  try {
    const { shortCode } = req.params;

    const link = await Link.findOneAndUpdate(
      { shortCode },
      { $inc: { clicks: 1 } },
      { new: true }
    );

    if (!link) {
      return res.status(404).json({ error: 'Short link not found' });
    }

    if (link.expiresAt && link.expiresAt < new Date()) {
      return res.status(410).json({ error: 'This link has expired' });
    }

    // Fire-and-forget click logging so it never slows down the redirect
    Click.create({
      linkId: link._id,
      ip: req.ip,
      referrer: req.get('referrer') || req.get('referer') || null,
      userAgent: req.get('user-agent') || null,
    }).catch((err) => console.error('Click logging failed:', err.message));

    res.redirect(link.originalUrl);
  } catch (err) {
    res.status(500).json({ error: 'Redirect failed', details: err.message });
  }
};

module.exports = { createLink, listLinks, deleteLink, redirectToOriginal };
