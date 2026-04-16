import { Schema, model } from "mongoose";

const clockSchema = new Schema({
    clockin: [{ type: Date }],
    clockout: [{ type: Date }],
    clockList: [{
        clockin: { type: Date },
        clockout: { type: Date },
        checkout: { type: Number }
    }],
    cashier: { type: Schema.Types.ObjectId, ref: 'cashier'}
}, {timestamps: true})

export default model('clock', clockSchema)