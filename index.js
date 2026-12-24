const mc = require('minecraft-protocol');
const Discord = require('discord.js');

const client = new Discord.Client({
    intents: [Discord.GatewayIntentBits.Guilds, Discord.GatewayIntentBits.GuildModeration],
    partials: [Discord.Partials.Channel]
});

const config = require('./config.json');

const serverId = config.server.id;
const statusChannelId = config.server.status;
const playerChannelId = config.server.player_count;

client.on('clientReady', () => {
    console.log('Guess who\'s up');
    runUpdate();
});

let lastOnline = false;
let lastPlayers = 0;
let lastMax = 100;

let isUpdating = false;
let lastUpdate = 0;

setInterval(async () => {
    if (!isUpdating && Date.now() - lastUpdate >= 5 * 60 * 1000)
        runUpdate();
}, 500);

async function runUpdate() {
    isUpdating = true;
    try {
        const ping = await mc.ping({
            host: config.minecraft.host,
            version: config.minecraft.version
        });

        update(true, ping.players.online ?? ping.playerCount, ping.players.max ?? ping.maxPlayers);
    } catch (e) {
        update(false, lastPlayers, lastMax);
    } finally {
        lastUpdate = Date.now();
        isUpdating = false;
    }
}

async function update(isOnline, players, max) {
    try {
        if (lastOnline != isOnline || players != lastPlayers || lastMax != max) {
            const guild = await client.guilds.fetch(serverId);
            const statusChannel = guild.channels.resolve(statusChannelId);
            const playerChannel = guild.channels.resolve(playerChannelId);

            if (!statusChannel || !playerChannel)
                return;

            await statusChannel.edit({
                name: `Status: ${isOnline ? '✅' : '❌'}`
            });
            await playerChannel.edit({
                name: `Players: ${players} / ${max}`
            });

            lastOnline = isOnline;
            lastPlayers = players;
            lastMax = max;
            console.log(`Status updated: Online - ${isOnline}, ${players} / ${max}`);
        }
    } catch (e) {
        console.error(`Failed to resolve channels: ${e.stack}`);
    }
}

client.login(config.token);
