export function authenticate(req, res, next) {
    // AUTENTICACIÓN DESACTIVADA TEMPORALMENTE PARA PRUEBAS
    console.log('🔓 Autenticación desactivada - Permitido todo el acceso');
    next();
    
    /*
    // CÓDIGO ORIGINAL (COMENTADO)
    const clientApiKey = req.headers['x-api-key'];
    const serverApiKey = process.env.API_KEY;

    if (!clientApiKey || clientApiKey !== serverApiKey) {
        return res.status(401).json({
            success: false,
            error: 'Unauthorized - Invalid API Key'
        });
    }

    next();
    */
}