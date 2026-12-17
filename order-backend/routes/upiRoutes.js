const express = require('express');
const router = express.Router();
const UpiNumber = require('../models/UpiNumber');

const DEFAULT_UPI_NUMBERS = [
  '9985330008@Chary',
  '9985330004@Swathi',
  'globalmarketingsolutions@idbi',
  '9985403636@Vinay'
];

// GET all UPI numbers (defaults + saved custom entries from DB)
router.get('/', async (req, res) => {
  try {
    const customUpis = await UpiNumber.find().sort({ createdAt: 1 }).lean();
    const customValues = customUpis.map((u) => u.value).filter(Boolean);
    const merged = Array.from(new Set([...DEFAULT_UPI_NUMBERS, ...customValues]));
    res.json(merged);
  } catch (err) {
    console.error('Error fetching UPI numbers from DB:', err);
    res.json(DEFAULT_UPI_NUMBERS);
  }
});

// POST a new custom UPI mobile number / ID into DB
router.post('/', async (req, res) => {
  try {
    const rawValue = req.body.upiNumber || req.body.value || '';
    const trimmed = String(rawValue).trim();

    if (!trimmed) {
      return res.status(400).json({ success: false, error: 'UPI number or ID is required' });
    }

    await UpiNumber.findOneAndUpdate(
      { value: trimmed },
      { value: trimmed },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const customUpis = await UpiNumber.find().sort({ createdAt: 1 }).lean();
    const customValues = customUpis.map((u) => u.value).filter(Boolean);
    const merged = Array.from(new Set([...DEFAULT_UPI_NUMBERS, ...customValues]));

    res.status(201).json({
      success: true,
      upiNumber: trimmed,
      upiNumbers: merged,
    });
  } catch (err) {
    console.error('Error saving custom UPI number:', err);
    res.status(500).json({ success: false, error: 'Failed to save UPI number' });
  }
});

module.exports = router;
