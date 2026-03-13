const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static('public'));

// Stato del gioco iniziale
let gioco = {
    turnoAttuale: 0,
    colori: ["Rosso", "Blu", "Verde", "Giallo", "Arancione", "Viola"],
    lanciConsecutivi: 0,
    vincitore: null
};

io.on('connection', (socket) => {
    console.log('Un giocatore si è connesso');
    
    // Invia lo stato del turno appena qualcuno si connette
    socket.emit('nextTurn', { nextPlayer: gioco.colori[gioco.turnoAttuale] });

    socket.on('rollDice', (data) => {
        // Controllo: può lanciare solo chi ha il turno e se non c'è già un vincitore
        if (gioco.colori[gioco.turnoAttuale] !== data.player || gioco.vincitore) return;

        const numero = Math.floor(Math.random() * 6) + 1;
        console.log(`${data.player} ha lanciato: ${numero}`);

        // Comunica il risultato a tutti
        io.emit('diceResult', { value: numero, player: data.player });

        if (numero === 6) {
            gioco.lanciConsecutivi++;
            // Se fa 6 per la terza volta di fila, passa il turno
            if (gioco.lanciConsecutivi >= 3) {
                passaTurno();
            } else {
                // Altrimenti può lanciare di nuovo (bonus)
                io.emit('nextTurn', { nextPlayer: gioco.colori[gioco.turnoAttuale], bonus: true });
            }
        } else {
            // Se non è un 6, passa il turno normalmente
            passaTurno();
        }
    });

    socket.on('checkWin', (data) => {
        // Se un giocatore dichiara di aver vinto
        gioco.vincitore = data.player;
        io.emit('gameOver', { winner: data.player });
    });

    function passaTurno() {
        gioco.lanciConsecutivi = 0;
        gioco.turnoAttuale = (gioco.turnoAttuale + 1) % 6;
        io.emit('nextTurn', { nextPlayer: gioco.colori[gioco.turnoAttuale] });
    }
});

// Porta per Render o Localhost
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log('Ludo 6 Online Server in esecuzione sulla porta ' + PORT);
});
