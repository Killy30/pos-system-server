import { model, Schema } from "mongoose";

const storeSchema = new Schema({
    storeName: { type: String },
    storeType: { type: String },
    phoneNumber: { type: Number },
    address: { type: String },
    address2: { type: String },
    config: { 
        typeTax: { type: String, default: '' },
        addTaxTo: { type: String, default: '2' }
    },
    categorys: [{ type: Schema.Types.ObjectId, ref: 'category'}],
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    products: [{ type: Schema.Types.ObjectId, ref: 'product'}],
    sales: [{ type: Schema.Types.ObjectId, ref: 'sale'}],
    cashiers: [{ type: Schema.Types.ObjectId, ref: 'cashier'}],
    clients: [{ type: Schema.Types.ObjectId, ref: 'client'}],
    checkouts: [{ type: Schema.Types.ObjectId, ref: 'checkout'}]
})

export default model('store', storeSchema)