const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    noteId: { type: Number, required: true },
    authorId: { type: Number, required: true },
    authorEmail: { type: String, required: true },
    text: { type: String, default: '', maxlength: 1000 },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

commentSchema.index({ noteId: 1, createdAt: 1 });
commentSchema.index({ parentId: 1 });

module.exports = mongoose.model('Comment', commentSchema);