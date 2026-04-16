import Checkout from "../models/checkout.model.js";
import Sale from "../models/sales.model.js";
import Store from "../models/store.model.js";
import yesId from "yes-id";
import { formatDate } from "../functions/format.js";


export const changeTypeTax = async (req, res) => {
    try {
        const user = req.user;
        const { type_tax } = req.body;

        if (!type_tax) {
            return res.status(401).json({
                message: 'Por favor refrescar para intentar nuevamente...'
            })
        }

        if (type_tax != 'Seleccional Impuesto...') {
            await Store.updateOne({ user: user._id }, {
                $set: {
                    config: { typeTax: type_tax }
                }
            })
        } else {
            await Store.updateOne({ user: user._id }, {
                $set: {
                    config: { typeTax: ''}
                }
            })
        }

        res.json({ message: 'La solicitud fue realizada exitosamente' })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const addTaxTo = async (req, res) => {
    try {
        const user = req.user;
        const { add_tax_to } = req.body;

        if (!add_tax_to) {
            return res.status(401).json({
                message: 'Por favor refrescar para intentar nuevamente...'
            })
        }

        await Store.updateOne({ user: user._id }, {
            $set: {
                config: { addTaxTo: add_tax_to }
            }
        })

        res.json({ message: 'La solicitud fue realizada exitosamente...' })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getTaxInfo = async (req, res) => {
    try {
        const user = req.user;

        const config_store = await Store.findOne({ user: user._id }, { config: 1, _id: 0})

        if (!config_store) {
            return res.status(401).json({
                message: 'Por favor refrescar e intentar nuevamente...'
            })
        }

        console.log('cantidad');
        

        res.json({ taxInfo: config_store })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}