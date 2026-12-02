import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    text: { type: String, required: true, max: 1000 },
  },
  { timestamps: true }
);

const Message = mongoose.model('Message', messageSchema);
export default Message;
