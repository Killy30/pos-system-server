import Checkout from "../models/checkout.model.js";
import Sale from "../models/sales.model.js";
import Store from "../models/store.model.js";
import yesId from "yes-id";
import { formatDate } from "../functions/format.js";


export const createCheckout = async (req, res) => {
    const user = req.user;
    const data = req.body;

    console.log(data);
    

    try {
        const store = await Store.findOne({ user: user._id })
        const checkouts = await Checkout.find({ store: store._id })

        if (!checkouts){
            return res.status(401).json({
                message: 'Por favor refrescar e intentar nuevamente...' 
            })
        }

        const count = checkouts.length; 

        const newCheckout = new Checkout()
        newCheckout.nickname = data.nickname || '';
        newCheckout.checkout = count + 1;
        newCheckout.entryCode = yesId(4, `${count + 1}00`);
        newCheckout.store = store;
        store.checkouts.push(newCheckout);

        await store.save()
        await newCheckout.save()

        res.json({ message: `La caja #${count + 1} fue creado exitosamente` })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCheckouts = async(req, res) =>{
    try {
        const user = req.user;

        const store = await Store.findOne({ user: user._id })
        const checkouts = await Checkout.find({ store: store._id })

        if (!checkouts){
            return res.status(401).json({
                message: 'Por favor refrescar e intentar nuevamente...' 
            }) 
        }
        
        res.json({ checkouts })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCheckout = async(req, res) =>{
    try {
        const user = req.user;
        const id = req.params.id;
        
        if (!id){
            return res.status(401).json({
                message: 'Por favor refrescar e intentar nuevamente...'
            }) 
        }

        const checkout = await Checkout.findById({ _id: id })

        const checkoutSales = await Sale.find({checkout: checkout._id}).populate('cashier')

        const todaySales = checkoutSales.filter(sale => {
            const today = new Date(Date.now())
            const salesDate = new Date(sale.createdAt)
            return formatDate(today) == formatDate(salesDate)
        })

        // const paymentMethods = Object.groupBy(todaySales, ({ paymentMethod }) => paymentMethod)
        // const cash1 = paymentMethods.efectivo?.reduce((acc, sale) => acc = acc + parseFloat(sale.totalPrice), 0) ?? 0;
        // const cash_card = paymentMethods.efe_tar?.reduce((acc, sale) => acc = acc + parseFloat(sale.cash_card.cash), 0) ?? 0;
        // const cash = cash_card + cash1
        // console.log(cash);
        
        // checkout.cash = cash;
        // await checkout.save()

        res.json({ checkout, checkoutSales, todaySales })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

