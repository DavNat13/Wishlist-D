# Política de seguridad

## Reportar una vulnerabilidad

Si encuentras un problema de seguridad en Wishlist-D, **no abras un issue público**.

Repórtalo de forma privada desde la pestaña **Security → Report a vulnerability** de este repositorio, o contactando al autor a través de [github.com/DavNat13](https://github.com/DavNat13).

Incluye, si puedes:

- Qué parte del sistema está afectada.
- Pasos para reproducirlo.
- El impacto que crees que tiene.

Recibirás una respuesta lo antes posible. Gracias por ayudar a mantener el proyecto seguro.

## Medidas actuales

- Acceso con clave larga y segundo factor (TOTP) obligatorio en producción.
- Bloqueo por intentos fallidos persistente y avisos de cada inicio de sesión.
- Sesiones con token aleatorio, cookie `HttpOnly`, `Secure` y `SameSite=Strict`.
- Verificación de origen en toda acción que modifica datos.
- Cabeceras CSP, HSTS, `X-Frame-Options: DENY` y `nosniff`.
- Protección contra SSRF en el lector de páginas (IP real, IPv6 y redirecciones).
- Respaldos cifrados con AES-256-GCM y clave derivada con scrypt.
- Ningún secreto en el código: todo vive en variables de entorno.
