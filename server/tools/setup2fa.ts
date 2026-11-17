// server/tools/setup2fa.ts
import qrcode from 'qrcode-terminal'
import { newSecret, otpauthUrl } from '../auth/totp.js'

const secret = newSecret()
console.log('\nSegundo factor para tu wishlist\n')
console.log('1. Abre Google Authenticator (o Microsoft Authenticator, Authy, 1Password…) y escanea este código:\n')
qrcode.generate(otpauthUrl(secret, 'Wishlist'), { small: true })
console.log('   Si no puedes escanear, agrega la cuenta a mano con esta clave:', secret.replace(/(.{4})/g, '$1 ').trim())
console.log('\n2. Agrega esta línea a tu archivo .env (y como variable en Render):\n')
console.log(`   TOTP_SECRET=${secret}\n`)
console.log('3. Reinicia la app. Desde ahí pedirá tu clave y el código de 6 dígitos de la app.')
console.log('\nGuarda la clave en un lugar seguro: si pierdes el celular, la necesitarás para volver a configurarlo.\n')
