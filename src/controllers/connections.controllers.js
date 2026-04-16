import yesId from "yes-id"
import User from '../models/user.model.js'
import Cashier from '../models/cashiers.model.js'
import Checkout from '../models/checkout.model.js'
import SystemConfig from '../models/systemConfig.model.js'
import Clock from "../models/clock.model.js"
import CheckoutRegister from "../models/checkoutRegister.model.js"
import Sales from "../models/sales.model.js"
import CashWithdrawal from "../models/cashWithdrawal.model.js"

export const connections = async (req, res) => {
    const user = req.user;
    const data = req.body;

    try {
        const systemConfig = await SystemConfig.findOne({ user: user._id })
        const myUser = await User.findOne({ _id: user._id })

        if (!myUser) return res.status(401).json({ message: 'Debes registrarte' })
        if (!data) return res.status(401).json({ message: 'Debes registrarte' })

        if (data.user == 'admin') {
            if (data.code == systemConfig.admi_password) {
                const token = yesId()
                
                const checkout = (data.checkoutId   == 'Seleccional caja') 
                ? undefined 
                : await Checkout.findById({ _id: data.checkoutId })
                
                if(checkout){
                    if (checkout.connected) {
                        return res.status(401).json({
                            connected: false,
                            message: 'Esta caja ya esta conectada, por favor seleccionar otra caja..'
                        })
                    }

                    checkout.connected = true;
                    checkout.cashier = `admin`
                    await checkout.save()
                }

                
                myUser.admin_connections.push({
                    token: token, checkoutId: checkout?._id
                })
                
                console.log(checkout);
                await myUser.save()

                return res.json({
                    typeUser: 'admin',
                    connected: true,
                    token: token,
                    fullName: 'admin',
                    _id: myUser._id,
                    checkoutConnected: {
                        checkout: checkout?.checkout,
                        _id: checkout?._id
                    }
                })
            } else {
                return res.status(401).json({
                    connected: false,
                    message: 'Contraseña incorrecta'
                })
            }
        } else {

            if (!data.user || !data.checkoutId) {
                return res.status(401).json({
                    connected: false, message: 'Hubo u error al intentar entrar los datos del cajero.'
                })
            }
            
            const cashier = await Cashier.findById({ _id: data.user })
            const checkout = await Checkout.findById({ _id: data.checkoutId })
            const clocks = await Clock.find({ cashier: cashier._id })

            if (cashier.id_code != data.code) {
                return res.status(401).json({
                    connected: false,
                    message: 'Codigo incorrecto'
                })
            }

            if (data.checkoutId == 'Seleccional caja' ||  data.checkoutId == '') {
                return res.status(401).json({
                    connected: false,
                    message: 'Por favor seleccionar caja...'
                })
            }
            
            if (cashier.connected) {
                return res.status(401).json({
                    connected: false,
                    message: 'Este usuario ya se encuatra conectado...'
                })
            }

            if (checkout.connected) {
                return res.status(401).json({
                    connected: false,
                    message: 'Esta caja ya esta conectada, por favor seleccionar otra caja..'
                })
            }

            const datex = formatDate(data.date)
            const date = new Date(data.date)
            const token = yesId(15)
            
            // checkout register open
            const newCheckoutRegister = new CheckoutRegister()

            newCheckoutRegister.clockin = date;
            newCheckoutRegister.cashIn = data.cashIn;
            newCheckoutRegister.cashier = cashier;
            newCheckoutRegister.checkout = checkout;

            // anomaly in checkout register
            if(data.cashIn != checkout.cash){
                newCheckoutRegister.cashInAnomaly.cashInAnomaly = true;
                newCheckoutRegister.cashInAnomaly.cashInCheckout = checkout.cash;
                newCheckoutRegister.cashInAnomaly.cashIn = data.cashIn;
                newCheckoutRegister.cashInAnomaly.discrepancy = data.cashIn - checkout.cash;

            }

            checkout.checkoutRegisterConnected = newCheckoutRegister._id;
            checkout.checkoutsRegister.push(newCheckoutRegister)
            cashier.checkoutRegister = newCheckoutRegister._id

            cashier.connected = true;
            cashier.checkout = { checkout: checkout.checkout, id: checkout._id }
            checkout.connected = true;
            checkout.cashier = `${cashier.name} ${cashier.lastName}`

            myUser.cashiers_connections.push({
                token: token, id: cashier._id
            })

            // clock in

            const isClockToday = clocks.find(clock => {
                return formatDate(clock.createdAt) == datex;
            })

            if (!isClockToday) {
                const newClock = new Clock();
                newClock.clockin.push(date);
                newClock.clockList.push({ clockin: date, checkout: checkout.checkout });
                newClock.cashier = cashier;
                cashier.clocks = newClock;
                
                await newClock.save()
            } else {
                isClockToday.clockin.push(date)
                isClockToday.clockList.push({ clockin: date, checkout: checkout.checkout })
                isClockToday.checkout = checkout.checkout
    
                await isClockToday.save()
            }
            
            await newCheckoutRegister.save()
            await checkout.save()
            await cashier.save()
            await myUser.save()

            return res.json({
                typeUser: 'user',
                connected: true,
                token: token,
                userConnected: {
                    fullName: `${cashier.name} ${cashier.lastName}`,
                    _id: cashier._id,
                },
                checkoutConnected: {
                    checkout: checkout.checkout,
                    _id: checkout._id
                }
            })
        }
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}


export const disconnections = async (req, res) => {
    try {
        const user = req.user;
        const data = req.body;
    
        const systemConfig = await SystemConfig.findOne({ user: user._id })
        const myUser = await User.findById({ _id: user._id })
        
        if (!myUser) return res.status(401).json({ message: 'Debes registrarte' })
        if (!data) return res.status(401).json({ message: 'Debes registrarte' })
        
        if (data.userId == user._id) {
            const index = myUser.admin_connections.findIndex(element => element.token == data.token)
            
            if(index != -1){
                const token = myUser.admin_connections.find(element => element.token == data.token)
                if(token.checkoutId){
                    await Checkout.updateOne({ _id: token.checkoutId }, {
                        $set: {
                            connected: false,
                            cashier: '',
                            checkoutRegisterConnected: ''
                        }
                    })
                }
            }else{
                return res.json({
                    connected: false,
                    token:null,
                    message: 'Token no encontrado'
                })
            }

            myUser.admin_connections.splice(index, 1)
        
            await myUser.save()

            return res.json({
                connected: false,
                token:null,
                message: 'Admin desconectado'
            })
        } else {
            
            if (!data.userId || !data.checkoutId) {
                return res.status(401).json({ message: 'Por favor refrescar y volver a repetir la operacion' })
            }

            const cashier = await Cashier.findById({ _id: data.userId })
            const checkout = await Checkout.findById({ _id: data.checkoutId })
            const checkoutRegister = await CheckoutRegister.findById({_id: checkout.checkoutRegisterConnected})
            const clocks = await Clock.find({ cashier: cashier._id })

            if (!cashier || !checkout || !checkoutRegister || !clocks) {
                return res.status(401).json({ message: 'Por favor refrescar y volver a repetir la operacion' })
            }

            const datex = formatDate(data.date)
            const date = new Date(data.date)

            // checkout register closing
            checkoutRegister.clockout = date;
            checkoutRegister.cashOut = data.cashOut;
            checkoutRegister.salesQty = data.salesQty;
            checkoutRegister.totalSales = data.totalSales;
            checkoutRegister.cashSales = data.cashSales;
            checkoutRegister.cardSales = data.cardSales;
            checkoutRegister.discrepancy = data.discrepancy;
            checkoutRegister.cashCheckout = data.cashCheckout;
            
            if(data.cashwithdrawal){
                checkout.cash = 0
                await checkout.save()
            }

            const token_index = myUser.cashiers_connections.findIndex(token => token.token == data.token)
            const isClockToday = clocks.find(clock => formatDate(clock.createdAt) == datex)

            await Cashier.updateOne({ _id: data.userId }, {
                $set: {
                    connected: false,
                    checkout: {checkout: '', id: ''},
                    checkoutRegister: ''
                }
            })

            await Checkout.updateOne({ _id: data.checkoutId }, {
                $set: {
                    connected: false,
                    cashier: '',
                    checkoutRegisterConnected: ''
                }
            })

            await checkoutRegister.save()

            if(token_index != -1){
                myUser.cashiers_connections.splice(token_index, 1)
                await myUser.save()
            }else{
                return res.json({
                    connected: false,
                    token:null,
                    message: 'Token no encontrado'
                })
            }

            if(!isClockToday){
                return res.json({
                    connected: false,
                    token:null,
                    message: 'Usuario desconectado'
                })
            }

            isClockToday.clockout.push(date)
            const lastClock = isClockToday.clockList[isClockToday.clockList.length - 1]
            lastClock.clockout = date

            await isClockToday.save()

            return res.json({
                connected: false,
                token:null,
                message: 'Usuario desconectado'
            })
        }
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const disconnectionsByAdmin = async(req, res) => {
    const user = req.user;
    const data = req.body;

    if (!data.userId || !user) {
        return res.status(401).json({ message: 'Hubo un error, por favor intentar nuevamente' })
    }
        
    
    try {
        const myUser = await User.findOne({ _id: user._id })
        const cashier = await Cashier.findById({ _id: data.userId})

        await Checkout.updateOne({ _id:  cashier.checkout.id}, {
            $set: {
                connected: false,
                cashier: ''
            }
        })

        await Cashier.updateOne({ _id: data.userId }, {
            $set: {
                connected: false,
                checkout: { checkout: '', id: '' }
            }
        })


        const token_index = myUser.cashiers_connections.findIndex(token => token.id == cashier._id)

        if (token_index != -1) {
            myUser.cashiers_connections.splice(token_index, 1)
        } else {
            return res.json({
                connected: false,
                token: null,
                message: 'Token no encontrado'
            })
        }

        await myUser.save()
            
        //checkout
        const clocks = await Clock.find({ cashier: cashier._id })

        const datex = formatDate(data.date)
        const date = new Date(data.date)

        const isClockToday = clocks.find(clock => {
            return formatDate(clock.createdAt) == datex
        })

        if (!isClockToday) {
            return res.json({
                connected: false,
                token: null,
                message: 'Usuario desconectado'
            })
        }

        isClockToday.clockout.push(date)
        const lastClock = isClockToday.clockList[isClockToday.clockList.length - 1]
        lastClock.clockout = date

        await isClockToday.save()

        return res.json({
            connected: false,
            token: null,
            message: 'Usuario desconectado'
        })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getConnections = async(req, res) => {
    const user = req.user;
    const data = JSON.parse(req.params.data)

    try {
        const myUser = await User.findById({ _id: user._id })
        const systemConfig = await SystemConfig.findOne({ user: user._id })
        
        if (!myUser) return res.status(401).json({ message: 'Debes registrarte' })
        if (!data) return res.status(401).json({ message: 'No connection yet' })

        if(data.admin_token){
            const admin_token = myUser.admin_connections.find(token => token.token == data.admin_token)

            if(admin_token){
                const checkout = (!admin_token.checkoutId) 
                ? undefined 
                : await Checkout.findById({ _id: admin_token.checkoutId })

                return res.json({
                    typeUser: 'admin',
                    token: admin_token.token,
                    connected: true,
                    fullName: 'admin',
                    _id: myUser._id,
                    checkoutConnected: {
                        checkout: checkout?.checkout,
                        _id: checkout?._id
                    }
                })
            }else{
                return res.json({
                    typeUser: 'admin',
                    token: null,
                    connected: false,
                    fullName: 'admin',
                    _id: null
                })
            }
        }else if(data.clock_token){
         
            const token = myUser.cashiers_connections.find((token) => token.token == data.clock_token)
            
            if(token){
                const cashier = await Cashier.findById({_id: token.id})
                const checkout = await Checkout.findById({_id: cashier.checkout.id})

                return res.json({
                    typeUser: 'user',
                    connected: true,
                    token: token.token,
                    userConnected: {
                        fullName: `${cashier.name} ${cashier.lastName}`,
                        _id: cashier._id,
                    },
                    checkoutConnected: {
                        checkout: checkout.checkout,
                        _id: checkout._id
                    }
                })
            }else{
                return res.json({
                    typeUser: 'user',
                    connected: false,
                    token: null,
                    message: 'Token no encontrado'
                })
            }
        }else{
            return res.json({
                connected: false,
                token: null,
                message: 'Token no encontrado'
            })
        }
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getClocks = async (req, res) => {
    try {
        const user = req.user;
        const cashier_id = req.params.id
        
        if (!cashier_id) return res.status(401).json({ message: 'Debes registrarte' })

        const clocks = await Clock.find({ cashier: cashier_id })
        
        res.json({ clocks })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCheckoutRegisterInfo = async (req, res) => {
    try {
        const user = req.user;
        const checkout_id = req.params.id
        
        if (!checkout_id || checkout_id == '-') return res.status(401).json({ message: 'Debes registrarte' })
        
        const checkout = await Checkout.findById({ _id: checkout_id })
        const checkoutRegister = await CheckoutRegister.findById({ _id: checkout.checkoutRegisterConnected })
        const sales = await Sales.find({checkout: checkout._id })

        const salesCheckoutRegister = sales.filter((sale) => {
            let date1 = new Date(sale.createdAt)
            let date2 = new Date(checkoutRegister.clockin)

            return date1 > date2
        })

        const checkoutRegisterInfo = {}

        const paymentMethods = Object.groupBy(salesCheckoutRegister, ({ paymentMethod }) => paymentMethod)

        checkoutRegisterInfo.salesQty = salesCheckoutRegister.length;
        checkoutRegisterInfo.totalSales = salesCheckoutRegister.reduce((acc, sale) => acc = acc + parseFloat(sale.totalPrice), 0) ?? 0.00;
        checkoutRegisterInfo.cashSales = paymentMethods.efectivo?.reduce((acc, sale) => acc = acc + parseFloat(sale.totalPrice), 0) ?? 0.00;
        checkoutRegisterInfo.cardSales = paymentMethods.tarjeta?.reduce((acc, sale) => acc = acc + parseFloat(sale.totalPrice), 0) ?? 0.00;
        checkoutRegisterInfo.cashIn = checkoutRegister.cashIn;

        
        res.json({ checkoutRegisterInfo })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCheckoutsRegister = async (req, res) => {
    try {
        const user = req.user;
        const checkout_id = req.params.id

        if (!checkout_id) return res.status(401).json({ message: 'Debes registrarte' })

        const checkoutsRegister = await CheckoutRegister.find({ checkout: checkout_id }).populate({
            path: 'cashier', select: 'name lastName'
        })

        res.json({ checkoutsRegister })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCheckoutRegister = async (req, res) => {
    try {
        const user = req.user;
        const id = req.params.id
        
        if (!id) return res.status(401).json({ message: 'Debes registrarte' })

        const checkoutRegister = await CheckoutRegister.findById({ _id: id }).populate({
            path: 'cashier', select: 'name lastName'
        })
        
        res.json({ checkoutRegister })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const withdrawalCashFromCheckout = async (req, res) => {
    try {
        const user = req.user;
        const data = req.body;

        if (!data) return res.status(401).json({ message: 'Debes registrarte' })
        if (!data.checkoutId) {
            return res.status(401).json({ message: 'Por favor seleccionar la caja que deseas retirar efectivo...' })
        }
        if (!data.totalWithdrawal || data.totalWithdrawal == ''){
            return res.status(401).json({ message: 'Debes colocar la cantidad de efectivo a retirar...' })
        }

        const checkout = await Checkout.findById({ _id: data.checkoutId });

        if(data.totalWithdrawal > checkout.cash) {
            return res.status(401).json({
                message: 'El efectivo a retirar es mayor que su saldo actual en caja...' 
            })
        }

        const newCashWithdrawal = new CashWithdrawal();

        newCashWithdrawal.withdrawalAllCash = data.withdrawalAllCash;
        newCashWithdrawal.checkout = checkout.checkout;
        newCashWithdrawal.checkoutCash = checkout.cash;
        newCashWithdrawal.user = user._id

        if(data.withdrawalAllCash){
            newCashWithdrawal.totalWithdrawal = checkout.cash;
            checkout.cash = 0;
        }else{
            newCashWithdrawal.totalWithdrawal = data.totalWithdrawal;
            const total = checkout.cash - data.totalWithdrawal;
            checkout.cash = total
        }
        
        await checkout.save()
        await newCashWithdrawal.save()
        
        res.json({
            cash: checkout.cash,
            message: 'El retiro de efectivo de la caja fue exitosa' 
        })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCashWithdrawals = async (req, res) => {
    try {
        const user = req.user;
        
        if (!user) return res.status(401).json({ message: 'Debes registrarte' })

        const cashWithdrawals = await CashWithdrawal.find({ user: user._id });
        
        res.json({ cashWithdrawals })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}

export const getCashWithdrawal = async (req, res) => {
    const id = req.params.id;

    try {
        const user = req.user;
        
        if (!id) return res.status(401).json({ message: 'Debes registrarte' })

        const checkout = await Checkout.findById({ _id: id });
        const cashWithdrawals = await CashWithdrawal.find({ user: user._id });

        const checkout_withdrawal = cashWithdrawals.filter(withdrawal => {
            return withdrawal.checkout == checkout.checkout;
        })
        
        res.json({ checkout_withdrawal })
    } catch (error) {
        res.status(500).json({
            message: 'La solicitud ha fallado por favor intentarlo nuevamente',
            error
        })
    }
}


function formatDate(date) {
    return new Date(date).toLocaleDateString("en-US")
}