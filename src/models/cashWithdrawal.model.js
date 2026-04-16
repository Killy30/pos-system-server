import { Schema, model } from "mongoose";

const cashWithdrawalSchema = new Schema({
    checkoutCash: {type: Number},
    withdrawalAllCash: {type: Boolean},
    checkout: {type: String},
    totalWithdrawal: {type: Number},
    user: {type: String}
}, {timestamps: true})

export default model('cashWithdrawal', cashWithdrawalSchema) 