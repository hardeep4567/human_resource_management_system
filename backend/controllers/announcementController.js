const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const { handleServerError, sendError, sendSuccess } = require('../utils/http');

const createAnnouncement = async (req, res) => {
  const { title, targetRole } = req.body;
  const content = req.body.content || req.body.message;

  if (typeof title !== 'string' || !title.trim() || typeof content !== 'string' || !content.trim()) {
    return sendError(res, 400, 'Title and announcement content are required');
  }

  try {
    const announcement = new Announcement({
      title: title.trim(),
      content: content.trim(),
      targetRole,
      postedBy: req.userId,
    });

    await announcement.save();
    await announcement.populate('postedBy', 'name role');

    return sendSuccess(res, {
      statusCode: 201,
      data: announcement,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

const getAllAnnouncements = async (req, res) => {
  try {
    const filter = ['admin', 'hr'].includes(req.role)
      ? {}
      : { targetRole: { $in: ['all', req.role] } };
    const announcements = await Announcement.find(filter)
      .populate('postedBy', 'name role')
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      data: announcements,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

const deleteAnnouncement = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid announcement ID');
  }

  try {
    const announcement = await Announcement.findByIdAndDelete(req.params.id);

    if (!announcement) {
      return sendError(res, 404, 'Announcement not found');
    }

    return sendSuccess(res, {
      message: 'Announcement deleted',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
};

module.exports = {
  createAnnouncement,
  getAllAnnouncements,
  deleteAnnouncement,
};
