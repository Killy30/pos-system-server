import { Schema, model } from "mongoose";

const checkoutSchema = new Schema({
    checkout: {type: Number},
    connected: {type: Boolean, default:false},
    nickname: {type: String},
    idConnection: {type: String},
    status: {type: Boolean, default:true},
    machine: {type: String},
    entryCode: {type: String},
    totalSaleToday: {type: Number},
    cash: {type: Number, default: 0},
    cashier: {type: String},
    checkoutRegisterConnected: {type: String},
    sales: [{type: Schema.Types.ObjectId, ref: 'sale'}],
    checkoutsRegister: [{type: Schema.Types.ObjectId, ref: 'checkoutRegister'}],
    store: {type: Schema.Types.ObjectId, ref: 'store'}
}, {timestamps: true})

export default model('checkout', checkoutSchema) 