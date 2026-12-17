const mongoose = require('mongoose');

const upiNumberSchema = new mongoose.Schema(
  {
    value: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UpiNumber', upiNumberSchema);
