import { Router } from "express";
import { login, logout, signUp, verifyToken, getMyUser } from "../controllers/auth.controllers.js";

const router = Router()

router.post('/registrar', signUp)
router.post('/iniciar-sesion', login)
router.get('/salir', logout)
router.get('/auth/verify', verifyToken)
router.get('/get-my-user', getMyUser)

export default router