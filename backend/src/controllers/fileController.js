const mongoose = require('mongoose');
const { getGridFSBucket } = require('../middleware/upload');

async function streamFile(req, res, next) {
  try {
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    const bucket = getGridFSBucket();
    const files = await bucket.find({ _id: fileId }).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ message: 'File not found' });
    }
    const file = files[0];
    res.set('Content-Type', file.contentType || 'application/octet-stream');
    res.set('Content-Disposition', `inline; filename="${file.filename}"`);
    bucket.openDownloadStream(fileId).pipe(res);
  } catch (err) {
    next(err);
  }
}

module.exports = { streamFile };
