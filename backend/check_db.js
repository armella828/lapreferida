const { Usuario, Rol, sequelize } = require('./database');
const bcrypt = require('bcryptjs');

async function check() {
  await sequelize.authenticate();
  const users = await Usuario.findAll({ raw: true });
  console.log('Usuarios en la base de datos:', users.length);
  for (const u of users) {
    console.log(`- ${u.email} (Rol ID: ${u.rol_id})`);
    console.log(`  Hash: ${u.contrasena}`);
    const match = bcrypt.compareSync('Admin123!', u.contrasena);
    console.log(`  ¿Coincide con 'Admin123!'?: ${match}`);
  }
  process.exit(0);
}
check();
