// server.js
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const db = require('./db'); // Importamos la conexión que hicimos en el paso 3
const PORT = process.env.PORT || 3000;
const app = express();

// Middlewares
app.use(cors()); 
app.use(express.json()); // Para que el servidor entienda los datos en formato JSON

// Servir archivos del frontend
app.use(express.static(path.join(__dirname, '../public')));


// Página principal
app.get('/', (req,res)=>{
    res.sendFile(
        path.join(__dirname,'../public/views/index.html')
    );
});

// =======================
// RUTAS API
// =======================

app.use('/api', require('./routes/authRoutes'));

app.use('/api', require('./routes/reservaRoutes'));

app.use('/api', require('./routes/torneoRoutes'));

app.use('/api', require('./routes/usuarioRoutes'));



// =======================
// SERVIDOR
// =======================

app.listen(PORT, ()=>{
    console.log(`Servidor iniciado y escuchando en el puerto ${PORT}`);
});