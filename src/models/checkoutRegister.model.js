import { Schema, model } from "mongoose";

const checkoutRegisterSchema = new Schema({
    clockin: { type: Date },
    clockout: { type: Date },
    salesQty: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
    cashSales: { type: Number, default: 0 },
    cardSales: { type: Number, default: 0 },
    cashCheckout: { type: Number, default: 0 },
    discrepancy: { type: Number, default: 0 },
    cashIn: { type: Number, default: 0 },
    cashOut: { type: Number, default: 0 },
    cashInAnomaly: {
        cashInAnomaly: { type: Boolean, default: false },
        cashInCheckout: { type: Number},
        cashIn: { type: Number},
        discrepancy: { type: Number}
    },
    cashier: { type: Schema.Types.ObjectId, ref: 'cashier'},
    checkout: { type: Schema.Types.ObjectId, ref: 'checkout'}
}, {timestamps: true})

export default model('checkoutRegister', checkoutRegisterSchema)