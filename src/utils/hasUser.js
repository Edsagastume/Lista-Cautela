const bcrypt = require('bcryptjs');
async function hashPassword() {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('Admin123', salt); // Reemplaza 'tu_codigo_admin'
    console.log(hashedPassword);
}
hashPassword();