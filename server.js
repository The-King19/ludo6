const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');

app.use(express.static('public'));

let gioco = {
    turnoAttuale: 0,
    colori: ["Rosso", "Blu", "Verde", "Giallo", "Arancione", "Viola"],
    lanciConsecutivi: 0,
    vincitore: null
};

io.on('connection', (socket) => {
    socket.emit('init', gioco);

    socket.on('rollDice', (data) => {
        if (gioco.colori[gioco.turnoAttuale] !== data.player || gioco.vincitore) return;

        const numero = Math.floor(Math.random() * 6) + 1;
        io.emit('diceResult', { value: numero, player: data.player });

        if (numero === 6) {
            gioco.lanciConsecutivi++;
            if (gioco.lanciConsecutivi >= 3) passaTurno();
            else io.emit('bonusTurn', { player: data.player });
        } else {
            passaTurno();
        }
    });

    socket.on('playerWin', (data) => {
        gioco.vincitore = data.player;
        io.emit('gameOver', { winner: data.player });
    });

    function passaTurno() {
        gioco.lanciConsecutivi = 0;
        gioco.turnoAttuale = (gioco.turnoAttuale + 1) % 6;
        io.emit('nextTurn', { nextPlayer: gioco.colori[gioco.turnoAttuale] });
    }
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log('Server Online'));
