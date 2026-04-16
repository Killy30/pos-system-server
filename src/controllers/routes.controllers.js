import User from '../models/user.model.js'
import Product from '../models/product.model.js'
import Sale from '../models/sales.model.js'
import Cashier from '../models/cashiers.model.js'
import Checkout from '../models/checkout.model.js'
import Client from '../models/clients.model.js'
import SystemConfig from '../models/systemConfig.model.js'
import Category from '../models/category.model.js'

import { pagination } from '../functions/paginations.js'

import yesId from 'yes-id'


export const createBusiness = async (req, res) => {
    try {
        const user = req.user;
        const data = req.body;

        const systemConfig = await SystemConfig.findOne({ user: user._id })
        if (!systemConfig) return res.status(401).json({ message: 'Debes registrarte' })

        systemConfig.business_name = data.business_name;
        systemConfig.business_address = data.business_address;
        systemConfig.business_address2 = data.business_address2;
        systemConfig.business_number = data.business_number;
        systemConfig.business_type = data.business_type;

        systemConfig.admi_password = data.admi_password;

        await systemConfig.save()
        res.json({ systemConfig })
    } catch (error) {
        res.status(500).json({ message: 'Fala al crear el business', error })
    }
}

export const getBusinessInfo = async (req, res) => {
    try {
        const user = req.user;
        const systemConfig = await SystemConfig.findOne({ user: user._id })
        const systemx = await SystemConfig.find()
        if (!systemConfig) return res.status(401).json({ message: 'Debes registrarte' })

        res.json({ systemConfig })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}
