export function authenticate(req, res, next) {
    // Autenticación simple mediante header 'x-api-key'
    try {
        const clientApiKey = req.headers['x-api-key'];
        const serverApiKey = process.env.API_KEY;

        if (!serverApiKey) {
            console.warn('\nAPI_KEY no configurada en el servidor. Denegando acceso.');
            return res.status(500).json({ success: false, error: 'Server misconfiguration: API key not set' });
        }

        if (!clientApiKey || clientApiKey !== serverApiKey) {
            console.log('\nIntento de acceso no autorizado.');
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - Invalid API Key'
            });
        }

        // Autenticación exitosa
        next();
    } catch (err) {
        console.error('Error en middleware de autenticación:', err);
        return res.status(500).json({ success: false, error: 'Authentication error' });
    }
}
