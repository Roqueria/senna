const mysql = require('mysql2');

const conexion = mysql.createConnection({
  host: 'db.fr-roub1.bengt.wasmernet.com',
  port: 20184,
  user: 'user_a9bcdd66',
  password: 'pw_6uxofIbTAx3q1QuIdC7yt3DMiYQq6z3J',
  database: 'sennaproject'
});

conexion.connect((error) => {
    if (error) {
        console.error('Error al conectar a la base de datos:', error);
        return;
    }
    console.log('Conectado exitosamente a la base de datos sennaproject');
});

module.exports = conexion;
